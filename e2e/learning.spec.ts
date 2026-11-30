import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';

async function clickGrid(page: Page, x: number, y: number) {
  const svg = page.locator('svg[aria-label="Circuit board"]');
  const p = await svg.evaluate(
    (el, [gx, gy]) => {
      const q = new DOMPoint(gx * 30, gy * 30).matrixTransform((el as SVGSVGElement).getScreenCTM()!);
      return { x: q.x, y: q.y };
    },
    [x, y],
  );
  await page.mouse.click(p.x, p.y);
}

test('predict mode hides readings until a prediction, then grades it', async ({ page }) => {
  await page.goto('/board');
  await page.getByLabel('Preset').selectOption('Voltage divider');
  await page.getByLabel('Predict mode').check();

  // R2 runs from (10, 10) to (10, 14). Its board reading is hidden as "?".
  await clickGrid(page, 10, 12);
  const inspector = page.getByLabel('Inspector');
  await expect(inspector.getByTestId('readings-hidden')).toBeVisible();
  await expect(page.locator('[data-testid="current-dots"]')).toHaveCount(0);

  // Hand calc: 9 V x 2k / 3k = 6 V.
  await inspector.getByLabel(/Your prediction for the voltage/).fill('6');
  await inspector.getByRole('button', { name: 'Check' }).click();
  await expect(inspector.getByTestId('grade-V')).toContainText('Correct');
  await expect(inspector.getByTestId('grade-V')).toContainText('The voltage is 6 V');
  await expect(inspector.getByTestId('inspector-voltage')).toHaveText('6 V');
  // Only the predicted quantity is revealed; the current and power stay hidden.
  await expect(inspector.getByTestId('inspector-current')).toHaveText('?');
  await expect(inspector.getByTestId('inspector-power')).toHaveText('?');
  await expect(page.getByTestId('predict-score')).toHaveText('1 of 1 correct');

  // A wrong current is graded "Not quite". Hand calc: 9 V / 3k = 3 mA.
  await inspector.getByRole('button', { name: 'Current' }).click();
  await inspector.getByLabel(/Your prediction for the current/).fill('9m');
  await inspector.getByRole('button', { name: 'Check' }).click();
  await expect(inspector.getByTestId('grade-I')).toContainText('Not quite');
  await expect(page.getByTestId('predict-score')).toHaveText('1 of 2 correct');

  await page.getByRole('button', { name: 'Reveal all' }).click();
  await expect(page.locator('[data-testid="current-dots"]')).toHaveCount(1);
});

test('a shorted battery gets an error banner that names it and shows it', async ({ page }) => {
  await page.goto('/board');
  await page.getByLabel('Preset').selectOption('Blank board');
  await page.getByRole('button', { name: 'Battery', exact: true }).click();
  await clickGrid(page, 4, 4);
  await clickGrid(page, 4, 10);
  await page.getByRole('button', { name: 'Wire', exact: true }).click();
  await clickGrid(page, 4, 4);
  await clickGrid(page, 8, 4);
  await clickGrid(page, 8, 4);
  await clickGrid(page, 4, 10);

  const banner = page.getByTestId('banner-error');
  await expect(banner).toContainText('Battery V1 is shorted');
  await page.keyboard.press('Escape');
  await banner.getByRole('button', { name: 'Show' }).click();
  await expect(page.getByLabel('Inspector').getByRole('heading')).toContainText('Battery V1');
});

test('save downloads the circuit and load brings it back', async ({ page }) => {
  await page.goto('/board');
  await page.getByLabel('Preset').selectOption('RC charging');
  const downloading = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save' }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toBe('rc-charging.json');
  const path = await download.path();
  const text = await readFile(path!, 'utf8');
  expect(JSON.parse(text)).toMatchObject({ app: 'physics-c-studio', preset: 'RC charging', intact: true });

  await page.getByLabel('Preset').selectOption('Voltage divider');
  await page.getByTestId('load-file').setInputFiles({ name: 'rc-charging.json', mimeType: 'application/json', buffer: Buffer.from(text) });
  await expect(page.getByText('Loaded rc-charging.json.')).toBeVisible();
  await expect(page.getByLabel('Preset')).toHaveValue('RC charging');
  await expect(page.getByRole('button', { name: 'Time' })).toHaveAttribute('aria-pressed', 'true');

  // A broken file is refused with a reason, and the board is unchanged.
  await page.getByTestId('load-file').setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{oops') });
  await expect(page.getByText('Could not load bad.json: The file is not valid JSON.')).toBeVisible();
  await expect(page.getByLabel('Preset')).toHaveValue('RC charging');
});

test('the board is saved automatically and restored after a reload', async ({ page }) => {
  await page.goto('/board');
  await page.getByLabel('Preset').selectOption('Two loop (Kirchhoff)');
  // Autosave waits half a second after the last change.
  await expect
    .poll(() => page.evaluate(() => window.localStorage.getItem('physics-c-studio.board.v1') ?? ''))
    .toContain('Two loop (Kirchhoff)');
  await page.reload();
  await expect(page.getByLabel('Preset')).toHaveValue('Two loop (Kirchhoff)');
});

test('predict mode at t = 0 accepts 0 V on an uncharged capacitor, and the scope comes back', async ({ page }) => {
  await page.goto('/board?preset=RC%20charging');
  await page.getByLabel('Predict mode').check();
  await expect(page.getByTestId('scope-hidden')).toBeVisible();
  await clickGrid(page, 16, 10); // C1
  const inspector = page.getByLabel('Inspector');
  await inspector.getByLabel(/Your prediction for the voltage/).fill('0');
  await inspector.getByRole('button', { name: 'Check' }).click();
  await expect(inspector.getByTestId('grade-V')).toContainText('Correct');
  await page.getByLabel('Predict mode').uncheck();
  // The chart is rebuilt, not left as an empty box.
  await expect(page.getByTestId('scope-plot').locator('canvas')).toBeVisible();
});
