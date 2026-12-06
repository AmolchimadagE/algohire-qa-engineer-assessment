import { addDays, formatDate, todayUtc } from './availability';

let sequence = 0;

export function guest(prefix: string) {
  sequence += 1;
  const stamp = `${Date.now().toString().slice(-7)}${sequence}`;
  return {
    firstname: `QA${prefix}`.slice(0, 18),
    lastname: `Edge${stamp}`.slice(0, 18),
    email: `qa.${prefix.toLowerCase()}.${stamp}@example.com`,
    phone: `07000${stamp.slice(-6)}`.slice(0, 11),
  };
}

export function pastStay() {
  const today = todayUtc();
  return {
    checkin: formatDate(addDays(today, -10)),
    checkout: formatDate(addDays(today, -8)),
  };
}

export function availableStayDates(nights = 2) {
  const today = todayUtc();
  const checkin = addDays(today, 30);
  return { checkin: formatDate(checkin), checkout: formatDate(addDays(checkin, nights)) };
}
