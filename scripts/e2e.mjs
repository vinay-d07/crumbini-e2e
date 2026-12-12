// End-to-end check: builds nothing, but starts a temporary database and both built
// apps on spare ports, runs the browser checks, then stops everything.
//   npm run build && npm run check:browser
// With DEV=1 the apps run in development mode, which reports extra React warnings.
// It never uses the database in .env.
import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'

const root = path.join(import.meta.dirname, '..')
const require = createRequire(import.meta.url)
const NEXT = require.resolve('next/dist/bin/next', { paths: [path.join(root, 'apps/web')] })
const TSX = path.join(path.dirname(require.resolve('tsx/package.json')), 'dist/cli.mjs')
const SHOP = 'http://localhost:3100'
const ADMIN = 'http://localhost:3101'
const MODE = process.env.DEV === '1' ? 'dev' : 'start'

for (const app of ['web', 'admin']) {
  if (MODE === 'start' && !existsSync(path.join(root, 'apps', app, '.next/BUILD_ID'))) {
    console.error(`Build the apps first: npm run build`)
    process.exit(1)
  }
}

const children = []
const logs = []
function start(name, args, { cwd, env, input = 'ignore' }) {
  const child = spawn(process.execPath, args, { cwd, env, stdio: [input, 'pipe', 'pipe'] })
  children.push(child)
  for (const stream of [child.stdout, child.stderr]) {
    stream.on('data', (chunk) => logs.push(`[${name}] ${chunk}`))
  }
  return child
}

const databaseReady = () => new Promise((resolve, reject) => {
  const child = start('db', [TSX, 'scripts/e2e-db.ts'], {
    cwd: path.join(root, 'packages/db'), env: process.env, input: 'pipe',
  })
  let buffer = ''
  child.stdout.on('data', (chunk) => {
    buffer += chunk
    const line = /^E2E (.+)$/m.exec(buffer)
    if (line) resolve(JSON.parse(line[1]))
  })
  child.on('exit', (code) => reject(new Error(`The temporary database stopped (${code}).`)))
})

async function answering(url) {
  for (let i = 0; i < 120; i++) {
    try {
      await fetch(url, { redirect: 'manual' })
      return
    } catch {
      await new Promise((r) => setTimeout(r, 500))
    }
  }
  throw new Error(`${url} did not start.`)
}

const run = (script, env) => new Promise((resolve) => {
  spawn(process.execPath, [script], { cwd: root, env, stdio: 'inherit' }).on('exit', (code) => resolve(code ?? 1))
})

let failed = 1
try {
  for (const url of [SHOP, ADMIN]) {
    const busy = await fetch(url, { redirect: 'manual' }).then(() => true, () => false)
    if (busy) throw new Error(`Something is already running at ${url}. Stop it first.`)
  }
  const database = await databaseReady()
  // Set explicitly, so values in .env are never used here.
  const env = {
    ...process.env,
    MONGODB_URI: database.uri,
    MONGODB_DB: database.db,
    STOREFRONT_API_KEY: randomBytes(32).toString('hex'),
    ADMIN_API_URL: ADMIN,
    STOREFRONT_URL: SHOP,
    BREVO_APIKEY: '', // test orders must never send real email
    ...(MODE === 'dev' ? { NEXT_DIST_DIR: '.next-e2e' } : {}),
  }
  start('admin', [NEXT, MODE, '--port', '3101'], { cwd: path.join(root, 'apps/admin'), env })
  start('web', [NEXT, MODE, '--port', '3100'], { cwd: path.join(root, 'apps/web'), env })
  await Promise.all([answering(`${ADMIN}/login`), answering(SHOP)])

  const checkEnv = {
    ...process.env,
    E2E: '1',
    BASE_URL: SHOP,
    ADMIN_URL: ADMIN,
    OWNER: JSON.stringify(database.owner),
    MONGODB_URI: database.uri,
    MONGODB_DB: database.db,
  }
  // "node scripts/e2e.mjs path/to/script.mjs" runs one script of your own instead.
  const scripts = process.argv.length > 2
    ? process.argv.slice(2)
    : ['scripts/browser-check.mjs', 'scripts/admin-check.mjs']
  const results = []
  for (const script of scripts) results.push(await run(script, checkEnv))
  failed = results.some(Boolean) ? 1 : 0
} catch (error) {
  console.error(error.message)
} finally {
  if (failed && process.env.VERBOSE) console.log(logs.join(''))
  const errors = logs.filter((l) => /^\[(web|admin)\]/.test(l) && /error|⨯/i.test(l))
  if (errors.length > 0) console.log(`\nServer messages mentioning errors:\n${errors.slice(0, 20).join('')}`)
  for (const child of children) {
    if (child.stdin) child.stdin.end()
    else child.kill()
  }
  setTimeout(() => {
    for (const child of children) if (child.exitCode === null) child.kill()
    process.exit(failed)
  }, 4000)
}
