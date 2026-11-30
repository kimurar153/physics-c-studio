import { expect, test } from '@playwright/test';

test('board loads the RC preset, runs it, and the scope draws a trace', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));

  await page.goto('/');
  await page.getByRole('link', { name: 'Board', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Circuit Board' })).toBeVisible();

  await page.getByLabel('Preset').selectOption('RC charging');
  await expect(page.getByRole('button', { name: 'Time' })).toHaveAttribute('aria-pressed', 'true');

  await page.getByRole('button', { name: 'Play' }).click();
  const plot = page.getByTestId('scope-plot');
  await expect(plot).toHaveAttribute('data-traces', '1');
  await expect.poll(async () => Number(await plot.getAttribute('data-samples')), { timeout: 10_000 }).toBeGreaterThan(30);
  await expect(plot.locator('canvas')).toBeVisible();
  await expect(page.getByTestId('sim-clock')).not.toHaveText('t = 0 s');

  await page.getByRole('button', { name: 'Pause' }).click();
  expect(errors).toEqual([]);
});
