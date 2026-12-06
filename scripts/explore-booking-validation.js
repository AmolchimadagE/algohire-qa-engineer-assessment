const fs = require('fs');
const { chromium } = require('playwright');

const OUT = 'evidence/ui';
const NET = 'evidence/network';
const BASE = 'https://automationintesting.online';

const cases = [
  {
    name: 'booking-empty-fields',
    url: `${BASE}/reservation/1?checkin=2026-12-20&checkout=2026-12-22`,
    fields: { Firstname: '', Lastname: '', Email: '', Phone: '' },
    expect: 'Validation should block empty required fields',
  },
  {
    name: 'booking-invalid-email',
    url: `${BASE}/reservation/1?checkin=2026-12-20&checkout=2026-12-22`,
    fields: { Firstname: 'QA Edge', Lastname: 'InvalidEmail', Email: 'not-an-email', Phone: '07000000002' },
    expect: 'Validation should reject invalid email',
  },
  {
    name: 'booking-same-day',
    url: `${BASE}/reservation/1?checkin=2026-12-20&checkout=2026-12-20`,
    fields: { Firstname: 'QA Edge', Lastname: 'SameDay', Email: 'qa.edge.sameday@example.com', Phone: '07000000003' },
    expect: 'Zero-night booking should be rejected',
  },
  {
    name: 'booking-past-dates',
    url: `${BASE}/reservation/1?checkin=2026-11-01&checkout=2026-11-03`,
    fields: { Firstname: 'QA Edge', Lastname: 'PastDates', Email: 'qa.edge.past@example.com', Phone: '07000000004' },
    expect: 'Past dates should be rejected',
  },
  {
    name: 'booking-checkout-before-checkin',
    url: `${BASE}/reservation/1?checkin=2026-12-22&checkout=2026-12-20`,
    fields: { Firstname: 'QA Edge', Lastname: 'NegativeNights', Email: 'qa.edge.negative@example.com', Phone: '07000000005' },
    expect: 'Checkout before checkin should be rejected',
  },
  {
    name: 'booking-invalid-date-string',
    url: `${BASE}/reservation/1?checkin=not-a-date&checkout=2026-12-20`,
    fields: { Firstname: 'QA Edge', Lastname: 'InvalidDate', Email: 'qa.edge.invaliddate@example.com', Phone: '07000000006' },
    expect: 'Invalid date string should be rejected',
  },
];

(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  let posts = [];
  page.on('response', async r => {
    if (r.request().method() === 'POST' && r.url().includes('/ui-api/booking')) {
      let body = '';
      try { body = await r.text(); } catch (e) { body = '<unavailable>'; }
      posts.push({ status: r.status(), url: r.url(), body });
    }
  });

  // log in so we can clean up created bookings
  await page.goto(`${BASE}/admin`, { waitUntil: 'networkidle', timeout: 60000 });
  await page.fill('#username', 'admin');
  await page.fill('#password', 'password');
  await page.click('#doLogin');
  await page.waitForTimeout(4000);

  const results = [];
  for (const c of cases) {
    posts = [];
    let bodyText = '';
    let error = '';
    let formOpened = false;
    try {
      await page.goto(c.url, { waitUntil: 'networkidle', timeout: 60000 });
      await page.waitForTimeout(1000);
      await page.click('#doReservation');
      await page.waitForTimeout(800);
      formOpened = await page.getByPlaceholder('Firstname').isVisible().catch(() => false);
      if (formOpened) {
        for (const [ph, value] of Object.entries(c.fields)) {
          await page.getByPlaceholder(ph).fill(value);
        }
        await page.getByRole('button', { name: 'Reserve Now' }).click();
        await page.waitForTimeout(4000);
      }
      bodyText = await page.locator('body').innerText();
      await page.screenshot({ path: `${OUT}/${c.name}.png`, fullPage: true });
    } catch (e) {
      error = e.message;
    }
    const post = posts[0] || null;
    let bookingId = null;
    if (post && post.body) {
      try { bookingId = JSON.parse(post.body).bookingid ?? null; } catch (e) {}
    }
    let cleanup = null;
    if (bookingId) {
      try {
        cleanup = await page.evaluate(async id => {
          const r = await fetch(`/ui-api/booking/${id}`, { method: 'DELETE' });
          return { status: r.status, text: await r.text() };
        }, bookingId);
      } catch (e) {
        cleanup = { error: e.message };
      }
    }
    results.push({
      name: c.name,
      url: c.url,
      fields: c.fields,
      expected: c.expect,
      formOpened,
      post,
      bookingId,
      cleanup,
      pageText: bodyText.slice(0, 1500),
      error,
    });
    fs.writeFileSync(`${NET}/${c.name}.json`, JSON.stringify({ post, bookingId, cleanup }, null, 2));
  }
  fs.writeFileSync(`${OUT}/booking-validation-cases.json`, JSON.stringify(results, null, 2));
  console.log(JSON.stringify(results.map(r => ({ name: r.name, formOpened: r.formOpened, postStatus: r.post?.status, bookingId: r.bookingId, cleanup: r.cleanup, pageText: r.pageText.slice(0, 220) })), null, 2));
  await browser.close();
})();
