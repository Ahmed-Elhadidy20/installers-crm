#!/usr/bin/env node
/**
 * Checks the live app against the real Firestore.
 *
 *   ADMIN_PASS_FILE=/tmp/admin-pass.txt node scripts/verify-live.mjs
 *
 * Needs Playwright with Chrome:  npm i -D @playwright/test
 * Prints PASS/FAIL lines and exits non-zero on any failure.
 */
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';

const URL = process.env.APP_URL || 'https://installers-crm.pages.dev/';
const adminPass = process.env.ADMIN_PASS_FILE ? readFileSync(process.env.ADMIN_PASS_FILE, 'utf8').trim() : '';
const adminUser = process.env.ADMIN_USER || 'admin';
const fails = [];
const check = (ok, label) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${label}`); if (!ok) fails.push(label); };

const browser = await chromium.launch({ channel: 'chrome', args: ['--no-sandbox'] });
const errorBanner = (t) => /مفيش صلاحية|مش قادر أحمّل/.test(t);

{
  const p = await browser.newPage({ viewport: { width: 1440, height: 950 } });
  await p.goto(URL, { waitUntil: 'networkidle' });
  await p.click('button:has-text("دخول سريع")');
  await p.waitForTimeout(9000);
  const t = await p.evaluate(() => document.body.innerText);
  check(!errorBanner(t), 'demo login shows no permission error');
  check(/الحديدي/.test(t), 'demo login shows the seeded company name');
  check((await p.locator('button:has-text("عميل جديد")').count()) === 0, 'demo login has no add-client button');
  await p.screenshot({ path: '/tmp/verify-demo.png', fullPage: true });
  await p.close();
}

if (adminPass) {
  const p = await browser.newPage({ viewport: { width: 1440, height: 950 } });
  await p.goto(URL, { waitUntil: 'networkidle' });
  await p.fill('input[name="u"]', adminUser);
  await p.fill('input[name="p"]', adminPass);
  await p.click('button[type="submit"]');
  await p.waitForTimeout(9000);
  const t = await p.evaluate(() => document.body.innerText);
  check(!errorBanner(t), 'admin login shows no permission error');
  await p.goto(URL + '#/clients', { waitUntil: 'networkidle' });
  await p.waitForTimeout(2500);
  check((await p.locator('button:has-text("عميل")').count()) > 0, 'admin sees an add-client control');
  await p.screenshot({ path: '/tmp/verify-admin.png', fullPage: true });
  await p.close();
}

await browser.close();
if (fails.length) { console.error('failed:', fails.join(', ')); process.exit(1); }
console.log('all checks passed');
