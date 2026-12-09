// Shared helpers for the browser checks. Uses an installed Edge or Chrome.
import { mkdirSync } from 'node:fs'
import { AxeBuilder } from '@axe-core/playwright'
import { chromium } from 'playwright'

export const BASE = process.env.BASE_URL ?? 'http://localhost:3100'
export const ADMIN = process.env.ADMIN_URL ?? 'http://localhost:3101'
export const SHOTS = process.env.SHOTS_DIR ?? '.data/screenshots'
mkdirSync(SHOTS, { recursive: true })

export function requireE2E() {
  if (process.env.E2E !== '1') {
    console.error('Run this with "npm run check:browser": it writes test orders to a temporary database.')
    process.exit(1)
  }
}

let failures = 0
export const check = (ok, name, detail = '') => {
  if (!ok) failures++
  if (!ok || process.env.VERBOSE) console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `: ${detail}` : ''}`)
}

export function finish(name) {
  console.log(failures === 0 ? `${name} checks passed.` : `${name}: ${failures} check(s) failed.`)
  process.exit(failures === 0 ? 0 : 1)
}

export async function launch() {
  for (const channel of ['msedge', 'chrome', undefined]) {
    try { return await chromium.launch({ channel }) } catch { /* try the next one */ }
  }
  throw new Error('No Edge, Chrome or Playwright Chromium found')
}

/** Reports console and network problems. Returns a switch for steps that break things on purpose. */
export function watch(page, label) {
  let expecting = false
  page.on('console', (m) => {
    if (expecting || (m.type() !== 'error' && m.type() !== 'warning')) return
    // Development-only advice from the animation library when the tester asks for reduced motion.
    if (m.text().startsWith('You have Reduced Motion enabled')) return
    // A missing page is expected to answer 404.
    if (/status of 404/.test(m.text()) && /\/nope/.test(page.url())) return
    check(false, `${label()} console ${m.type()}`, m.text().slice(0, 300))
  })
  page.on('response', (r) => {
    if (!expecting && r.status() >= 400 && !/\/nope/.test(r.url())) {
      check(false, `${label()} HTTP ${r.status()}`, r.url())
    }
  })
  page.on('pageerror', (e) => check(false, `${label()} page error`, e.message))
  page.on('requestfailed', (r) => {
    // Navigating away cancels prefetches; that is not a fault.
    if (!expecting && r.failure()?.errorText !== 'net::ERR_ABORTED') {
      check(false, `${label()} request failed`, r.url())
    }
  })
  return (value) => { expecting = value }
}

/** Scrolls through the page so that every fade-in has happened. */
export async function settle(page) {
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 300) {
      window.scrollTo({ top: y, behavior: 'instant' })
      await new Promise((r) => setTimeout(r, 40))
    }
    window.scrollTo({ top: 0, behavior: 'instant' })
  })
  await page.waitForTimeout(800)
}

/** Elements poking out of the viewport, ignoring things that scroll or clip on purpose. */
export const overflow = (page) => page.evaluate(() => {
  const width = document.documentElement.clientWidth
  const clipped = (el) => {
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      if (getComputedStyle(p).overflowX !== 'visible') return true
    }
    return false
  }
  return [...document.querySelectorAll('body *')]
    .filter((el) => {
      const r = el.getBoundingClientRect()
      return r.width > 1 && r.height > 1 && (r.right > width + 1 || r.left < -1) && !clipped(el)
    })
    .slice(0, 5)
    .map((el) => `${el.tagName.toLowerCase()}.${el.getAttribute('class') ?? ''}`)
})

export async function axe(page, name) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  for (const v of violations) {
    check(false, `${name} axe ${v.id}`, v.nodes.slice(0, 4).map((n) => `${n.target.join(' ')} [${n.any[0]?.message ?? ''}]`).join(' | '))
  }
}
