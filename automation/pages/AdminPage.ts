import { Page, expect } from '@playwright/test';

const username = process.env.PRODUCT_ADMIN_USERNAME ?? 'admin';
const password = process.env.PRODUCT_ADMIN_PASSWORD ?? 'password';

export class AdminPage {
  constructor(private readonly page: Page) {}

  async login() {
    await this.page.goto('/admin', { waitUntil: 'domcontentloaded' });
    await this.page.locator('#username').fill(username);
    await this.page.locator('#password').fill(password);

    await Promise.all([
      this.page.waitForResponse(r => r.url().includes('/ui-api/auth/login') && r.request().method() === 'POST'),
      this.page.locator('#doLogin').click(),
    ]);

    await this.page.waitForURL(/\/admin\//, { timeout: 20_000 }).catch(() => undefined);
    await expect(this.page.getByText(/logout/i).first()).toBeVisible();
  }

  static async deleteBooking(page: Page, bookingId: number) {
    const admin = new AdminPage(page);
    await admin.login();

    const response = await page.evaluate(async id => {
      const r = await fetch(`/ui-api/booking/${id}`, { method: 'DELETE' });
      return { status: r.status, body: await r.text() };
    }, bookingId);

    expect([200, 404], `cleanup DELETE /ui-api/booking/${bookingId} returned ${response.status}`).toContain(response.status);
  }

  static async deleteMessage(page: Page, messageId: number) {
    const admin = new AdminPage(page);
    await admin.login();

    const response = await page.evaluate(async id => {
      const r = await fetch(`/ui-api/message/${id}`, { method: 'DELETE' });
      return { status: r.status, body: await r.text() };
    }, messageId);

    expect([200, 404], `cleanup DELETE /ui-api/message/${messageId} returned ${response.status}`).toContain(response.status);
  }
}
