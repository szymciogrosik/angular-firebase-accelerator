import {expect, test} from '@playwright/test';
import {
  EMULATORS_READY,
  SEEDED_ADMIN,
  SEEDED_USER,
  loginWithEmail,
  logout,
  uniqueEmail
} from './helpers';

test.describe('Authentication Flows', () => {
  test.skip(!EMULATORS_READY, 'Requires running Firebase Emulators (`npm run emulators`)');

  test('regular user can log in with valid email/password and log out', async ({page}) => {
    await loginWithEmail(page, SEEDED_USER.email, SEEDED_USER.password);
    await expect(page).not.toHaveURL(/\/login/, {timeout: 15000});

    await logout(page);
    await expect(
      page.locator('app-navbar .full-menu button', {hasText: /Zaloguj|Log in|Login/i})
    ).toBeVisible({timeout: 10000});
  });

  test('admin can log in with valid email/password and land on /admin-panel', async ({page}) => {
    await loginWithEmail(page, SEEDED_ADMIN.email, SEEDED_ADMIN.password);
    await expect(page).toHaveURL(/\/admin-panel/, {timeout: 15000});
    await expect(page.locator('app-admin')).toBeVisible();
  });

  test('invalid credentials show a friendly translated error snackbar, not raw FirebaseError', async ({page}) => {
    await loginWithEmail(page, SEEDED_USER.email, 'DefinitelyWrongPassword123!');

    const snackbar = page.locator('mat-snack-bar-container, simple-snack-bar, .mat-mdc-snack-bar-label').first();
    await expect(snackbar).toBeVisible({timeout: 10000});

    const snackbarText = (await snackbar.textContent()) ?? '';
    expect(snackbarText.trim().length).toBeGreaterThan(0);
    expect(snackbarText).not.toMatch(/FirebaseError|auth\/invalid-credential|auth\/wrong-password/i);
  });

  test('registration validates acceptTerms, confirmPassword mismatch, password strength, registers and logs out', async ({
    page
  }) => {
    await page.goto('/login');

    // Switch to Register tab
    const registerTab = page.locator('.auth-mode-option[role="tab"]').nth(1);
    await expect(registerTab).toBeVisible({timeout: 10000});
    await registerTab.click();

    const email = uniqueEmail('e2e-reg');
    await page.locator('input[formcontrolname="firstName"]').fill('Test');
    await page.locator('input[formcontrolname="lastName"]').fill('User');
    await page.locator('input[formcontrolname="email"]').fill(email);

    // Weak password -> strength indicator shows weak
    const passwordInput = page.locator('input[formcontrolname="password"]');
    await passwordInput.fill('abc');
    const strengthIndicator = page.locator('.password-strength');
    await expect(strengthIndicator).toBeVisible();
    await expect(strengthIndicator).toHaveAttribute('data-strength', 'weak');

    // Strong password -> strength indicator shows strong
    await passwordInput.fill('StrongPass123!');
    await expect(strengthIndicator).toHaveAttribute('data-strength', 'strong');

    // Mismatched confirm password
    const confirmInput = page.locator('input[formcontrolname="confirmPassword"]');
    await confirmInput.fill('DifferentPass123!');
    await confirmInput.blur();
    await expect(page.locator('mat-error')).toBeVisible();

    // Fix confirm password, leave acceptTerms unchecked, attempt submit
    await confirmInput.fill('StrongPass123!');
    await page.locator('button.register-submit-btn[type="submit"]').click();
    await expect(page.locator('.terms-error')).toBeVisible();

    // Check acceptTerms and submit
    await page.locator('mat-checkbox[formcontrolname="acceptTerms"] input[type="checkbox"]').check();
    await page.locator('button.register-submit-btn[type="submit"]').click();

    await expect(page).not.toHaveURL(/\/login/, {timeout: 15000});

    await logout(page);
  });

  test('password reset flow requests a reset email and shows confirmation snackbar', async ({page}) => {
    await page.goto('/login');
    await page.locator('input[formcontrolname="email"]').first().fill(SEEDED_USER.email);

    const forgotBtn = page.locator('button', {
      hasText: /Nie pamiętasz hasła|Forgot password/i
    });
    await expect(forgotBtn).toBeVisible({timeout: 10000});
    await forgotBtn.click();

    // Confirm dialog if one appears, or wait for snackbar directly
    const confirmBtn = page.locator('mat-dialog-container button[color="primary"], mat-dialog-container button').last();
    if (await confirmBtn.isVisible({timeout: 2000}).catch(() => false)) {
      await confirmBtn.click();
    }

    const snackbar = page.locator('mat-snack-bar-container, simple-snack-bar, .mat-mdc-snack-bar-label').first();
    await expect(snackbar).toBeVisible({timeout: 10000});
  });
});
