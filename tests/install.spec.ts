import AxeBuilder from '@axe-core/playwright';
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

test.describe('look', () => {
  test('Galaxie by default; Aurora is remembered across pages', async ({ page }) => {
    await page.goto(`${B}/`);
    const html = page.locator('html');
    await expect(html).toHaveAttribute('data-design', 'galaxie');

    // Sur mobile, le choix est dans le menu.
    const menu = page.locator('.top details.menu');
    if (await menu.isVisible()) await menu.locator('summary').click();
    await page.locator('[data-design-pick=aurora]:visible').click();
    await expect(html).toHaveAttribute('data-design', 'aurora');
    await expect(page.locator('#sky-aurora')).toBeVisible();
    await expect(page.locator('#sky-main')).toBeHidden();

    await page.goto(`${B}/fr/installer`);
    await expect(html).toHaveAttribute('data-design', 'aurora');
    await expect(page.locator('[data-design-pick=aurora]').first()).toHaveAttribute('aria-pressed', 'true');
  });

  for (const path of [`${B}/`, `${B}/fr/installer`]) {
    test(`${path} in Aurora: no accessibility violations`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.addInitScript(() => localStorage.setItem('nexum-design', 'aurora'));
      await page.goto(path);
      await expect(page.locator('html')).toHaveAttribute('data-design', 'aurora');
      const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
      expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([]);
    });
  }
});
