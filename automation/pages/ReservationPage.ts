import { Page, Locator, expect } from '@playwright/test';

export interface Guest {
  firstname: string;
  lastname: string;
  email: string;
  phone: string;
}

export class ReservationPage {
  constructor(private readonly page: Page) {}

  get bookingConfirmed(): Locator {
    return this.page.getByText(/booking confirmed/i);
  }

  get priceSummary(): Locator {
    return this.page.getByText('Price Summary');
  }

  get genericErrorPage(): Locator {
    return this.page.getByText(/this page couldn.t load/i);
  }

  get reserveButton(): Locator {
    return this.page.getByRole('button', { name: 'Reserve Now' });
  }

  private bookThisRoomButton(): Locator {
    return this.page
      .getByRole('button', { name: /book this room/i })
      .or(this.page.locator('#doReservation'));
  }

  async goto(roomId: number | string, checkin: string, checkout: string) {
    const query = new URLSearchParams({ checkin, checkout });
    await this.page.goto(`/reservation/${roomId}?${query.toString()}`, { waitUntil: 'domcontentloaded' });
    await expect(this.bookThisRoomButton().first()).toBeVisible();
  }

  async openBookingForm() {
    await this.bookThisRoomButton().first().click();
    await expect(this.page.getByPlaceholder('Firstname')).toBeVisible();
  }

  async fillGuest(guest: Guest) {
    await this.page.getByPlaceholder('Firstname').fill(guest.firstname);
    await this.page.getByPlaceholder('Lastname').fill(guest.lastname);
    await this.page.getByPlaceholder('Email').fill(guest.email);
    await this.page.getByPlaceholder('Phone').fill(guest.phone);
  }

  async submit() {
    await this.reserveButton.click();
  }

  bodyText() {
    return this.page.locator('body').innerText();
  }
}
