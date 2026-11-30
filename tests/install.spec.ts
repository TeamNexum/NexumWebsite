import { expect, test } from '@playwright/test';
import { B } from './helpers';

test.describe('install page', () => {
  test('the hero and the footer lead to it, in each language', async ({ page }) => {
    await page.goto(`${B}/`);
    await page.locator('.hero a[data-install]').click();
    await expect(page).toHaveURL(`${B}/install`);
    await expect(page.locator('h1')).toHaveText('Install Nexum');

    await page.goto(`${B}/fr/`);
    await expect(page.locator('.foot a[href$="/fr/installer"]')).toHaveCount(1);
    await page.locator('.hero a[data-install]').click();
    await expect(page).toHaveURL(`${B}/fr/installer`);
    await expect(page.locator('h1')).toHaveText('Installer Nexum');
  });

  test('without a public download link, Windows leads to the beta form', async ({ page }) => {
    // Les tests construisent le site sans PUBLIC_DOWNLOAD_URL : la bêta est fermée.
    await page.goto(`${B}/install`);
    await expect(page.locator('[data-platform=windows] a[data-download]')).toHaveAttribute('href', `${B}/#beta`);
    await expect(page.locator('[data-platform=macos] [aria-disabled=true]')).toHaveCount(1);
    await expect(page.locator('[data-platform=linux] [aria-disabled=true]')).toHaveCount(1);
  });
});
