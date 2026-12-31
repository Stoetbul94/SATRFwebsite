import { test, expect } from '@playwright/test';

const RULE_BOOK =
  '/documents/issf/issf-rule-book-2026-edition-2025-third-print-10-2026-effective-19-october-2026.pdf';

test.describe('Rules page', () => {
  test('starts with the search from the address', async ({ page }) => {
    await page.goto('/rules?q=jacket');
    await expect(page.getByLabel('Search the rule book')).toHaveValue('jacket');
    await expect(page.locator('ol li').first()).toBeVisible({ timeout: 15000 });
  });

  test('says so when nothing is found', async ({ page }) => {
    await page.goto('/rules?q=xyznonexistent123');
    await expect(page.getByText(/Nothing found/)).toBeVisible({ timeout: 15000 });
  });

  test('opens a result in the viewer at the page of the rule', async ({ page }) => {
    await page.goto('/rules?q=7.7.4');
    const result = page.getByRole('link', { name: 'Rule 7.7.4, page 342' });
    await expect(result).toHaveAttribute('href', /\/rules\/view\?document=.*page=342/);
    await result.click();
    await expect(page.getByText(/Page 342 of \d+/i)).toBeVisible({ timeout: 20000 });
  });

  test('fits a phone and shows results without scrolling', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/rules');
    await page.getByLabel('Search the rule book').fill('jacket');
    await expect(page.locator('ol li').first()).toBeInViewport({ timeout: 15000 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test('opens and downloads the rule book that is in force', async ({ page }) => {
    await page.goto('/rules');
    const card = page.getByTestId('current-rulebook');
    await expect(card.getByRole('link', { name: 'Open the rule book' })).toHaveAttribute('href', RULE_BOOK);
    const download = card.getByRole('link', { name: 'Download it' });
    await expect(download).toHaveAttribute('href', RULE_BOOK);
    await expect(download).toHaveAttribute('download');
  });
});
