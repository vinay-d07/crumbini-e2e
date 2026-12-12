// Browser check for the storefront: layout, console, accessibility and the main journeys.
// Run through scripts/e2e.mjs (npm run check:browser): it places real orders, so it
// must only ever run against the temporary test database.
import { BASE, SHOTS, axe, check, finish, launch, overflow, requireE2E, settle, watch } from './check-lib.mjs'

requireE2E()

const PAGES = [
  ['home', '/'], ['menu', '/menu'], ['menu-empty', '/menu?q=zzzz'], ['product', '/product/pink-party-layer-cake'],
  ['product-soldout', '/product/matcha-mint-donut'], ['cart-empty', '/cart'], ['checkout-empty', '/checkout'],
  ['orders-empty', '/orders'], ['order-missing', '/orders/MC-NOPE'], ['party', '/party-orders'],
  ['about', '/about'], ['contact', '/contact'], ['not-found', '/nope'], ['unknown-product', '/product/nope'],
]
const WIDTHS = [320, 375, 1280]

const browser = await launch()

// ---------- Every page at every width ----------
for (const width of WIDTHS) {
  const context = await browser.newContext({ viewport: { width, height: width < 700 ? 780 : 860 } })
  const page = await context.newPage()
  let current = ''
  watch(page, () => `${current}@${width}`)
  for (const [name, path] of PAGES) {
    current = name
    const response = await page.goto(BASE + path, { waitUntil: 'networkidle' })
    if (name === 'not-found') check(response.status() === 404, `${name} status`, String(response.status()))
    if (name === 'unknown-product') {
      check(await page.getByText('Crumbs! This page got eaten.').isVisible(), 'unknown product shows not found')
    }
    await settle(page)
    const out = await overflow(page)
    check(out.length === 0, `${name}@${width} sideways overflow`, out.join(', '))
    const scrolls = await page.evaluate(() => {
      window.scrollTo(500, 0)
      const x = window.scrollX
      window.scrollTo(0, 0)
      return x
    })
    check(scrolls === 0, `${name}@${width} page scrolls sideways`, String(scrolls))
    if (width !== 320) {
      await page.screenshot({ path: `${SHOTS}/${name}-${width}.png`, fullPage: true })
      await axe(page, `${name}@${width}`)
    }
  }
  await context.close()
}

// ---------- Journeys ----------
for (const width of [375, 1280]) {
  const phone = width < 700
  const context = await browser.newContext({ viewport: { width, height: phone ? 780 : 860 } })
  const page = await context.newPage()
  let step = 'start'
  const expectFailures = watch(page, () => `journey ${step}@${width}`)
  const label = (name) => `${name}@${width}`
  const shot = (name) => page.screenshot({ path: `${SHOTS}/flow-${name}-${width}.png` })

  try {
    step = 'header'
    await page.goto(BASE, { waitUntil: 'networkidle' })
    check((await page.title()) === 'Ms. Crumbini Bakehouse · Life Happens, Eat Crumbs', label('default title'), await page.title())
    const visible = (sel) => page.locator(sel).first().isVisible()
    check((await visible('.nav-toggle')) === phone, label('menu button visibility'))
    check((await visible('.nav-cta')) === !phone, label('order now visibility'))
    await page.keyboard.press('Tab')
    check(await page.locator('.skip-link').evaluate((el) => el === document.activeElement), label('skip link is first'))
    const centre = await page.locator('.brand').evaluate((el) => {
      const r = el.getBoundingClientRect()
      return Math.abs(r.x + r.width / 2 - document.documentElement.clientWidth / 2)
    })
    check(centre < 2, label('logo centred'), `${centre}px off`)
    // The focused skip link sits over the header, as designed.
    await page.evaluate(() => document.activeElement.blur())
    if (phone) {
      await page.getByRole('button', { name: 'Open menu' }).click()
      const items = await page.locator('#mobile-menu a').allInnerTexts()
      check(items.join('|') === 'Home|Menu|Party orders|About|Contact|Track order', label('mobile menu links'), items.join('|'))
      await shot('menu-open')
      await axe(page, label('mobile menu'))
      await page.keyboard.press('Escape')
      await page.locator('#mobile-menu').waitFor({ state: 'detached' })
    }

    step = 'filters'
    await page.goto(`${BASE}/menu`, { waitUntil: 'networkidle' })
    await page.getByRole('button', { name: 'Cookies', exact: true }).click()
    await page.waitForURL(/category=cookies/)
    await page.getByRole('radio', { name: 'Eggless' }).check()
    await page.waitForURL(/egg=eggless/)
    await page.waitForFunction(() => document.querySelectorAll('.product-card').length === 1)
    check(page.url().includes('category=cookies'), label('filters combine in URL'), page.url())
    await page.getByLabel('Search the menu').fill('velvet')
    await page.waitForURL(/q=velvet/)
    await page.getByLabel('Sort').selectOption('price-desc')
    await page.waitForURL(/sort=price-desc/)
    check(/category=cookies/.test(page.url()) && /q=velvet/.test(page.url()), label('all filters kept'), page.url())
    await page.getByLabel('Search the menu').fill('zzzz')
    await page.getByText('No crumbs match that').waitFor()
    await page.getByRole('link', { name: 'Clear filters' }).click()
    await page.waitForFunction(() => document.querySelectorAll('.product-card').length === 14)
    await page.waitForFunction(() => document.querySelector('#menu-search').value === '', null, { timeout: 3000 })
    // Typing slower than the search delay must not have letters overwritten by the URL catching up.
    await page.getByLabel('Search the menu').pressSequentially('chocolate', { delay: 340 })
    await page.waitForURL(/q=chocolate/)
    await page.waitForTimeout(600)
    check((await page.getByLabel('Search the menu').inputValue()) === 'chocolate', label('slow typing kept'))
    await page.goto(`${BASE}/menu`, { waitUntil: 'networkidle' })
    check(await page.getByRole('button', { name: 'Add Matcha Mint Donut to your bag' }).isDisabled(), label('sold out cannot be added'))
    const columns = await page.locator('.product-grid').evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length)
    check(phone ? columns === 2 : columns >= 3, label('menu columns'), String(columns))

    step = 'add'
    await page.getByRole('button', { name: 'Add Strawberry Cloud Cupcake to your bag' }).click()
    await page.getByText('Strawberry Cloud Cupcake added to your bag').waitFor()
    check((await page.locator('.cart-count').innerText()) === '1', label('bag count'))
    check((await visible('.bag-bar')) === phone, label('phone bag bar'))
    await shot('toast')
    const toastStart = Date.now()
    await page.mouse.move(0, 0)
    await page.locator('.toast').waitFor({ state: 'detached', timeout: 8000 })
    const lasted = Date.now() - toastStart
    check(lasted > 2000 && lasted < 5500, label('toast duration'), `${lasted}ms after screenshot`)

    step = 'drawer'
    const bagButton = page.locator('.cart-btn')
    await bagButton.click()
    const dialog = page.getByRole('dialog', { name: 'Your bag' })
    await dialog.waitFor()
    await page.waitForTimeout(450)
    check((await page.evaluate(() => document.documentElement.style.overflow)) === 'hidden', label('scroll locked'))
    for (let i = 0; i < 14; i++) await page.keyboard.press('Tab')
    check(await dialog.evaluate((el) => el.contains(document.activeElement)), label('focus trapped'))
    await shot('drawer')
    await axe(page, label('drawer'))
    await dialog.getByRole('button', { name: 'One more Strawberry Cloud Cupcake' }).click()
    check((await dialog.locator('.stepper output').innerText()) === '2', label('quantity changes'))
    await page.keyboard.press('Escape')
    await dialog.waitFor({ state: 'detached' })
    check(await bagButton.evaluate((el) => el === document.activeElement), label('focus restored'))
    check((await page.evaluate(() => document.documentElement.style.overflow)) === '', label('scroll unlocked'))

    step = 'product'
    await page.goto(`${BASE}/product/pink-party-layer-cake`, { waitUntil: 'networkidle' })
    check((await page.title()) === 'Pink Party Layer Cake · Ms. Crumbini', label('product title'), await page.title())
    await page.locator('label.choice', { hasText: '1 kg' }).click()
    await page.locator('.pdp-buy').getByRole('button', { name: 'One more Pink Party Layer Cake' }).click()
    check((await page.locator('.pdp-price').innerText()) === '₹2,898', label('live total'), await page.locator('.pdp-price').innerText())
    check((await page.locator('.bag-bar').count()) === 0, label('bag bar hidden on product'))
    if (phone) {
      const box = await page.locator('.pdp-buy').boundingBox()
      await shot('product-buybar')
      check(box.y + box.height <= 780, label('buy bar on screen'), JSON.stringify(box))
    }
    await page.getByRole('button', { name: 'Add to bag', exact: true }).click()
    await page.locator('.toast-action').click()
    await dialog.waitFor()
    check((await dialog.locator('.cart-line').count()) === 2, label('two bag lines'))
    await dialog.getByRole('link', { name: 'View full bag' }).click()
    await page.waitForURL(/\/cart$/)
    await dialog.waitFor({ state: 'detached' })

    step = 'cart'
    await page.reload({ waitUntil: 'networkidle' })
    check((await page.locator('.cart-line').count()) === 2, label('bag persists'))
    // 2 x 129 + 2 x 1449 = 3156, free delivery, 5% tax = 157.80
    const totals = await page.locator('.totals dd').allInnerTexts()
    // Charged in whole rupees: 3313.80 rounds up by 0.20.
    check(totals.join('|') === '₹3,156|Free|₹157.80|₹0.20|₹3,314', label('totals'), totals.join('|'))
    await page.getByRole('button', { name: 'Remove Pink Party Layer Cake' }).click()
    await page.waitForFunction(() => document.querySelectorAll('.cart-line').length === 1)
    await page.getByText('Add ₹741 more for free delivery').waitFor()
    await shot('cart')
    await axe(page, label('cart'))

    step = 'checkout'
    await page.getByRole('link', { name: 'Go to checkout' }).click()
    await page.waitForURL(/\/checkout$/)
    const pay = page.locator('.split button[type=submit]')
    await pay.click()
    for (const message of [
      'Add your name so we know who the crumbs are for.', 'Enter a 10-digit mobile number, e.g. 98765 43210.',
      'Enter an email like name@example.com for your receipt.', 'Add a house number and street so our rider can find you.',
      'Pincodes have 6 digits.', 'Add your city.',
    ]) check(await page.getByText(message).isVisible(), label(`message "${message.slice(0, 20)}"`))
    check(await page.locator('#name').evaluate((el) => el === document.activeElement), label('first error focused'))
    check((await page.locator('#name').getAttribute('aria-describedby')) === 'name-error', label('error linked'))
    await shot('checkout-errors')
    await axe(page, label('checkout errors'))
    await page.locator('#name').fill('Aditi Rao')
    check((await page.locator('#name-error').count()) === 0, label('error clears once fixed'))
    await page.locator('#phone').fill('98765 43210')
    await page.locator('#email').fill('aditi@')
    await page.locator('#address').focus()
    check(await page.locator('#email-error').isVisible(), label('validates on blur'))
    await page.locator('#email').fill('aditi@example.com')
    await page.locator('#address').fill('Flat 4, Rose Apartments, 12th Main')
    await page.locator('#city').fill('Bengaluru')
    await page.locator('#pincode').fill('411001')
    await page.locator('#state').waitFor()
    check((await page.getByText('Delivery slot', { exact: true }).count()) === 0, label('no slot outside Bengaluru'))
    check(await page.getByText('Only available in Bengaluru:').isVisible(), label('unpostable named'))
    await page.locator('#state').fill('Maharashtra')
    await axe(page, label('checkout outstation'))
    await page.screenshot({ path: `${SHOTS}/flow-checkout-away-${width}.png`, fullPage: true })
    await pay.click()
    await page.getByText(/We couldn't place your order: .* can only be delivered in Bengaluru\./).waitFor()
    await page.locator('#pincode').fill('560038')
    await page.locator('#state').waitFor({ state: 'detached' })
    await page.locator('#note').fill('Happy birthday Aditi')
    await page.locator('label.choice', { hasText: '16:00–18:00' }).click()
    await page.reload({ waitUntil: 'networkidle' })
    check((await page.locator('#name').inputValue()) === 'Aditi Rao', label('draft restored'))
    check(await page.locator('input[name=slotId][value="16-18"]').isChecked(), label('slot restored'))
    check((await page.getByText('Cash on delivery').count()) === 0, label('cash on delivery hidden'))
    await page.locator('label.pay-option', { hasText: 'GPay, PhonePe, Paytm' }).click()
    check(/^Pay ₹/.test(await pay.innerText()), label('pay button'), await pay.innerText())
    await axe(page, label('checkout filled'))
    await page.screenshot({ path: `${SHOTS}/flow-checkout-${width}.png`, fullPage: true })

    // A lost connection must show the failure and keep the bag.
    const drop = (route) => (route.request().method() === 'POST' ? route.abort() : route.continue())
    await page.route('**/checkout', drop)
    expectFailures(true)
    await pay.click()
    await page.getByText('Preheating the oven…').waitFor()
    await shot('baking')
    await page.getByText(
      "We couldn't place your order: we could not reach the kitchen. Your bag is saved, so please try again.",
    ).waitFor()
    await page.unroute('**/checkout', drop)
    expectFailures(false)

    step = 'order'
    await pay.dblclick()
    await page.waitForURL(/\/orders\/[A-Za-z0-9_-]{43}\?new=1/, { timeout: 15000 })
    await page.getByRole('heading', { level: 1, name: 'Order placed' }).waitFor()
    await page.getByText('A receipt is on its way to aditi@example.com.').waitFor()
    const number = (await page.locator('.eyebrow').first().innerText()).match(/MC-[A-Z0-9]{8}/i)[0].toUpperCase()
    await page.reload({ waitUntil: 'networkidle' })
    await page.screenshot({ path: `${SHOTS}/flow-order-${width}.png`, fullPage: true })
    await axe(page, label('order'))
    check((await page.locator('.cart-count').count()) === 0, label('bag cleared'))
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('crumbini-order-links')).length)
    check(saved === 1, label('double click makes one order'), String(saved))

    step = 'lookup'
    await page.goto(`${BASE}/orders`, { waitUntil: 'networkidle' })
    await page.getByText('Recent orders on this device').waitFor()
    await shot('orders')
    await axe(page, label('orders list'))
    await page.getByLabel('Order ID').fill(number.toLowerCase())
    await page.getByLabel('Mobile number on the order').fill('9876500000')
    await page.getByRole('button', { name: 'Find my order' }).click()
    await page.getByText('We can’t find an order with that ID and mobile number.').waitFor()
    await page.getByLabel('Mobile number on the order').fill('+91 98765 43210')
    await page.getByRole('button', { name: 'Find my order' }).click()
    await page.getByRole('heading', { level: 1, name: 'Order placed' }).waitFor()
    check((await page.locator('.fresh-banner').count()) === 0, label('no new-order banner on revisit'))

    step = 'party'
    await page.goto(`${BASE}/party-orders`, { waitUntil: 'networkidle' })
    await page.getByRole('button', { name: 'Send on WhatsApp' }).click()
    for (const message of ['Add your name so we know who to reply to.', 'Pick the date you need the order.', 'Add a rough head count, e.g. 25.']) {
      check(await page.getByText(message).isVisible(), label(`party "${message.slice(0, 20)}"`))
    }
    await page.locator('label.choice', { hasText: 'Corporate' }).click()
    await page.getByLabel('Your name').fill('Aditi')
    await page.getByLabel('Company (optional)').fill('Rose Studio')
    await page.getByLabel('Date needed').fill('2020-01-01')
    await page.getByLabel('How many people?').focus()
    check(await page.getByText('We bake to order, so choose tomorrow or later.').isVisible(), label('past date'))
    await page.getByLabel('Date needed').fill(await page.getByLabel('Date needed').getAttribute('min'))
    await page.getByLabel('How many people?').fill('25')
    await context.route('https://wa.me/**', (route) => route.fulfill({ status: 200, contentType: 'text/html', body: '<p>stub</p>' }))
    const popup = context.waitForEvent('page')
    await page.getByRole('button', { name: 'Send on WhatsApp' }).click()
    await (await popup).close()
    await page.getByText('Press send in WhatsApp so it reaches us.').waitFor()
    const link = await page.getByRole('link', { name: 'Open it here.' }).getAttribute('href')
    check(decodeURIComponent(link).includes('Company: Rose Studio') && link.startsWith('https://wa.me/919000000000?text='), label('whatsapp message'), link)
    await axe(page, label('party filled'))

    step = 'contact and newsletter'
    await page.goto(`${BASE}/contact`, { waitUntil: 'networkidle' })
    check((await page.locator('.topic-list a').count()) === 4, label('four topics'))
    await page.getByRole('button', { name: 'Join' }).click()
    check(await page.locator('#newsletter-error').isVisible(), label('newsletter validation'))
    await page.getByLabel('Email address').fill('a@example.com')
    await page.getByRole('button', { name: 'Join' }).click()
    await page.getByText("You're on the list!").waitFor()
    await axe(page, label('newsletter'))

    step = 'carousel'
    await page.goto(BASE, { waitUntil: 'networkidle' })
    check((await visible('.carousel-controls')) === !phone, label('carousel arrows'))
    if (!phone) {
      const track = page.locator('.carousel-track')
      await page.getByRole('button', { name: 'Next', exact: true }).click()
      await page.waitForTimeout(900)
      check((await track.evaluate((el) => el.scrollLeft)) > 100, label('carousel moves'))
    }
    const strip = page.locator('.strip')
    await strip.focus()
    check((await page.locator('.strip-track').evaluate((el) => getComputedStyle(el).animationPlayState)) === 'paused', label('strip pauses on focus'))
    // Every mask and background asset used by the pages must resolve.
    const assets = await page.evaluate(() => [...document.querySelectorAll('.art, .footer-wordmark')]
      .filter((el) => getComputedStyle(el).maskImage === 'none').length)
    check(assets === 0, label('all mascot art has a mask'), String(assets))
    await page.screenshot({ path: `${SHOTS}/flow-home-top-${width}.png` })
  } catch (error) {
    check(false, `journey ${step}@${width} stopped`, error.message.slice(0, 600))
    await shot(`error-${step.replace(/\s+/g, '-')}`)
  }
  await context.close()
}

// ---------- Reduced motion ----------
{
  const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 375, height: 780 } })
  const page = await context.newPage()
  watch(page, () => 'reduced motion')
  await page.goto(BASE, { waitUntil: 'networkidle' })
  const animation = await page.locator('.strip-track').evaluate((el) => getComputedStyle(el).animationName)
  check(animation === 'none', 'reduced motion stops the strip', animation)
  await context.close()
}

await browser.close()
finish('Shop')
