import { expect, test } from '@playwright/test';

test('the theme button switches to dark and back, and the choice survives a reload', async ({ page }) => {
  await page.goto('/study');
  const bg = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const light = await bg();
  await page.getByTestId('theme-button').click(); // Auto -> Light
  await expect(page.getByTestId('theme-button')).toHaveText('Theme: Light');
  await page.getByTestId('theme-button').click(); // Light -> Dark
  await expect(page.locator('html')).toHaveClass('dark');
  expect(await bg()).not.toBe(light);
  await page.reload();
  await expect(page.locator('html')).toHaveClass('dark');
  await expect(page.getByTestId('theme-button')).toHaveText('Theme: Dark');
  // Drawings keep their light background.
  await page.goto('/study/sims/projectile');
  const drawing = page.getByTestId('sim-projectile').locator('svg').first();
  expect(await drawing.evaluate((e) => getComputedStyle(e).backgroundColor)).toBe('rgb(255, 255, 255)');
});

test('the system dark setting applies on its own', async ({ browser }) => {
  const page = await browser.newPage({ colorScheme: 'dark' });
  await page.goto('/');
  const r = await page.evaluate(() => Number(getComputedStyle(document.body).backgroundColor.match(/\d+/)![0]));
  expect(r).toBeLessThan(60);
  await page.close();
});

test('board shortcuts: Space plays and pauses, 0 resets, ? shows the list', async ({ page }) => {
  await page.goto('/board?preset=RC%20charging');
  const clock = page.getByTestId('sim-clock');
  await expect(clock).toHaveText('t = 0 s');
  await page.locator('body').press('Space');
  await expect(clock).not.toHaveText('t = 0 s');
  await page.locator('body').press('Space');
  const paused = await clock.textContent();
  await page.waitForTimeout(200);
  await expect(clock).toHaveText(paused!);
  await page.locator('body').press('.');
  await expect(clock).not.toHaveText(paused!);
  await page.locator('body').press('0');
  await expect(clock).toHaveText('t = 0 s');
  await page.locator('body').press('?');
  await expect(page.getByTestId('shortcut-help')).toContainText('Play or pause');
  await page.locator('body').press('?');
  await expect(page.getByTestId('shortcut-help')).toHaveCount(0);
});

test('on a phone, every page fits the screen and the board can be enlarged', async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 375, height: 800 } });
  const units = Array.from({ length: 13 }, (_, k) => `/study/${k + 1}`);
  for (const path of ['/', '/board', '/study', '/study/sims', '/study/template', '/practice', '/practice/review', ...units]) {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(375);
  }
  await page.goto('/board');
  await page.getByRole('button', { name: 'Bigger board (scroll sideways)' }).click();
  const frame = page.getByTestId('board-frame');
  expect(await frame.evaluate((e) => e.scrollWidth > e.clientWidth)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  await page.close();
});

test('a touch that turns into a scroll does not leave a part grabbed', async ({ page }) => {
  await page.goto('/board?preset=Voltage%20divider');
  // R2 runs from grid (10, 10) to (10, 14); find its middle on screen.
  const board = page.locator('svg[aria-label="Circuit board"]');
  const at = await board.evaluate((el) => {
    const q = new DOMPoint(10 * 30, 12 * 30).matrixTransform((el as SVGSVGElement).getScreenCTM()!);
    return { x: q.x, y: q.y };
  });
  const inspector = page.getByLabel('Inspector');
  // Press on R2, then the browser takes the gesture for scrolling and sends pointercancel.
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  await expect(inspector).toContainText('R2');
  await board.dispatchEvent('pointercancel', { pointerId: 1, pointerType: 'mouse' });
  // Moving afterwards must not drag R2 along.
  await page.mouse.move(at.x + 200, at.y - 100, { steps: 5 });
  await page.mouse.up();
  // R2 is still where it was: pressing the same spot selects it again.
  await page.keyboard.press('Escape');
  await expect(page.getByText('Select a part to see its value')).toBeVisible();
  await page.mouse.click(at.x, at.y);
  await expect(inspector).toContainText('R2');
});
