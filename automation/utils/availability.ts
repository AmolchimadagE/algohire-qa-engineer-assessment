import { Page } from '@playwright/test';

export function formatDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function addDays(date: Date, days: number): Date {
  const copy = new Date(date.getTime());
  copy.setUTCDate(copy.getUTCDate() + days);
  return copy;
}

export function todayUtc(): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

export interface Stay {
  roomId: number;
  checkin: string;
  checkout: string;
}

/**
 * The public site is shared, so fixed rooms/dates are flaky. Read the room list
 * and each room's unavailable ranges, then pick a room and a two-night window
 * that does not overlap anything already booked.
 */
export async function findAvailableStay(
  page: Page,
  { nights = 2, leadDays = 30, maxDaysToScan = 90 }: { nights?: number; leadDays?: number; maxDaysToScan?: number } = {},
): Promise<Stay> {
  if (!page.url().startsWith('http')) {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
  }

  const roomList = await page.evaluate(async () => {
    const r = await fetch('/ui-api/room');
    return r.json();
  });

  const roomIds: number[] = [...new Set<number>((roomList.rooms ?? []).map((r: { roomid: number }) => r.roomid))]
    .filter(id => Number.isInteger(id) && id > 0)
    .sort((a, b) => a - b);

  if (!roomIds.length) throw new Error('No rooms returned by /ui-api/room');

  const reports: Record<string, Array<{ start: string; end: string }>> = await page.evaluate(async ids => {
    const out: Record<string, Array<{ start: string; end: string }>> = {};
    await Promise.all(ids.map(async id => {
      const r = await fetch(`/ui-api/report/room/${id}`);
      out[String(id)] = await r.json();
    }));
    return out;
  }, roomIds);

  const today = todayUtc();

  for (const roomId of roomIds) {
    const unavailable = (reports[String(roomId)] ?? []).map(range => {
      const start = new Date(`${range.start}T00:00:00Z`);
      const end = addDays(new Date(`${range.end}T00:00:00Z`), 1);
      return { start, end };
    });

    for (let offset = 0; offset < maxDaysToScan; offset += 1) {
      const checkin = addDays(today, leadDays + offset);
      const checkout = addDays(checkin, nights);
      const overlaps = unavailable.some(range => checkin < range.end && checkout > range.start);
      if (!overlaps) {
        return { roomId, checkin: formatDate(checkin), checkout: formatDate(checkout) };
      }
    }
  }

  throw new Error('Could not find an available room/stay in the scanned window');
}
