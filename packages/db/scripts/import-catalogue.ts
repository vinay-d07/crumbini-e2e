// Replaces the whole product list with the products in a WhatsApp catalogue export (CSV).
//   npm run import:catalogue -w @crumbini/db -- <file.csv> --dry   shows what would happen
//   npm run import:catalogue -w @crumbini/db -- <file.csv>         does it
// Every product gets one option group, "Chocolate": Compound (no extra) or Couverture (+₹200).
// No photos are added. The old products are saved to .data/ first.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { closeDb, createProduct, ensureIndexes, listCategories, type ProductInput } from '../src'
import { collections } from '../src/collections'
import { explain, loadEnv } from './env'

/** A small CSV reader that copes with quoted fields and line breaks inside them. */
function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++ }
      else if (c === '"') quoted = false
      else field += c
    } else if (c === '"') quoted = true
    else if (c === ',') { row.push(field); field = '' }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++
      row.push(field); rows.push(row); row = []; field = ''
    } else field += c
  }
  if (field || row.length) { row.push(field); rows.push(row) }
  return rows
}

const CHOCOLATE = {
  id: 'chocolate',
  name: 'Chocolate',
  choices: [
    { id: 'compound', label: 'Compound', priceDelta: 0 },
    { id: 'couverture', label: 'Couverture Chocolate', priceDelta: 20000 },
  ],
}

const categoryFor = (name: string): string =>
  /cupcake|muffin/i.test(name) ? 'cupcakes'
    : /cookie/i.test(name) ? 'cookies'
    : /brownie/i.test(name) ? 'brownies'
    : /bun/i.test(name) ? 'pastries'
    : 'cakes'

/** The catalogue mixes the description with "For Couverture chocolate +200rs." style notes. */
const OPTION_NOTE = /For\s+(Couverture\s+chocolate|Eggless)\s*\+\s*\d+\s*rs\.?/gi

function weightOf(name: string, text: string): string {
  if (/half\s*kg/i.test(name + ' ' + text)) return '½ kg'
  const pack = /(\d+)\s*(?:nos|pcs)/i.exec(name) ?? /(\d+)\s*pcs/i.exec(text)
  if (pack) return `${pack[1]} pcs`
  if (/tin/i.test(name)) return 'Tin'
  if (/tub/i.test(name)) return 'Tub'
  return 'Per pack'
}

loadEnv()
const file = process.argv.find((a, i) => i > 1 && a.toLowerCase().endsWith('.csv'))
const dry = process.argv.includes('--dry')
if (!file) {
  console.error('Give the CSV file: npm run import:catalogue -w @crumbini/db -- <file.csv> [--dry]')
  process.exit(1)
}

try {
  const rows = parseCsv(readFileSync(file, 'utf8').replace(/^﻿/, ''))
  const header = rows[0]!
  const rawAt = header.indexOf('raw_text')
  if (rawAt < 0) throw new Error('The file has no raw_text column.')

  const categories = new Map((await listCategories()).map((c) => [c._id, c]))
  const items: { input: ProductInput; note: string }[] = []
  for (const row of rows.slice(1)) {
    // "Name | description | ₹399.00 ₹419.00". The first price is the one shown to customers.
    const parts = (row[rawAt] ?? '').split(' | ').map((p) => p.trim())
    if (parts.length < 2) continue
    const priceText = parts[parts.length - 1]!
    const price = /₹\s*([\d,]+(?:\.\d+)?)/.exec(priceText)
    const name = parts[0]!
    if (!name || !price) continue

    const body = parts.slice(1, -1).join(' ')
    const cleaned = body.replace(OPTION_NOTE, '').replace(/\s{2,}/g, ' ').replace(/^[\s.,]+/, '').trim()
    // "For Eggless +50rs" means it can be baked either way, eggless for ₹50 more.
    const egglessNote = /For\s+Eggless\s*\+\s*(\d+)\s*rs/i.exec(body)
    const eggless = !egglessNote && /eggless/i.test(cleaned)
    const short = (cleaned.split(/(?<=\.)\s/)[0] || `${name}, freshly baked by Ms. Crumbini.`).slice(0, 160)
    const category = categoryFor(name)
    const doc = categories.get(category)
    if (!doc) throw new Error(`The "${category}" category does not exist. Run the database setup first.`)

    const nuts = /almond|walnut|pistachio|nutella|nuts/i.test(`${name} ${cleaned}`)
    items.push({
      note: `${category.padEnd(9)} ₹${price[1]}`,
      input: {
        name, category,
        price: Math.round(Number(price[1]!.replace(/,/g, '')) * 100),
        shortDescription: short,
        description: cleaned || short,
        tags: [],
        // Not in the catalogue: a careful guess for the owner to check.
        allergens: [...(eggless ? [] : ['egg']), 'gluten', 'dairy', ...(nuts ? ['nuts'] : [])],
        weight: weightOf(name, cleaned),
        weightGrams: 500,
        isBestseller: false, isNew: false, inStock: true,
        eggType: egglessNote ? 'both' : eggless ? 'eggless' : 'egg',
        egglessExtra: egglessNote ? Number(egglessNote[1]) * 100 : 0,
        postable: false, vehicle: 'bike', leadTimeDays: 0,
        sortOrder: (items.length + 1) * 10,
        options: [CHOCOLATE],
        art: doc.art, tone: doc.tone,
      },
    })
  }

  console.log(`${items.length} products found in ${file}:`)
  for (const { input, note } of items) console.log(`  ${note.padEnd(18)} ${input.name}`)
  if (dry) {
    console.log('Dry run: nothing was changed.')
  } else {
    await ensureIndexes()
    const { products } = await collections()
    const old = await products.find().toArray()
    mkdirSync(fileURLToPath(new URL('../../../.data', import.meta.url)), { recursive: true })
    const backup = fileURLToPath(new URL(`../../../.data/products-backup-${Date.now()}.json`, import.meta.url))
    writeFileSync(backup, JSON.stringify(old, null, 2))
    console.log(`Saved ${old.length} old products to ${backup}`)
    await products.deleteMany({})
    for (const { input } of items) await createProduct(input)
    console.log(`Removed ${old.length} products and added ${items.length}.`)
  }
} catch (error) {
  console.error(explain(error))
  process.exitCode = 1
} finally {
  await closeDb().catch(() => {})
}
