import {expect, Page} from '@playwright/test';

export const EMULATORS_READY = process.env['E2E_EMULATORS_READY'] === 'true';

export const SEEDED_ADMIN = {
  email: 'admin@local.test',
  password: 'Admin123!'
};

export const SEEDED_USER = {
  email: 'user@local.test',
  password: 'User123!'
};

const FIRESTORE_HOST = 'http://127.0.0.1:8080';

export function uniqueEmail(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}@local.test`;
}

export async function loginWithEmail(page: Page, email: string, password: string): Promise<void> {
  await page.goto('/login');
  await page.locator('input[formcontrolname="email"]').first().fill(email);
  await page.locator('input[formcontrolname="password"]').first().fill(password);
  await page.locator('button[type="submit"]').first().click();
}

export async function logout(page: Page): Promise<void> {
  const logoutBtn = page.locator('app-navbar .full-menu button', {
    hasText: /Wyloguj|Log out|Logout/i
  });
  await expect(logoutBtn).toBeVisible({timeout: 10000});
  await logoutBtn.click();
  await expect(page).toHaveURL(/\/(login)?$/, {timeout: 10000});
}

export async function dismissCookieBannerIfVisible(page: Page): Promise<void> {
  const acceptBtn = page.locator('#cookie-consent-accept-btn');
  if (await acceptBtn.isVisible({timeout: 1500}).catch(() => false)) {
    await acceptBtn.click();
    await expect(acceptBtn).toBeHidden();
  }
}

export async function restoreDefaultPublicSettings(projectId = 'angular-firebase-accelerator'): Promise<void> {
  const url = `${FIRESTORE_HOST}/v1/projects/${projectId}/databases/(default)/documents/public_settings/general`;
  await fetch(url, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer owner'
    },
    body: JSON.stringify({
      fields: {
        allowForRegistering: {booleanValue: true},
        allowForProfilePictureChange: {booleanValue: true},
        allowDarkMode: {booleanValue: true},
        allowPwa: {booleanValue: false},
        requireEmailVerification: {booleanValue: false},
        maintenanceMode: {booleanValue: false},
        announcementsEnabled: {booleanValue: false}
      }
    })
  });
}
