import { Page, expect } from '@playwright/test';

export class ContactPage {
  constructor(private readonly page: Page) {}

  async open() {
    await this.page.goto('/', { waitUntil: 'domcontentloaded' });
    await this.page.getByRole('heading', { name: /send us a message/i }).scrollIntoViewIfNeeded();
  }

  async submit(data: { name: string; email: string; phone: string; subject: string; description: string }) {
    await this.page.locator('#name').fill(data.name);
    await this.page.locator('#email').fill(data.email);
    await this.page.locator('#phone').fill(data.phone);
    await this.page.locator('#subject').fill(data.subject);
    await this.page.locator('#description').fill(data.description);
    await this.page.getByRole('button', { name: 'Submit' }).click();
  }

  async expectSuccess(name: string) {
    await expect(this.page.getByText(`Thanks for getting in touch ${name}!`)).toBeVisible();
  }
}
