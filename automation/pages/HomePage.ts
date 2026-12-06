import { Page, expect } from '@playwright/test';

export class HomePage {
  constructor(private readonly page: Page) {}

  async goto() {
    await this.page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(this.page.getByRole('heading', { name: /welcome to shady meadows/i })).toBeVisible();
  }

  roomCards() {
    return this.page.locator('#rooms .card, [data-testid="room-card"]');
  }

  async openContactForm() {
    await this.page.getByRole('heading', { name: /send us a message/i }).scrollIntoViewIfNeeded();
  }
}
