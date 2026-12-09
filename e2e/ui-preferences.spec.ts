import {expect, test} from '@playwright/test';

test.describe('UI Preferences (Language, Theme, Cookie Consent)', () => {
  test('switches language between EN and PL and updates UI text', async ({page}) => {
    await page.goto('/');
    await expect(page.locator('app-navbar')).toBeVisible();

    const langTrigger = page.locator('app-navbar .full-menu button:has(mat-icon:text-is("language"))');
    await expect(langTrigger).toBeVisible();

    // Switch to English
    await langTrigger.click();
    const enOption = page.locator('.mat-mdc-menu-panel button', {hasText: /English|Angielski/i}).first();
    await expect(enOption).toBeVisible();
    await enOption.click();

    await expect(page.locator('app-navbar .full-menu button', {hasText: /Log in|Login/i})).toBeVisible({
      timeout: 5000
    });

    // Switch to Polish
    await langTrigger.click();
    const plOption = page.locator('.mat-mdc-menu-panel button', {hasText: /Polski|Polish/i}).first();
    await expect(plOption).toBeVisible();
    await plOption.click();

    await expect(page.locator('app-navbar .full-menu button', {hasText: /Zaloguj/i})).toBeVisible({
      timeout: 5000
    });
  });

  test('toggles theme between Light and Dark and updates body.dark-theme class', async ({page}) => {
    await page.goto('/');
    await expect(page.locator('app-navbar')).toBeVisible();

    const themeBtn = page.locator(
      'app-navbar .full-menu button:has(mat-icon:text-is("dark_mode")), app-navbar .full-menu button:has(mat-icon:text-is("light_mode"))'
    );

    // Theme toggle is only rendered when allowDarkMode is enabled in public_settings
    if (!(await themeBtn.isVisible({timeout: 5000}).catch(() => false))) {
      test.skip(true, 'allowDarkMode is disabled in current environment');
      return;
    }

    const initiallyDark = await page.evaluate(() => document.body.classList.contains('dark-theme'));
    await themeBtn.click();

    await expect
      .poll(() => page.evaluate(() => document.body.classList.contains('dark-theme')))
      .toBe(!initiallyDark);

    // Toggle back to restore
    await themeBtn.click();
    await expect
      .poll(() => page.evaluate(() => document.body.classList.contains('dark-theme')))
      .toBe(initiallyDark);
  });

  test('cookie consent banner can be accepted, rejected, and reopened from Footer', async ({page}) => {
    await page.goto('/');

    const banner = page.locator('app-cookie-consent .consent-bar');
    const acceptBtn = page.locator('#cookie-consent-accept-btn');
    const rejectBtn = page.locator('#cookie-consent-reject-btn');

    await expect(banner).toBeVisible({timeout: 5000});

    // Accept cookies
    await acceptBtn.click();
    await expect(banner).toBeHidden();
    const savedAccept = await page.evaluate(() => localStorage.getItem('cookie_consent'));
    expect(savedAccept).toBe('all');

    // Reopen from Footer
    const cookieSettingsBtn = page.locator('app-footer button.legal-link-btn');
    await expect(cookieSettingsBtn).toBeVisible();
    await cookieSettingsBtn.click();
    await expect(banner).toBeVisible({timeout: 5000});

    // Reject (essential only)
    await rejectBtn.click();
    await expect(banner).toBeHidden();
    const savedReject = await page.evaluate(() => localStorage.getItem('cookie_consent'));
    expect(savedReject).toBe('essential');
  });
});
