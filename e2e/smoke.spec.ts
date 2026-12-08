import { expect, test } from '@playwright/test';

test.describe('Smoke Tests', () => {
  test('home page loads without uncaught page errors', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => {
      pageErrors.push(err.message);
    });

    await page.goto('/');
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator('app-navbar')).toBeVisible();
    expect(pageErrors).toEqual([]);
  });

  test('unknown route renders 404 Not Found page', async ({ page }) => {
    await page.goto('/this-route-does-not-exist-404');
    await expect(page.locator('app-not-found')).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      /Strona nie została znaleziona|Page not found/i
    );
  });

  test('unauthenticated visit to /admin-panel redirects to /login', async ({ page }) => {
    await page.goto('/admin-panel');
    await expect(page).toHaveURL(/\/login/, { timeout: 10000 });
  });

  test('unauthenticated visit to /profile redirects to /login', async ({ page }) => {
    await page.goto('/profile');
    await expect(page).toHaveURL(/\/login/, { timeout: 10000 });
  });
});
