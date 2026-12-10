// Run with Playwright installed: node test/form-browser.cjs [live URL].
// Intercepts Postie; this never creates an enquiry or sends email.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const live = process.argv[2];
const url = live || 'https://base13.test/';

async function check() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    for (const viewport of [{ width: 1280, height: 900 }, { width: 390, height: 844 }]) {
      const page = await browser.newPage({ viewport });
      if (!live) await page.route('https://base13.test/**', async route => {
        const pathname = new URL(route.request().url()).pathname;
        const file = path.join(__dirname, '..', pathname === '/' ? 'index.html' : pathname);
        try { await fs.access(file); await route.fulfill({ path: file }); }
        catch { await route.fulfill({ status: 404 }); }
      });
      let calls = 0;
      await page.route('https://postie.duncanclaw.ai/submissions', async route => {
        if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: {
          'access-control-allow-origin': '*', 'access-control-allow-methods': 'POST',
          'access-control-allow-headers': 'content-type,x-api-key',
        } });
        const ok = ++calls === 2;
        return route.fulfill({ status: ok ? 200 : 503, json: { ok }, headers: { 'access-control-allow-origin': '*' } });
      });
      await page.goto(url);
      const form = page.locator('#motion-form');
      const thanks = page.locator('#motion-thanks');
      assert.equal(await form.isVisible(), true);
      assert.equal(await thanks.isVisible(), false);
      await form.locator('[name=company]').fill('Browser test');
      await form.locator('[name=email]').fill('test@example.com');
      const button = form.locator('button[type=submit]');
      await button.click();
      await form.getByText('That didn’t send.', { exact: false }).waitFor();
      assert.equal(await button.isEnabled(), true);
      assert.equal(await thanks.isVisible(), false);
      await button.click();
      await thanks.waitFor({ state: 'visible' });
      assert.equal(await form.isVisible(), false, 'the grid must not override hidden');
      assert.equal(await page.getByText('Sending…', { exact: true }).isVisible(), false);
      assert.equal(calls, 2);
      console.log(`${viewport.width}px: success hides form; failure leaves it retryable`);
      await page.close();
    }
  } finally { await browser.close(); }
}
check().catch(error => { console.error(error); process.exitCode = 1; });
