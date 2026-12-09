import {expect, test} from '@playwright/test';
import {EMULATORS_READY, uniqueEmail} from './helpers';

test.describe('Mobile Dialog Virtual Keyboard Avoidance', () => {
  test.use({viewport: {width: 390, height: 844}});

  test('viewport meta tag enables interactive-widget=resizes-content for mobile keyboards', async ({page}) => {
    await page.goto('/');
    const content = await page.locator('meta[name="viewport"]').getAttribute('content');
    expect(content).toContain('interactive-widget=resizes-content');
  });

  test('focused inputs inside Change Password dialog remain above simulated mobile keyboard', async ({page}) => {
    test.skip(!EMULATORS_READY, 'Requires running Firebase Emulators (`npm run emulators`)');

    const email = uniqueEmail('e2e-mobile-kbd');
    const password = 'MobilePass123!';

    await page.addInitScript(() => localStorage.setItem('cookie_consent', 'essential'));
    await page.goto('/login');
    const registerTab = page.locator('.auth-mode-option[role="tab"]').nth(1);
    await expect(registerTab).toBeVisible({timeout: 10000});
    await registerTab.click();

    await page.locator('input[formcontrolname="firstName"]').fill('Mobile');
    await page.locator('input[formcontrolname="lastName"]').fill('User');
    await page.locator('input[formcontrolname="email"]').fill(email);
    await page.locator('input[formcontrolname="password"]').fill(password);
    await page.locator('input[formcontrolname="confirmPassword"]').fill(password);
    await page.locator('mat-checkbox[formcontrolname="acceptTerms"] input[type="checkbox"]').check();
    await page.locator('button.register-submit-btn[type="submit"]').click();
    await expect(page).not.toHaveURL(/\/login/, {timeout: 15000});

    await page.goto('/profile');
    const changePwBtn = page.locator('app-profile-details .profile-security-actions button').first();
    await expect(changePwBtn).toBeVisible({timeout: 10000});
    await changePwBtn.click();

    const dialog = page.locator('mat-dialog-container');
    await expect(dialog).toBeVisible({timeout: 5000});

    // Simulate mobile virtual keyboard (320px tall on 844px viewport -> keyboard top at y = 524px)
    const keyboardHeight = 320;
    const visibleHeight = 844 - keyboardHeight;
    await page.evaluate(kbHeight => {
      document.documentElement.style.setProperty('--keyboard-inset', `${kbHeight}px`);
    }, keyboardHeight);

    const passwordInput = dialog.locator('input[formcontrolname="password"]');
    const confirmInput = dialog.locator('input[formcontrolname="confirmPassword"]');

    for (const input of [passwordInput, confirmInput]) {
      await input.focus();
      await page.waitForTimeout(200);
      const box = await input.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.y).toBeGreaterThanOrEqual(0);
      expect(box!.y + box!.height).toBeLessThanOrEqual(visibleHeight);
    }
  });
});
