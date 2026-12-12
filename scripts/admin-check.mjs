// Browser check for the admin app and what its changes do to the shop.
// Run through scripts/e2e.mjs after the shop check, which leaves two Bengaluru orders.
import sharp from 'sharp'
import {
  ADMIN, BASE, SHOTS, axe, check, finish, launch, overflow, requireE2E, watch,
} from './check-lib.mjs'

requireE2E()
const owner = JSON.parse(process.env.OWNER)
const browser = await launch()
const size = (width) => ({ viewport: { width, height: width < 700 ? 780 : 860 } })

const adminContext = await browser.newContext(size(1280))
await adminContext.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: ADMIN })
const admin = await adminContext.newPage()
admin.on('dialog', (dialog) => void dialog.accept())
let step = 'start'
const expectAdmin = watch(admin, () => `admin ${step}`)

const shopContext = await browser.newContext(size(375))
const shop = await shopContext.newPage()
watch(shop, () => `shop during admin ${step}`)

const open = (page, url) => page.goto(url, { waitUntil: 'networkidle' })
const row = (name) => admin.locator('li.row', { hasText: name })
const inStore = async (path) => { await open(shop, BASE + path) }
const done = (text) => admin.getByText(text, { exact: true }).waitFor()
const price = () => admin.getByLabel('Price (₹)', { exact: true })

try {
  step = 'closed doors'
  for (const path of ['/', '/products', '/enquiries', '/categories', '/products/p1']) {
    await open(admin, ADMIN + path)
    check(new URL(admin.url()).pathname === '/login', `${path} needs sign-in`, admin.url())
  }
  for (const authorization of ['', 'Bearer wrong']) {
    const response = await fetch(`${ADMIN}/api/store/catalog`, { headers: { authorization } })
    check(response.status === 401, 'store API needs its key', String(response.status))
  }

  step = 'sign in'
  await admin.setViewportSize(size(375).viewport)
  check((await overflow(admin)).length === 0, 'login fits 375')
  await axe(admin, 'login@375')
  await admin.setViewportSize(size(1280).viewport)
  const signIn = admin.getByRole('button', { name: 'Sign in' })
  await admin.getByLabel('Email').fill(owner.email)
  await admin.getByLabel('Password').fill('definitely not it')
  await signIn.click()
  await admin.getByText('Check your email and password').waitFor()
  check((await admin.getByLabel('Email').inputValue()) === owner.email, 'typed email kept after an error')
  await admin.getByLabel('Password').fill(owner.password)
  await signIn.click()
  await admin.getByRole('heading', { level: 1, name: 'Orders' }).waitFor()
  const cookie = (await adminContext.cookies()).find((c) => c.name === 'crumbini_admin')
  check(cookie?.httpOnly === true && cookie.sameSite === 'Strict' && cookie.secure === true, 'session cookie is protected')

  step = 'order board'
  const numbers = await admin.locator('li .row strong:first-child').filter({ hasText: /^MC-/ }).allInnerTexts()
  check(numbers.length === 2, 'two orders from the shop check', numbers.join(','))
  await admin.screenshot({ path: `${SHOTS}/admin-orders-1280.png`, fullPage: true })

  step = 'courier'
  await admin.getByRole('link', { name: new RegExp(numbers[0]) }).click()
  await admin.getByRole('heading', { level: 1, name: numbers[0] }).waitFor()
  const save = admin.getByRole('button', { name: 'Save delivery option' })
  await admin.getByRole('radio', { name: /India Post/ }).check()
  check(await admin.getByText('India Post cannot meet the delivery date').isVisible(), 'slot warning shown')
  await save.click()
  await admin.getByText('Tick the box to confirm you have read the warning.').waitFor()
  await admin.getByRole('radio', { name: /Porter/ }).check()
  await save.click()
  await admin.getByLabel('Porter tracking link').waitFor()
  await admin.getByLabel('Porter tracking link').fill('javascript:alert(1)')
  await admin.getByRole('button', { name: 'Save tracking' }).click()
  await admin.getByText('Paste the full Porter tracking link').waitFor()
  await admin.getByLabel('Porter tracking link').fill('https://porter.example/track/abc')
  await admin.getByRole('button', { name: 'Save tracking' }).click()
  await done('Tracking saved.')

  step = 'copy'
  await admin.getByRole('button', { name: 'Copy mobile' }).click()
  check((await admin.evaluate(() => navigator.clipboard.readText())) === '9876543210', 'copy button copies')

  step = 'advance'
  // After the payment is verified the only step offered is "On the way".
  check(!(await admin.getByRole('button', { name: 'Mark as “In the oven”' }).isVisible()), 'kitchen steps are not offered')
  await admin.getByRole('button', { name: 'Mark as “On the way”' }).click()
  await admin.locator('.page-head .tag', { hasText: 'On the way' }).waitFor()
  check(await admin.getByRole('button', { name: 'Mark as “Delivered”' }).isVisible(), 'delivered is offered next')
  check(await admin.getByText('(can no longer change)').isVisible(), 'courier locked once on the way')
  await admin.screenshot({ path: `${SHOTS}/admin-order-1280.png`, fullPage: true })
  await axe(admin, 'order@1280')
  const trackingLink = await admin.locator('.facts dd', { hasText: '/orders/' }).innerText()
  await open(shop, trackingLink)
  await shop.getByRole('heading', { level: 1, name: 'On the way' }).waitFor()
  check((await shop.getByRole('link', { name: 'Track your delivery' }).getAttribute('href')) ===
    'https://porter.example/track/abc', 'customer sees the Porter link')
  await axe(shop, 'tracked order@375')

  step = 'cancel'
  await open(admin, `${ADMIN}/orders/${numbers[1]}`)
  await admin.getByRole('button', { name: 'Cancel this order' }).click()
  await admin.locator('.page-head .tag', { hasText: 'Cancelled' }).waitFor()
  await open(admin, `${ADMIN}/?view=cancelled`)
  check(await admin.getByText(numbers[1]).isVisible(), 'cancelled list')

  step = 'edit product'
  await open(admin, `${ADMIN}/products/p1`)
  await admin.getByLabel('Name', { exact: true }).fill('Strawberry Cloud Cupcake')
  await price().fill('abc')
  await admin.getByRole('button', { name: 'Save changes' }).click()
  await admin.getByText('Enter a price in rupees.').first().waitFor()
  check((await price().inputValue()) === 'abc', 'typed value kept after an error')
  await price().fill('129')
  await admin.getByLabel(/^Photo/).setInputFiles({ name: 'fake.png', mimeType: 'image/png', buffer: Buffer.from('not a picture') })
  await admin.getByRole('button', { name: 'Save changes' }).click()
  await admin.getByText('That file could not be read as a photo.').first().waitFor()
  // Random noise is the hardest picture to shrink, so this also checks the size limit.
  const noise = Buffer.alloc(1600 * 1200 * 3)
  for (let i = 0; i < noise.length; i++) noise[i] = (i * 7919 + (i >> 3) * 104729) % 251
  const photo = await sharp(noise, { raw: { width: 1600, height: 1200, channels: 3 } }).jpeg({ quality: 90 }).toBuffer()
  await admin.getByLabel(/^Photo/).setInputFiles({ name: 'cupcake.jpg', mimeType: 'image/jpeg', buffer: photo })
  await admin.getByLabel('Can be posted by India Post').check()
  await admin.getByRole('button', { name: 'Save changes' }).click()
  await admin.waitForURL(/\/products$/, { timeout: 20000 })
  check(await row('Strawberry Cloud Cupcake').getByText('Postable').isVisible(), 'postable saved')
  await inStore('/product/strawberry-cloud-cupcake')
  const image = shop.locator('.pdp-media img')
  const src = await image.getAttribute('src')
  check(/^\/photos\/[a-f0-9]{64}$/.test(src ?? ''), 'photo served by the shop', src ?? 'none')
  await image.evaluate((el) => el.decode())
  check((await image.evaluate((el) => el.naturalWidth)) > 0, 'photo loads')
  const bytes = (await (await fetch(BASE + src)).arrayBuffer()).byteLength
  check(bytes <= 220 * 1024, 'photo kept small', `${bytes} bytes`)
  check(await shop.getByText('Bengaluru, and by post across India').isVisible(), 'delivery note')

  step = 'add product'
  await open(admin, `${ADMIN}/products/new`)
  await admin.getByLabel('Name', { exact: true }).fill('Test Tart')
  await admin.getByLabel('Category').selectOption('pastries')
  await price().fill('250')
  await admin.getByLabel('Short description').fill('A tart made by the test.')
  await admin.getByLabel('Description', { exact: true }).fill('Only here while the check runs.')
  await admin.getByLabel('Weight or pack size').fill('90 g')
  await admin.getByLabel('Allergens').fill('gluten, dairy')
  await admin.getByRole('button', { name: 'Add a choice group' }).click()
  await admin.getByLabel('Group 1 name').fill('Box')
  await admin.getByLabel('Choice 1', { exact: true }).fill('Single')
  await admin.getByRole('button', { name: 'Add a choice', exact: true }).click()
  await admin.getByLabel('Choice 2', { exact: true }).fill('Box of 2')
  await admin.getByLabel('Extra price (₹)').nth(1).fill('200.50')
  await admin.screenshot({ path: `${SHOTS}/admin-product-new-1280.png`, fullPage: true })
  await axe(admin, 'new product@1280')
  await admin.getByRole('button', { name: 'Add product' }).click()
  await admin.waitForURL(/\/products$/)
  await inStore('/product/test-tart')
  await shop.locator('label.choice', { hasText: 'Box of 2' }).click()
  check((await shop.locator('.pdp-price').innerText()) === '₹450.50', 'new product priced with choice')

  step = 'archive'
  await row('Test Tart').getByRole('button', { name: 'Archive' }).click()
  await row('Test Tart').waitFor({ state: 'detached' })
  await inStore('/product/test-tart')
  check(await shop.getByText('Crumbs! This page got eaten.').isVisible(), 'archived product leaves the shop')
  await open(admin, `${ADMIN}/products?view=archived`)
  await row('Test Tart').getByRole('button', { name: 'Restore' }).click()
  await row('Test Tart').waitFor({ state: 'detached' })
  await inStore('/product/test-tart')
  check(await shop.getByRole('heading', { level: 1, name: 'Test Tart' }).isVisible(), 'restored product returns')

  step = 'sold out'
  await open(admin, `${ADMIN}/products`)
  let captured
  const capture = (request) => {
    if (request.method() === 'POST' && request.headers()['next-action']) captured = request
  }
  admin.on('request', capture)
  const brownButter = row('Brown Butter Choc Chip')
  await brownButter.getByRole('button', { name: 'Mark sold out' }).click()
  await brownButter.getByRole('button', { name: 'Mark in stock' }).waitFor()
  admin.off('request', capture)
  await inStore('/product/brown-butter-choc-chip')
  check(await shop.getByRole('button', { name: 'Sold out today' }).isDisabled(), 'sold out in the shop')
  await brownButter.getByRole('button', { name: 'Mark in stock' }).click()
  await brownButter.getByRole('button', { name: 'Mark sold out' }).waitFor()

  step = 'action without sign-in'
  check(captured !== undefined, 'captured an admin action')
  const headers = await captured.allHeaders()
  const replay = await fetch(captured.url(), {
    method: 'POST',
    redirect: 'manual',
    headers: Object.fromEntries(
      ['next-action', 'content-type', 'accept', 'origin', 'next-router-state-tree']
        .filter((name) => headers[name]).map((name) => [name, headers[name]]),
    ),
    body: captured.postDataBuffer(),
  })
  await replay.text()
  await inStore('/product/brown-butter-choc-chip')
  check(await shop.getByRole('button', { name: 'Add to bag' }).isEnabled(), 'replayed action without sign-in does nothing', String(replay.status))

  step = 'posted order'
  await inStore('/product/strawberry-cloud-cupcake')
  await shop.getByRole('button', { name: 'Add to bag', exact: true }).click()
  await inStore('/checkout')
  await shop.locator('#name').fill('Meera Iyer')
  await shop.locator('#phone').fill('9123456780')
  await shop.locator('#email').fill('meera@example.com')
  await shop.locator('#address').fill('7 Lake View Road, Shivaji Nagar')
  await shop.locator('#city').fill('Pune')
  await shop.locator('#pincode').fill('411005')
  await shop.locator('#state').fill('Maharashtra')
  await shop.locator('.split button[type=submit]').click()
  await shop.waitForURL(/\/orders\/[A-Za-z0-9_-]{43}\?new=1/, { timeout: 15000 })
  await shop.getByText('By post, outside Bengaluru').waitFor()
  const posted = (await shop.locator('.eyebrow').first().innerText()).match(/MC-[A-Z0-9]{8}/i)[0].toUpperCase()
  const postedLink = shop.url().split('?')[0]
  await open(admin, `${ADMIN}/orders/${posted}`)
  check(await admin.getByRole('radio', { name: /Porter/ }).isDisabled(), 'no Porter outside Bengaluru')
  await admin.getByRole('radio', { name: /India Post/ }).check()
  check((await admin.getByText('I have read this').count()) === 0, 'no warning for a postable order')
  await save.click()
  await admin.getByLabel('India Post consignment number').fill('ee 123456789 in')
  await admin.getByRole('button', { name: 'Save tracking' }).click()
  await done('Tracking saved.')
  await open(shop, postedLink)
  check(await shop.getByText('Consignment number EE123456789IN').isVisible(), 'customer sees the consignment number')
  await shop.screenshot({ path: `${SHOTS}/flow-order-posted-375.png`, fullPage: true })

  step = 'price change'
  await inStore('/product/brown-butter-choc-chip')
  await shop.getByRole('button', { name: 'Add to bag', exact: true }).click()
  await inStore('/checkout')
  await shop.locator('#pincode').fill('560038')
  await shop.locator('#city').fill('Bengaluru')
  await shop.locator('#address').fill('Flat 4, Rose Apartments, 12th Main')
  await shop.waitForTimeout(500)
  await open(admin, `${ADMIN}/products/p3`)
  await price().fill('119')
  await admin.getByRole('button', { name: 'Save changes' }).click()
  await admin.waitForURL(/\/products$/)
  await shop.locator('.split button[type=submit]').click()
  await shop.getByText("We couldn't place your order: Prices have changed.").waitFor()
  await shop.getByText('Brown Butter Choc Chip is now ₹119 (was ₹99).').waitFor()
  await shop.screenshot({ path: `${SHOTS}/flow-price-change-375.png`, fullPage: true })
  await axe(shop, 'price change@375')
  await open(admin, ADMIN)
  const openOrders = await admin.locator('li .row').count()
  check(openOrders === 2, 'refused order was not saved', `${openOrders} open orders`)

  step = 'categories'
  await open(admin, `${ADMIN}/categories`)
  const added = admin.locator('section', { has: admin.getByRole('heading', { name: 'Add a category' }) })
  await added.getByRole('button', { name: 'Add category' }).click()
  await admin.getByText('Add the category name.').waitFor()
  await added.getByLabel('Name').fill('Test Boxes')
  await added.getByLabel('Short line about it').fill('Boxes for the test')
  await added.getByRole('button', { name: 'Add category' }).click()
  await admin.getByRole('button', { name: 'Archive Test Boxes' }).click()
  await admin.getByRole('button', { name: 'Restore Test Boxes' }).waitFor()

  step = 'enquiries'
  await open(admin, `${ADMIN}/enquiries`)
  check(await admin.getByText('Rose Studio').first().isVisible(), 'party enquiry saved')
  check(await admin.getByRole('cell', { name: 'a@example.com' }).isVisible(), 'newsletter sign-up saved')

  step = 'layouts'
  for (const width of [375, 1280]) {
    await admin.setViewportSize(size(width).viewport)
    for (const [name, path] of [
      ['orders', '/'], ['order', `/orders/${posted}`], ['products', '/products'], ['product-edit', '/products/p1'],
      ['product-new', '/products/new'], ['categories', '/categories'], ['enquiries', '/enquiries'],
    ]) {
      await open(admin, ADMIN + path)
      const out = await overflow(admin)
      check(out.length === 0, `admin ${name}@${width} overflow`, out.join(', '))
      await axe(admin, `admin ${name}@${width}`)
      await admin.screenshot({ path: `${SHOTS}/admin-${name}-${width}.png`, fullPage: true })
    }
  }

  step = 'sign out'
  await admin.getByRole('button', { name: 'Sign out' }).click()
  await admin.waitForURL(/\/login$/)
  expectAdmin(true)
  await adminContext.addCookies([cookie])
  await open(admin, ADMIN)
  check(new URL(admin.url()).pathname === '/login', 'old session value no longer works', admin.url())
} catch (error) {
  check(false, `admin check stopped at "${step}"`, error.message.slice(0, 600))
  await admin.screenshot({ path: `${SHOTS}/admin-error.png`, fullPage: true }).catch(() => {})
  await shop.screenshot({ path: `${SHOTS}/admin-error-shop.png`, fullPage: true }).catch(() => {})
}

await browser.close()
finish('Admin')
