const fs = require('fs');
const { chromium } = require('playwright');

const OUT = 'evidence/ui';
const NET = 'evidence/network';
const BASE = 'https://automationintesting.online';

(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  let posts = [];
  page.on('response', async r => {
    if (r.request().method() === 'POST' && r.url().includes('/ui-api/message')) {
      let body = '';
      try { body = await r.text(); } catch (e) { body = '<unavailable>'; }
      posts.push({ status: r.status(), url: r.url(), body });
    }
  });

  await page.goto(`${BASE}/admin`, { waitUntil: 'networkidle', timeout: 60000 });
  await page.fill('#username', 'admin');
  await page.fill('#password', 'password');
  await page.click('#doLogin');
  await page.waitForTimeout(4000);

  const results = [];
  async function attempt(name, data) {
    posts = [];
    await page.goto(`${BASE}/`, { waitUntil: 'networkidle', timeout: 60000 });
    await page.waitForTimeout(1000);
    if (data.name !== undefined) await page.fill('#name', data.name);
    if (data.email !== undefined) await page.fill('#email', data.email);
    if (data.phone !== undefined) await page.fill('#phone', data.phone);
    if (data.subject !== undefined) await page.fill('#subject', data.subject);
    if (data.description !== undefined) await page.fill('#description', data.description);
    await page.getByRole('button', { name: 'Submit' }).click();
    await page.waitForTimeout(4000);
    const text = await page.locator('body').innerText();
    const visibleErrors = await page.locator('text=/must not|invalid|required|error|blank|well-formed/i').count().catch(() => 0);
    await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true });
    const post = posts[0] || null;
    let id = null;
    if (post?.body) {
      try { const j = JSON.parse(post.body); id = j.messageid ?? j.id ?? null; } catch (e) {}
    }
    results.push({ name, data, post, id, visibleErrors, pageText: text.slice(0, 2000) });
    fs.writeFileSync(`${NET}/${name}.json`, JSON.stringify({ post, id }, null, 2));
    return id;
  }

  await attempt('contact-empty', { name: '', email: '', phone: '', subject: '', description: '' });
  await attempt('contact-invalid-email', { name: 'QA Contact', email: 'bad-email', phone: '07000000010', subject: 'QA invalid email', description: 'This should be rejected.' });
  const id = await attempt('contact-valid', { name: 'QA Contact', email: 'qa.contact.assess@example.com', phone: '07000000011', subject: 'QA assessment contact', description: 'Made-up test message. Please ignore and delete.' });

  if (id) {
    await page.goto(`${BASE}/admin/message`, { waitUntil: 'networkidle', timeout: 60000 });
    await page.waitForTimeout(1500);
    const adminText = await page.locator('body').innerText();
    await page.screenshot({ path: `${OUT}/admin-messages-after-contact.png`, fullPage: true });
    const cleanup = await page.evaluate(async msgId => {
      const r = await fetch(`/ui-api/message/${msgId}`, { method: 'DELETE' });
      return { status: r.status, text: await r.text() };
    }, id);
    results.push({ adminMessagesContains: adminText.includes('QA assessment contact'), cleanup });
    fs.writeFileSync(`${OUT}/contact-valid-admin-check.json`, JSON.stringify({ id, adminMessagesContains: adminText.includes('QA assessment contact'), cleanup, adminText: adminText.slice(0, 3000) }, null, 2));
  }

  fs.writeFileSync(`${OUT}/contact-cases.json`, JSON.stringify(results, null, 2));
  console.log(JSON.stringify(results.map(r => ({ name: r.name, postStatus: r.post?.status, postBody: r.post?.body, id: r.id, visibleErrors: r.visibleErrors, adminMessagesContains: r.adminMessagesContains, cleanup: r.cleanup })), null, 2));
  await browser.close();
})();
