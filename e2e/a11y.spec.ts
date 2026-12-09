import {expect, Page, test} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {dismissCookieBannerIfVisible, EMULATORS_READY, loginWithEmail, SEEDED_ADMIN, SEEDED_USER} from './helpers';

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

async function setTheme(page: Page, dark: boolean): Promise<void> {
  await page.addInitScript((isDark: boolean) => {
    localStorage.setItem('app-theme', isDark ? 'true' : 'false');
    localStorage.setItem('cookie_consent', 'essential');
  }, dark);
}

async function expectNoA11yViolations(page: Page, contextLabel: string): Promise<void> {
  await dismissCookieBannerIfVisible(page);
  await page.waitForLoadState('networkidle').catch(() => undefined);

  const results = await new AxeBuilder({page}).withTags(WCAG_TAGS).analyze();

  const summary = results.violations.map(v => ({
    id: v.id,
    impact: v.impact,
    help: v.help,
    nodes: v.nodes.slice(0, 5).map(n => ({
      target: n.target,
      failureSummary: n.failureSummary
    }))
  }));

  expect(summary, `Accessibility violations found on ${contextLabel}`).toEqual([]);
}

const PUBLIC_ROUTES = [
  {name: 'Home', path: '/'},
  {name: 'Login', path: '/login'},
  {name: 'Status', path: '/status'},
  {name: 'Privacy Policy', path: '/privacy-policy'},
  {name: 'Terms of Service', path: '/terms'},
  {name: 'Cookie Policy', path: '/cookies'},
  {name: 'Access Denied', path: '/access-denied'},
  {name: 'Not Found (404)', path: '/route-that-does-not-exist-a11y'}
];

for (const theme of [
  {label: 'Light mode', dark: false},
  {label: 'Dark mode', dark: true}
]) {
  test.describe(`Accessibility (WCAG AA) - Public routes (${theme.label})`, () => {
    test.beforeEach(async ({page}) => {
      await setTheme(page, theme.dark);
    });

    for (const route of PUBLIC_ROUTES) {
      test(`${route.name} (${route.path}) has no WCAG AA violations`, async ({page}) => {
        await page.goto(route.path);
        await expect(page.locator('app-navbar')).toBeVisible({timeout: 15000});
        await expectNoA11yViolations(page, `${route.name} [${theme.label}]`);
      });
    }
  });
}

test.describe('Accessibility (WCAG AA) - Authenticated & Admin routes', () => {
  test.skip(!EMULATORS_READY, 'Requires Firebase Auth & Firestore emulators');

  for (const theme of [
    {label: 'Light mode', dark: false},
    {label: 'Dark mode', dark: true}
  ]) {
    test(`Profile views have no WCAG AA violations (${theme.label})`, async ({page}) => {
      await setTheme(page, theme.dark);
      await loginWithEmail(page, SEEDED_USER.email, SEEDED_USER.password);
      await expect(page).not.toHaveURL(/\/login/, {timeout: 15000});

      await page.goto('/profile/details');
      await expect(page.locator('app-profile-details')).toBeVisible({timeout: 15000});
      await expectNoA11yViolations(page, `Profile Details [${theme.label}]`);

      await page.goto('/profile/roles');
      await expect(page.locator('app-profile-roles')).toBeVisible({timeout: 15000});
      await expectNoA11yViolations(page, `Profile Roles [${theme.label}]`);
    });

    test(`Admin views have no WCAG AA violations (${theme.label})`, async ({page}) => {
      await setTheme(page, theme.dark);
      await loginWithEmail(page, SEEDED_ADMIN.email, SEEDED_ADMIN.password);
      await expect(page).not.toHaveURL(/\/login/, {timeout: 15000});

      await page.goto('/admin/settings/global/users');
      await expect(page.locator('app-users')).toBeVisible({timeout: 15000});
      await expectNoA11yViolations(page, `Admin Users [${theme.label}]`);

      await page.goto('/admin/settings/global/public');
      await expect(page.locator('app-public-settings')).toBeVisible({timeout: 15000});
      await expectNoA11yViolations(page, `Admin Public Settings [${theme.label}]`);
    });
  }
});
