import { test, expect, Page, Response } from '@playwright/test';
import { ReservationPage } from '../pages/ReservationPage';
import { AdminPage } from '../pages/AdminPage';
import { findAvailableStay } from '../utils/availability';
import { guest, pastStay } from '../utils/testData';

async function submitAndCapture(page: Page, reservation: ReservationPage): Promise<Response> {
  const [response] = await Promise.all([
    page.waitForResponse(r => r.url().includes('/ui-api/booking') && r.request().method() === 'POST'),
    reservation.submit(),
  ]);
  return response;
}

test.describe('Booking rules', () => {
  test('TC-011 valid booking is created, confirmed and cleaned up', async ({ page }) => {
    const stay = await findAvailableStay(page);
    const reservation = new ReservationPage(page);
    let bookingId: number | undefined;

    try {
      await reservation.goto(stay.roomId, stay.checkin, stay.checkout);
      await reservation.openBookingForm();
      await reservation.fillGuest(guest('Valid'));

      const response = await submitAndCapture(page, reservation);
      expect(response.status(), 'POST /ui-api/booking should create a booking').toBe(201);

      const body = await response.json();
      bookingId = body.bookingid;
      expect(bookingId).toBeGreaterThan(0);

      await expect(reservation.bookingConfirmed).toBeVisible();
      await expect(page.locator('body')).toContainText(stay.checkin);
      await expect(page.locator('body')).toContainText(stay.checkout);
    } finally {
      if (bookingId) await AdminPage.deleteBooking(page, bookingId);
    }
  });

  test('TC-013 past check-in dates are rejected', async ({ page }) => {
    test.fail(); // Known defect BUG-01: the site accepts stays in the past.
    const stay = await findAvailableStay(page);
    const past = pastStay();
    const reservation = new ReservationPage(page);
    let bookingId: number | undefined;

    try {
      await reservation.goto(stay.roomId, past.checkin, past.checkout);
      await reservation.openBookingForm();
      await reservation.fillGuest(guest('Past'));

      const response = await submitAndCapture(page, reservation);
      if (response.status() === 201) bookingId = (await response.json()).bookingid;

      expect(response.status(), 'past dates should be rejected with a 4xx').toBeGreaterThanOrEqual(400);
      await expect(reservation.bookingConfirmed).not.toBeVisible();
      await expect(page.getByText(/past|invalid|check.?in/i).first()).toBeVisible();
    } finally {
      if (bookingId) await AdminPage.deleteBooking(page, bookingId);
    }
  });

  test('TC-014 checkout before check-in is rejected', async ({ page }) => {
    test.fail(); // Known defect BUG-02: negative nights and a negative total are shown.
    const stay = await findAvailableStay(page);
    const reservation = new ReservationPage(page);

    await reservation.goto(stay.roomId, stay.checkout, stay.checkin);
    await reservation.openBookingForm();

    const text = await reservation.bodyText();
    expect(text, 'a reversed stay must not be priced with negative nights').not.toMatch(/-\d+\s*nights/i);
    await expect(reservation.reserveButton, 'submission must be blocked for reversed dates').toBeDisabled();
  });

  test('TC-015 same-day zero-night booking is rejected', async ({ page }) => {
    test.fail(); // Known defect BUG-03: a zero-night stay is priced at GBP 40 and then 409s.
    const stay = await findAvailableStay(page);
    const reservation = new ReservationPage(page);

    await reservation.goto(stay.roomId, stay.checkin, stay.checkin);
    await reservation.openBookingForm();

    const text = await reservation.bodyText();
    expect(text, 'a zero-night stay must not be priced').not.toMatch(/x\s*0\s*nights/i);
    await expect(reservation.reserveButton, 'submission must be blocked for a zero-night stay').toBeDisabled();
  });

  test('TC-023 invalid date string never produces NaN pricing', async ({ page }) => {
    test.fail(); // Known defect BUG-04: the page renders "x NaN nights" and "£NaN".
    const stay = await findAvailableStay(page);
    const reservation = new ReservationPage(page);

    await reservation.goto(stay.roomId, 'not-a-date', stay.checkout);
    await reservation.openBookingForm();

    const text = await reservation.bodyText();
    expect(text, 'price summary must not show NaN').not.toMatch(/NaN/);
    expect(text, 'the user should get a date validation message').toMatch(/valid date|invalid date|select .*date/i);
  });
});
