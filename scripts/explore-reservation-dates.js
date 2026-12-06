const fs = require('fs');
const { chromium } = require('playwright');

const OUT = 'evidence/ui';
const NET = 'evidence/network';

const cases = [
  { name: 'reservation-valid-available', url: 'https://automationintesting.online/reservation/1?checkin=2026-12-10&checkout=2026-12-12' },
  { name: 'reservation-checkout-before-checkin', url: 'https://automationintesting.online/reservation/1?checkin=2026-12-15&checkout=2026-12-14' },
  { name: 'reservation-same-day', url: 'https://automationintesting.online/reservation/1?checkin=2026-12-15&checkout=2026-12-15' },
  { name: 'reservation-past-dates', url: 'https://automationintesting.online/reservation/1?checkin=2026-11-01&checkout=2026-11-03' },
  { name: 'reservation-invalid-date-string', url: 'https://automationintesting.online/reservation/1?checkin=not-a-date&checkout=2026-12-20' },
  { name: 'reservation-missing-params', url: 'https://automationintesting.online/reservation/1' },
];

(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const results = [];
  for (const c of cases) {
    const xhr = [];
    const onResp = async r => {
      const rt = r.request().resourceType();
      if (rt === 'fetch' || rt === 'xhr') {
        let body = '';
        try { body = (await r.text()).slice(0, 3000); } catch (e) { body = '<unavailable>'; }
        xhr.push({ status: r.status(), method: r.request().method(), url: r.url(), body });
      }
    };
    page.on('response', onResp);
    let bodyText = '';
    let error = '';
    try {
      await page.goto(c.url, { waitUntil: 'networkidle', timeout: 60000 });
      await page.waitForTimeout(1200);
      bodyText = await page.locator('body').innerText();
      await page.screenshot({ path: `${OUT}/${c.name}.png`, fullPage: true });
    } catch (e) {
      error = e.message;
    }
    const price = bodyText.match(/Price Summary[\s\S]{0,220}/)?.[0] || null;
    const unavailableCount = (bodyText.match(/Unavailable/g) || []).length;
    const reserveVisible = await page.getByRole('button', { name: 'Reserve Now' }).isVisible().catch(() => false);
    const reserveEnabled = await page.getByRole('button', { name: 'Reserve Now' }).isEnabled().catch(() => false);
    results.push({ name: c.name, url: c.url, error, price, unavailableCount, reserveVisible, reserveEnabled, bodySnippet: bodyText.slice(0, 1200), xhr });
    fs.writeFileSync(`${NET}/${c.name}.json`, JSON.stringify(xhr, null, 2));
    page.off('response', onResp);
  }
  fs.writeFileSync(`${OUT}/reservation-date-cases.json`, JSON.stringify(results, null, 2));
  console.log(JSON.stringify(results.map(r => ({ name: r.name, error: r.error, price: r.price, unavailableCount: r.unavailableCount, reserveVisible: r.reserveVisible, reserveEnabled: r.reserveEnabled })), null, 2));
  await browser.close();
})();
