import {expect, test} from '@playwright/test';

test.describe('PWA Configuration & Readiness', () => {
  test('serves valid manifest.webmanifest and links it in index.html', async ({page, request}) => {
    await page.goto('/');

    const manifestHref = await page.locator('link[rel="manifest"]').getAttribute('href');
    expect(manifestHref).toBeTruthy();

    const response = await request.get(`/${manifestHref!.replace(/^\//, '')}`);
    expect(response.status()).toBe(200);

    const manifest = await response.json();
    expect(manifest.name).toBeTruthy();
    expect(manifest.display).toBe('standalone');
    expect(Array.isArray(manifest.icons)).toBe(true);
    expect(manifest.icons.length).toBeGreaterThan(0);
  });

  test('exposes service worker support without registration errors on load', async ({page}) => {
    const errors: string[] = [];
    page.on('pageerror', err => errors.push(err.message));

    await page.goto('/');
    await expect(page.locator('app-navbar')).toBeVisible();

    const hasServiceWorkerApi = await page.evaluate(() => 'serviceWorker' in navigator);
    expect(hasServiceWorkerApi).toBe(true);
    expect(errors).toEqual([]);
  });
});
