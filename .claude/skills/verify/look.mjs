#!/usr/bin/env node
// Opens pages of the running app (sample data, see SKILL.md) and saves a picture of each, so a change can be looked at.
// Fails on an error page, an error in the console, a file that did not load or a page that scrolls sideways.
//   node .claude/skills/verify/look.mjs / /shipments --as amelia.hart [--phone] [--base http://localhost:3000] [--out look]
// --as: the first part of a demo e-mail (the seed prints the administrator's), "console" for the super admin, or nothing
// for a visitor. The password is SHOWCASE_PASSWORD, or the seed's own.
import { createHmac } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const args = process.argv.slice(2);
const value = (name, fallback) => {
  const i = args.indexOf(name);
  return i < 0 ? fallback : args.splice(i, 2)[1];
};
const as = value('--as', '');
const base = value('--base', as === 'console' ? 'http://localhost:5173' : 'http://localhost:3000');
const out = path.resolve(value('--out', 'look'));
const phone = args.includes('--phone');
// Relay's chat is served by Supabase, which is not part of the sample set-up: its 502 does not count.
const NOT_HERE = /\/api\/v1\/relay\//;
const pages = args.filter((a) => a.startsWith('/'));
if (!pages.length) {
  console.error('usage: node .claude/skills/verify/look.mjs /page [/page …] [--as NAME|console] [--phone] [--base URL] [--out folder]');
  process.exit(2);
}
if (as && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(base)) {
  console.error('signed-in pictures are for sample data on this machine only');
  process.exit(2);
}

/** The six digits an authenticator app shows now. */
function totp(secret) {
  const bits = [...secret].map((c) => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(c).toString(2).padStart(5, '0')).join('');
  const key = Buffer.from(bits.match(/.{8}/g).map((b) => parseInt(b, 2)));
  const step = Buffer.alloc(8);
  step.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000)));
  const hash = createHmac('sha1', key).update(step).digest();
  return String((hash.readUInt32BE(hash[19] & 15) & 0x7fffffff) % 1_000_000).padStart(6, '0');
}

const { chromium } = createRequire(path.resolve('package.json'))('@playwright/test');
const chrome = [process.env.PLAYWRIGHT_CHROMIUM_PATH, '/opt/pw-browsers/chromium'].find((p) => p && existsSync(p));
const browser = await chromium.launch(chrome ? { executablePath: chrome } : {});
const context = await browser.newContext(
  phone ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 860 } }
);
const page = await context.newPage();
if (as) {
  const platform = as === 'console';
  await page.goto(base + (platform ? '/login' : '/login?tenant=harbourline'));
  await page.locator('input[type=email]').fill(platform ? 'console@harbourline.example' : `${as}@harbourline.example`);
  await page.locator('input[type=password]').fill(process.env.SHOWCASE_PASSWORD ?? 'Showcase2026!');
  const enrolling = page.waitForResponse((r) => r.url().endsWith('/mfa/enroll/start'), { timeout: 5_000 }).catch(() => null);
  await page.locator('button[type=submit]').click();
  if (platform) {
    // the console always wants a second step: enrol once, and keep the sample account's secret beside the pictures
    const file = path.join(out, 'console-totp.txt');
    const enrolled = await enrolling;
    if (enrolled) {
      mkdirSync(out, { recursive: true });
      writeFileSync(file, new URL((await enrolled.json()).otpauth).searchParams.get('secret'));
    }
    await page.getByLabel('6-digit code').fill(totp(readFileSync(file, 'utf8')));
    await page.locator('button[type=submit]').click();
  }
  await page.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 60_000 });
}
mkdirSync(out, { recursive: true });
let bad = 0;
for (const target of pages) {
  const faults = [];
  const onConsole = (m) => m.type() === 'error' && !NOT_HERE.test(m.location().url) && faults.push(`console: ${m.text().slice(0, 160)}`);
  const onResponse = (r) => r.status() >= 400 && !NOT_HERE.test(r.url()) && faults.push(`${r.status()} ${r.url().slice(0, 120)}`);
  page.on('console', onConsole);
  page.on('response', onResponse);
  await page.goto(base + target, { waitUntil: 'load', timeout: 90_000 });
  await page.waitForTimeout(3000);
  const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  if (over > 0) faults.push(`scrolls sideways by ${over} px`);
  if (as && new URL(page.url()).pathname.startsWith('/login')) faults.push('sent back to the sign-in page');
  const file = path.join(out, `${phone ? 'phone' : 'wide'}-${as || 'visitor'}${target.replace(/[^a-z0-9]+/gi, '_')}.png`);
  await page.screenshot({ path: file, fullPage: true });
  page.off('console', onConsole);
  page.off('response', onResponse);
  console.log(faults.length ? 'BAD  ' : 'ok   ', target, '->', new URL(page.url()).pathname, file);
  for (const f of new Set(faults)) console.log('       ', f);
  bad += faults.length ? 1 : 0;
}
await browser.close();
console.log(bad ? `${bad} page(s) with a fault` : 'Every page opened cleanly. Now look at the pictures: a clean page can still be wrong.');
process.exit(bad ? 1 : 0);
