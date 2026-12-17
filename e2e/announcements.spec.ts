import {expect, test} from '@playwright/test';
import {
  dismissCookieBannerIfVisible,
  EMULATORS_READY,
  loginWithEmail,
  logout,
  restoreDefaultPublicSettings,
  SEEDED_ADMIN,
  SEEDED_USER
} from './helpers';

test.describe('In-app announcements (Apple-style Notification Bell)', () => {
  test.skip(!EMULATORS_READY, 'Requires Firebase Emulators');

  test.afterEach(async () => {
    await restoreDefaultPublicSettings();
  });

  test('desktop & mobile flow: default disabled, enable, send, read, delete, and zero overflow on 360px', async ({
    page
  }) => {
    await page.setViewportSize({width: 1280, height: 800});
    await loginWithEmail(page, SEEDED_ADMIN.email, SEEDED_ADMIN.password);
    await expect(page).toHaveURL(/\/admin-panel/, {timeout: 15000});
    await dismissCookieBannerIfVisible(page);

    // 1. Default disabled: bell should not be visible
    await expect(page.locator('.full-menu [data-testid="notification-bell-btn"]')).toHaveCount(0);

    // 2. Enable in Public Settings
    await page.goto('/admin-panel/settings/global/public');
    const toggle = page.locator('mat-slide-toggle[formcontrolname="announcementsEnabled"] button[role="switch"]');
    await expect(toggle).toBeVisible({timeout: 10000});
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-checked', 'true', {timeout: 10000});

    // Bell should now be visible on desktop
    const desktopBell = page.locator('.full-menu [data-testid="notification-bell-btn"]');
    await expect(desktopBell).toBeVisible({timeout: 10000});

    // 3. Admin sends an announcement
    await page.goto('/admin-panel/announcements');
    const uniqueTitle = `E2E Notice ${Date.now()}`;
    await page.locator('[data-testid="announcement-title-input"]').fill(uniqueTitle);
    await page.locator('[data-testid="announcement-body-input"]').fill('Important system update for all users.');
    await page.locator('[data-testid="announcement-submit-btn"]').click();
    await expect(page.locator('[data-testid="announcement-history-list"]')).toContainText(uniqueTitle, {
      timeout: 10000
    });

    // 4. Regular user sees badge, opens popover, marks as read, badge disappears
    await logout(page);
    await loginWithEmail(page, SEEDED_USER.email, SEEDED_USER.password);
    await expect(page).not.toHaveURL(/\/login/, {timeout: 15000});
    await dismissCookieBannerIfVisible(page);

    await expect(desktopBell).toBeVisible({timeout: 10000});
    const desktopBadge = page.locator('.full-menu [data-testid="notification-bell-badge"]');
    await expect(desktopBadge).toBeVisible({timeout: 10000});

    await desktopBell.click();
    const panel = page.locator('.full-menu [data-testid="notification-panel"]');
    await expect(panel).toBeVisible();
    await expect(panel).toContainText(uniqueTitle);

    await panel.locator('button.mark-read-icon-btn').first().click();
    await expect(desktopBadge).toHaveCount(0, {timeout: 10000});

    // 5. Mobile 360px check (Light & Dark) - bell hidden when 0 unread, accessible via burger menu
    await page.setViewportSize({width: 360, height: 740});
    await expect(page.locator('.short-menu [data-testid="notification-bell-btn"]')).toHaveCount(0);
    await page.locator('.short-menu button[aria-expanded]').click();
    await page.locator('[data-testid="mobile-menu-messages-btn"]').click();
    const mobileSheet = page.locator('.short-menu [data-testid="notification-panel"]');
    await expect(mobileSheet).toBeVisible();

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(hasHorizontalOverflow).toBe(false);

    // Verify Dark Mode on mobile 360px
    await page.evaluate(() => document.body.classList.add('dark-theme'));
    await expect(mobileSheet).toBeVisible();
    const hasDarkOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(hasDarkOverflow).toBe(false);
    await page.evaluate(() => document.body.classList.remove('dark-theme'));

    // Close sheet and switch back to desktop to clean up announcement as admin
    await page.keyboard.press('Escape');
    await expect(mobileSheet).toHaveCount(0);
    await page.setViewportSize({width: 1280, height: 800});

    await logout(page);
    await loginWithEmail(page, SEEDED_ADMIN.email, SEEDED_ADMIN.password);
    await expect(page).toHaveURL(/\/admin-panel/, {timeout: 15000});
    await page.goto('/admin-panel/announcements');

    const historyItem = page.locator('[data-testid="announcement-history-list"] li', {hasText: uniqueTitle});
    await expect(historyItem).toBeVisible({timeout: 10000});
    await historyItem.locator('button.delete-btn').click();

    // Confirm deletion dialog
    const confirmBtn = page.locator('mat-dialog-container button[color="primary"]');
    await expect(confirmBtn).toBeVisible({timeout: 5000});
    await confirmBtn.click();

    await expect(historyItem).toHaveCount(0, {timeout: 10000});
  });
});
