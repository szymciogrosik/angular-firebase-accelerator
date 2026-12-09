import {expect, Page, test} from '@playwright/test';
import {EMULATORS_READY, loginWithEmail, uniqueEmail} from './helpers';

async function registerFreshUser(page: Page, email: string, password: string): Promise<void> {
  await page.goto('/login');
  const registerTab = page.locator('.auth-mode-option[role="tab"]').nth(1);
  await expect(registerTab).toBeVisible({timeout: 10000});
  await registerTab.click();

  await page.locator('input[formcontrolname="firstName"]').fill('Fresh');
  await page.locator('input[formcontrolname="lastName"]').fill('Tester');
  await page.locator('input[formcontrolname="email"]').fill(email);
  await page.locator('input[formcontrolname="password"]').fill(password);
  await page.locator('input[formcontrolname="confirmPassword"]').fill(password);
  await page.locator('mat-checkbox[formcontrolname="acceptTerms"] input[type="checkbox"]').check();
  await page.locator('button.register-submit-btn[type="submit"]').click();

  await expect(page).not.toHaveURL(/\/login/, {timeout: 15000});
}

test.describe('Profile Flows', () => {
  test.skip(!EMULATORS_READY, 'Requires running Firebase Emulators (`npm run emulators`)');

  test('user can update first and last name and changes persist after reload', async ({page}) => {
    const email = uniqueEmail('e2e-profile-update');
    const password = 'ProfilePass123!';
    await registerFreshUser(page, email, password);

    await page.goto('/profile');
    await expect(page.locator('app-profile-details')).toBeVisible({timeout: 10000});

    const firstNameInput = page.locator('app-user-form input[formcontrolname="firstName"]');
    const lastNameInput = page.locator('app-user-form input[formcontrolname="lastName"]');
    await expect(firstNameInput).toHaveValue('Fresh', {timeout: 10000});

    // Dismiss any lingering registration snackbar so we only match the profile-update snackbar
    const existingSnackbarBtn = page.locator('mat-snack-bar-container button, simple-snack-bar button').first();
    if (await existingSnackbarBtn.isVisible().catch(() => false)) {
      await existingSnackbarBtn.click();
      await expect(page.locator('mat-snack-bar-container')).toHaveCount(0, {timeout: 5000});
    }

    await firstNameInput.fill('UpdatedFirst');
    await lastNameInput.fill('UpdatedLast');

    const saveBtn = page.locator('app-profile-details .app-full-width-actions button[color="primary"]');
    await expect(saveBtn).toBeEnabled();
    await saveBtn.click();

    const snackbar = page.locator('mat-snack-bar-container, simple-snack-bar, .mat-mdc-snack-bar-label').first();
    await expect(snackbar).toContainText(/Profil zaaktualizowany|Profile updated/i, {timeout: 10000});
    await expect(page.locator('app-profile-details app-skeleton')).toHaveCount(0, {timeout: 10000});

    await page.reload();
    await expect(firstNameInput).toHaveValue('UpdatedFirst', {timeout: 10000});
    await expect(lastNameInput).toHaveValue('UpdatedLast', {timeout: 10000});
  });

  test('user can change password from Profile page', async ({page}) => {
    const email = uniqueEmail('e2e-profile-pw');
    const oldPassword = 'OldPassword123!';
    const newPassword = 'NewPassword456!';
    await registerFreshUser(page, email, oldPassword);

    await page.goto('/profile');
    const changePwBtn = page.locator('app-profile-details .profile-security-actions button').first();
    await expect(changePwBtn).toBeVisible({timeout: 10000});
    await changePwBtn.click();

    const dialog = page.locator('mat-dialog-container');
    await expect(dialog).toBeVisible({timeout: 5000});

    await dialog.locator('input[formcontrolname="password"]').fill(newPassword);
    await dialog.locator('input[formcontrolname="confirmPassword"]').fill(newPassword);
    await dialog.locator('button[type="submit"]').click();

    await expect(dialog).toBeHidden({timeout: 10000});
    const snackbar = page.locator('mat-snack-bar-container, simple-snack-bar, .mat-mdc-snack-bar-label').first();
    await expect(snackbar).toBeVisible({timeout: 10000});
  });

  test('user can open email change dialog and submit a new email', async ({page}) => {
    const email = uniqueEmail('e2e-profile-email');
    const password = 'EmailPass123!';
    await registerFreshUser(page, email, password);

    await page.goto('/profile');
    const changeEmailBtn = page.locator('app-profile-details .profile-security-actions button').nth(1);
    await expect(changeEmailBtn).toBeVisible({timeout: 10000});
    await changeEmailBtn.click();

    const dialog = page.locator('mat-dialog-container');
    await expect(dialog).toBeVisible({timeout: 5000});

    await dialog.locator('input[type="email"]').fill(uniqueEmail('e2e-new-email'));
    await dialog.locator('button[type="submit"]').click();

    const snackbar = page.locator('mat-snack-bar-container, simple-snack-bar, .mat-mdc-snack-bar-label').first();
    await expect(snackbar).toBeVisible({timeout: 10000});
  });

  test('user can delete own account, is logged out, and cannot log back in', async ({page}) => {
    const email = uniqueEmail('e2e-delete-me');
    const password = 'DeleteMe123!';
    await registerFreshUser(page, email, password);

    await page.goto('/profile');
    const deleteBtn = page.locator('.profile-danger-zone button[color="warn"]');
    await expect(deleteBtn).toBeVisible({timeout: 10000});
    await deleteBtn.click();

    // Confirm deletion dialog
    const confirmDialog = page.locator('mat-dialog-container');
    await expect(confirmDialog).toBeVisible({timeout: 5000});
    await confirmDialog.locator('button[color="warn"], button[color="primary"]').last().click();

    // If re-authentication dialog opens, submit password
    const reauthInput = page.locator('mat-dialog-container input[formcontrolname="password"]');
    if (await reauthInput.isVisible({timeout: 2500}).catch(() => false)) {
      await reauthInput.fill(password);
      await page.locator('mat-dialog-container button[type="submit"]').click();
    }

    // Should be redirected/logged out
    await expect(page).toHaveURL(/\/(login)?$/, {timeout: 15000});

    // Attempting to log back in with deleted credentials should fail
    await loginWithEmail(page, email, password);
    const snackbar = page.locator('mat-snack-bar-container, simple-snack-bar, .mat-mdc-snack-bar-label').first();
    await expect(snackbar).toBeVisible({timeout: 10000});
    await expect(page).toHaveURL(/\/login/);
  });
});
