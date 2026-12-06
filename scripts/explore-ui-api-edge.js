const fs = require('fs');
const { chromium } = require('playwright');

const BASE = 'https://automationintesting.online';
const OUT = 'evidence/network';

(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.goto(`${BASE}/admin`, { waitUntil: 'networkidle', timeout: 60000 });
  await page.fill('#username', 'admin');
  await page.fill('#password', 'password');
  await page.click('#doLogin');
  await page.waitForTimeout(4000);

  const probes = [];
  async function postBooking(name, body) {
    const res = await page.evaluate(async payload => {
      const r = await fetch('/ui-api/booking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const text = await r.text();
      let json = null; try { json = JSON.parse(text); } catch (e) {}
      return { status: r.status, body: text, json };
    }, body);
    probes.push({ name, request: body, response: res });
    console.log(name, res.status, res.body.slice(0, 300));
    return res;
  }

  const base = { bookingdates: { checkin: '2026-12-20', checkout: '2026-12-22' }, depositpaid: false, email: 'qa.api.probe@example.com', firstname: 'QA Api', lastname: 'Probe', phone: '07000000099' };
  const unknownRoom = await postBooking('ui-api-unknown-roomid', { ...base, roomid: 9999 });
  const missingRoom = await postBooking('ui-api-missing-roomid', { ...base, lastname: 'NoRoom' });
  const pastDates = await postBooking('ui-api-past-dates', { ...base, lastname: 'Past', bookingdates: { checkin: '2026-11-01', checkout: '2026-11-03' }, roomid: 1 });
  const sameDay = await postBooking('ui-api-same-day', { ...base, lastname: 'SameDay', bookingdates: { checkin: '2026-12-20', checkout: '2026-12-20' }, roomid: 1 });

  // cleanup any booking that got an id
  const cleanups = [];
  for (const p of probes) {
    const id = p.response.json && (p.response.json.bookingid || p.response.json.bookingId || p.response.json.id);
    if (id) {
      const c = await page.evaluate(async id => {
        const r = await fetch(`/ui-api/booking/${id}`, { method: 'DELETE' });
        return { status: r.status, body: await r.text() };
      }, id);
      cleanups.push({ id, ...c });
    }
  }
  fs.writeFileSync(`${OUT}/ui-api-probes.json`, JSON.stringify({ probes, cleanups }, null, 2));
  console.log('CLEANUP', JSON.stringify(cleanups));
  await browser.close();
})();
