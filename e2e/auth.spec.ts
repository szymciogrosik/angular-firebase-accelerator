import { expect, Page, test } from '@playwright/test';

const emulatorsReady = process.env['E2E_EMULATORS_READY'] === 'true';

async function loginWithEmail(page: Page, email: string, password: string): Promise<void> {
  await page.goto('/login');
  await page.locator('input[type="email"], input[formcontrolname="email"]').first().fill(email);
  await page.locator('input[type="password"], input[formcontrolname="password"]').first().fill(password);
  await page.locator('button[type="submit"]').first().click();
}

test.describe('Authenticated E2E Flows (Firebase Emulators)', () => {
  test.skip(!emulatorsReady, 'Requires running Firebase Emulators (`npm run emulators`) with `useEmulators: true`');

  test('admin can sign in and access /admin-panel', async ({ page }) => {
    await loginWithEmail(page, 'admin@local.test', 'Admin123!');
    await expect(page).toHaveURL(/\/admin-panel/, { timeout: 15000 });
    await expect(page.locator('app-admin')).toBeVisible({ timeout: 15000 });
  });

  test('regular user can sign in, access /profile, and gets 403 on /admin-panel', async ({ page }) => {
    await loginWithEmail(page, 'user@local.test', 'User123!');
    await expect(page).not.toHaveURL(/\/login/, { timeout: 10000 });

    await page.goto('/profile');
    await expect(page).toHaveURL(/\/profile/, { timeout: 10000 });
    await expect(page.locator('app-profile')).toBeVisible();

    await page.goto('/admin-panel');
    await expect(page).toHaveURL(/\/access-denied/, { timeout: 10000 });
    await expect(page.locator('app-access-denied')).toBeVisible();
  });
});
