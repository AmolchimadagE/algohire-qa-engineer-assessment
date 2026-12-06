import { test, expect } from '@playwright/test';
import { availableStayDates, guest } from '../utils/testData';

const API_BASE = process.env.API_BASE_URL ?? 'https://restful-booker.herokuapp.com';
const API_USERNAME = process.env.RB_USERNAME ?? 'admin';
const API_PASSWORD = process.env.RB_PASSWORD ?? 'password123';

async function timed<T>(action: () => Promise<T>): Promise<{ value: T; ms: number }> {
  const start = Date.now();
  const value = await action();
  return { value, ms: Date.now() - start };
}

test.describe('Restful-booker API', () => {
  test('chained lifecycle: auth -> create -> read -> PUT -> PATCH -> DELETE -> gone', async ({ request }) => {
    const auth = await timed(() => request.post(`${API_BASE}/auth`, { data: { username: API_USERNAME, password: API_PASSWORD } }));
    expect(auth.value.status()).toBe(200);
    expect(auth.value.headers()['content-type']).toContain('application/json');
    expect(auth.ms, 'auth response time').toBeLessThan(5000);
    const token = (await auth.value.json()).token as string;
    expect(token, 'auth token').toBeTruthy();

    const stay = availableStayDates();
    const guestData = guest('Api');
    let bookingId: number | undefined;
    let deleted = false;

    try {
      const payload = {
        firstname: guestData.firstname,
        lastname: guestData.lastname,
        totalprice: 240,
        depositpaid: true,
        bookingdates: { checkin: stay.checkin, checkout: stay.checkout },
        additionalneeds: 'Breakfast',
      };

      const create = await timed(() => request.post(`${API_BASE}/booking`, { data: payload }));
      expect(create.value.status()).toBe(200);
      expect(create.value.headers()['content-type']).toContain('application/json');
      expect(create.ms, 'create response time').toBeLessThan(5000);
      const created = await create.value.json();
      bookingId = created.bookingid;
      expect(bookingId).toBeGreaterThan(0);
      expect(created.booking.firstname).toBe(payload.firstname);
      expect(created.booking.bookingdates.checkin).toBe(stay.checkin);

      const read = await request.get(`${API_BASE}/booking/${bookingId}`, { headers: { Accept: 'application/json' } });
      expect(read.status()).toBe(200);
      const readBody = await read.json();
      expect(readBody.lastname).toBe(payload.lastname);
      expect(readBody.totalprice).toBe(240);

      const update = await request.put(`${API_BASE}/booking/${bookingId}`, {
        headers: { 'Content-Type': 'application/json', Cookie: `token=${token}` },
        data: { ...payload, lastname: 'Updated', totalprice: 260 },
      });
      expect(update.status()).toBe(200);
      const updated = await update.json();
      expect(updated.lastname).toBe('Updated');
      expect(updated.totalprice).toBe(260);

      const afterUpdate = await request.get(`${API_BASE}/booking/${bookingId}`);
      expect((await afterUpdate.json()).lastname).toBe('Updated');

      const patch = await request.patch(`${API_BASE}/booking/${bookingId}`, {
        headers: { 'Content-Type': 'application/json', Cookie: `token=${token}` },
        data: { additionalneeds: 'Late checkout' },
      });
      expect(patch.status()).toBe(200);
      const patched = await patch.json();
      expect(patched.additionalneeds).toBe('Late checkout');
      expect(patched.lastname).toBe('Updated');

      const del = await request.delete(`${API_BASE}/booking/${bookingId}`, {
        headers: { 'Content-Type': 'application/json', Cookie: `token=${token}` },
      });
      expect(del.status()).toBe(201);
      deleted = true;

      const gone = await request.get(`${API_BASE}/booking/${bookingId}`);
      expect(gone.status()).toBe(404);
    } finally {
      if (bookingId && !deleted) {
        await request.delete(`${API_BASE}/booking/${bookingId}`, {
          headers: { 'Content-Type': 'application/json', Cookie: `token=${token}` },
        }).catch(() => undefined);
      }
    }
  });

  test('unauthenticated writes are rejected with 403', async ({ request }) => {
    const stay = availableStayDates();
    const payload = {
      firstname: 'QA',
      lastname: 'NoAuth',
      totalprice: 100,
      depositpaid: false,
      bookingdates: { checkin: stay.checkin, checkout: stay.checkout },
    };

    const put = await request.put(`${API_BASE}/booking/1`, { data: payload });
    const patch = await request.patch(`${API_BASE}/booking/1`, { data: { lastname: 'NoAuth' } });
    const del = await request.delete(`${API_BASE}/booking/1`, { data: {} });

    expect(put.status()).toBe(403);
    expect(patch.status()).toBe(403);
    expect(del.status()).toBe(403);
  });
});
