import { test, expect } from '@playwright/test';
import { AdminPage } from '../pages/AdminPage';
import { availableStayDates, guest } from '../utils/testData';

test.describe('UI / API agreement', () => {
  test('TC-032 product API rejects a booking for a nonexistent room', async ({ page }) => {
    test.fail(); // Known defect BUG-08: POST /ui-api/booking accepts roomid 9999.
    await AdminPage.login(page);

    const dates = availableStayDates();
    const data = guest('Orphan');
    const result = await page.evaluate(async payload => {
      const r = await fetch('/ui-api/booking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      return { status: r.status, body: await r.text() };
    }, { ...dates, depositpaid: false, roomid: 9999, ...data });

    let bookingId: number | undefined;
    if (result.status === 201) {
      const json = JSON.parse(result.body);
      bookingId = json.bookingid;
      expect(json.roomid, 'the API echoes the nonexistent room id').toBe(9999);
    }

    try {
      expect(result.status, 'a room that does not exist must not be bookable').toBe(400);
    } finally {
      if (bookingId) await AdminPage.deleteBooking(page, bookingId);
    }
  });
});
