const fs = require('fs');
const { chromium } = require('playwright');

const OUT = 'evidence/ui';
const NET = 'evidence/network';
const BASE = 'https://automationintesting.online';

(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.goto(`${BASE}/admin`, { waitUntil: 'networkidle', timeout: 60000 });
  await page.fill('#username', 'admin');
  await page.fill('#password', 'password');
  await page.click('#doLogin');
  await page.waitForTimeout(4000);
  await page.goto(`${BASE}/admin/message`, { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(1500);

  const messages = await page.evaluate(async () => {
    const r = await fetch('/ui-api/message');
    return { status: r.status, body: await r.json() };
  });
  const target = (messages.body.messages || []).find(m => m.subject === 'QA assessment contact');
  console.log('TARGET:', JSON.stringify(target));
  const listText = await page.locator('body').innerText();
  await page.screenshot({ path: `${OUT}/admin-messages-list.png`, fullPage: true });

  let detail = null;
  let clicked = false;
  if (target) {
    const row = page.getByText('QA assessment contact', { exact: true });
    if (await row.count()) {
      await row.first().click();
      await page.waitForTimeout(1500);
      clicked = true;
      detail = await page.locator('body').innerText();
      await page.screenshot({ path: `${OUT}/admin-message-detail.png`, fullPage: true });
    }
  }

  let cleanup = null;
  if (target?.id) {
    cleanup = await page.evaluate(async msgId => {
      const r = await fetch(`/ui-api/message/${msgId}`, { method: 'DELETE' });
      return { status: r.status, text: await r.text() };
    }, target.id);
  }
  const after = await page.evaluate(async () => {
    const r = await fetch('/ui-api/message');
    return { status: r.status, body: await r.json() };
  });
  fs.writeFileSync(`${NET}/message-admin-check.json`, JSON.stringify({ messages, target, clicked, detail, cleanup, after }, null, 2));
  console.log(JSON.stringify({ target, clicked, detailSnippet: detail?.slice(0, 800), cleanup, afterContains: JSON.stringify(after.body).includes('QA assessment contact') }, null, 2));
  await browser.close();
})();
