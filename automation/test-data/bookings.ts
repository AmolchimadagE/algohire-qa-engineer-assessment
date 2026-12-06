/**
 * Boundary/negative data used by the booking automation and kept as a readable
 * catalogue for future data-driven runs. Dates are supplied by the test so the
 * suite keeps working as the fixed calendar moves.
 */
export const bookingBoundaryCases = [
  { id: 'TC-013', title: 'Past check-in', offsetCheckin: -10, offsetCheckout: -8, shouldBeRejected: true, knownDefect: true },
  { id: 'TC-014', title: 'Checkout before check-in', offsetCheckin: 20, offsetCheckout: 18, shouldBeRejected: true, knownDefect: true },
  { id: 'TC-015', title: 'Same-day zero-night stay', offsetCheckin: 20, offsetCheckout: 20, shouldBeRejected: true, knownDefect: true },
  { id: 'TC-023', title: 'Invalid date string', offsetCheckin: null, offsetCheckout: 20, shouldBeRejected: true, knownDefect: true },
] as const;

export const guestFieldBoundaries = {
  firstname: { min: 3, max: 18 },
  lastname: { min: 3, max: 18 },
  phone: { min: 11, max: 21 },
  subject: { min: 5, max: 100 },
  message: { min: 20, max: 2000 },
} as const;
