import {expect, test} from '@playwright/test';
import {EMULATORS_READY, SEEDED_ADMIN, loginWithEmail, restoreDefaultPublicSettings, uniqueEmail} from './helpers';

test.describe('Admin Panel Flows', () => {
  test.skip(!EMULATORS_READY, 'Requires running Firebase Emulators (`npm run emulators`)');

  test.afterEach(async () => {
    await restoreDefaultPublicSettings();
  });

  test('admin can create, edit, and soft-delete a user', async ({page}) => {
    await loginWithEmail(page, SEEDED_ADMIN.email, SEEDED_ADMIN.password);
    await expect(page).toHaveURL(/\/admin-panel/, {timeout: 15000});

    await page.goto('/admin-panel/settings/global/users');
    await expect(page.locator('app-users')).toBeVisible({timeout: 10000});

    // 1. Create a new user
    const newEmail = uniqueEmail('e2e-admin-created');
    const addUserBtn = page
      .locator('app-smart-table button', {
        hasText: /Dodaj|Add/i
      })
      .first();
    await expect(addUserBtn).toBeVisible({timeout: 10000});
    await addUserBtn.click();

    const dialog = page.locator('mat-dialog-container');
    await expect(dialog).toBeVisible({timeout: 5000});

    await dialog.locator('input[formcontrolname="firstName"]').fill('AdminCreated');
    await dialog.locator('input[formcontrolname="lastName"]').fill('User');
    await dialog.locator('input[formcontrolname="email"]').fill(newEmail);
    await dialog.locator('input[formcontrolname="password"]').fill('CreatedPass123!');
    await dialog.locator('button[color="primary"]').last().click();

    await expect(dialog).toBeHidden({timeout: 15000});

    // Verify user appears in active users table
    const filterInput = page.locator('app-smart-table input').first();
    await filterInput.fill(newEmail);
    const userRow = page.locator('app-smart-table tr', {hasText: newEmail}).first();
    await expect(userRow).toBeVisible({timeout: 10000});

    // 2. Edit user details
    await userRow.locator('button').first().click();
    await expect(dialog).toBeVisible({timeout: 5000});
    await dialog.locator('input[formcontrolname="firstName"]').fill('AdminEdited');
    await dialog.locator('button[color="primary"]').last().click();
    await expect(dialog).toBeHidden({timeout: 15000});

    await expect(page.locator('app-smart-table tr', {hasText: 'AdminEdited'}).first()).toBeVisible({timeout: 10000});

    // 3. Soft-delete the user
    const editedRow = page.locator('app-smart-table tr', {hasText: newEmail}).first();
    await editedRow.locator('button').last().click();

    const confirmDialog = page.locator('mat-dialog-container');
    await expect(confirmDialog).toBeVisible({timeout: 5000});
    await confirmDialog.locator('button[color="warn"], button[color="primary"]').last().click();
    await expect(confirmDialog).toBeHidden({timeout: 10000});

    // Should no longer be in Active users table
    await expect(page.locator('app-smart-table tbody tr[mat-row]', {hasText: newEmail})).toHaveCount(0, {
      timeout: 10000
    });
  });

  test('admin can toggle public settings and restore them cleanly', async ({page}) => {
    await loginWithEmail(page, SEEDED_ADMIN.email, SEEDED_ADMIN.password);
    await expect(page).toHaveURL(/\/admin-panel/, {timeout: 15000});

    await page.goto('/admin-panel/settings/global/public');
    await expect(page.locator('app-public-settings')).toBeVisible({timeout: 10000});

    const profilePicToggle = page.locator(
      'mat-slide-toggle[formcontrolname="allowForProfilePictureChange"] button[role="switch"]'
    );
    await expect(profilePicToggle).toBeVisible({timeout: 10000});

    const initialChecked = (await profilePicToggle.getAttribute('aria-checked')) === 'true';
    try {
      await profilePicToggle.click();
      await expect(profilePicToggle).toHaveAttribute('aria-checked', String(!initialChecked), {timeout: 10000});

      // Toggle back to original state
      await profilePicToggle.click();
      await expect(profilePicToggle).toHaveAttribute('aria-checked', String(initialChecked), {timeout: 10000});
    } finally {
      await restoreDefaultPublicSettings();
    }
  });
});
