import { expect, test, type Page } from '@playwright/test';

/** Click a grid point on the board (grid units, 30 px each in board coordinates). */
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

test('clicking a switch on the board flips it each time', async ({ page }) => {
  await page.goto('/board');
  await page.getByLabel('Preset').selectOption('RC charging');
  const inspector = page.getByLabel('Inspector');

  // The switch runs from (4, 6) to (9, 6).
  await clickGrid(page, 6.5, 6);
  await expect(inspector.getByRole('button', { name: /Switch is open/ })).toBeVisible();
  await clickGrid(page, 6.5, 6);
  await expect(inspector.getByRole('button', { name: /Switch is closed/ })).toBeVisible();
});

test('current dots move in the direction of the current', async ({ page }) => {
  await page.goto('/board');
  await page.getByLabel('Preset').selectOption('Voltage divider');

  // R1 runs from (10, 6) down to (10, 10). Current flows down it (a -> b), so dot y grows.
  const dots = page.locator('[data-testid="current-dots"] g').filter({ has: page.locator('circle') });
  await expect(dots.first()).toBeVisible();
  const firstDotY = async () => {
    const r1 = page.locator('[data-testid="current-dots"] circle[cx="300"]').first();
    return Number(await r1.getAttribute('cy'));
  };
  // Dots move 90 px/s and repeat every 18 px. Read twice a few frames apart: the shift (mod 18)
  // is small and positive when the dots move down (a -> b); moving up would make it close to 18.
  // Polling retries if a slow machine skips frames or waits too long between the two reads.
  await expect
    .poll(
      async () => {
        const y0 = await firstDotY();
        await page.waitForTimeout(40);
        const y1 = await firstDotY();
        const shift = (((y1 - y0) % 18) + 18) % 18;
        return shift > 0 && shift < 9;
      },
      { timeout: 5_000 },
    )
    .toBe(true);
});

test('higher speed advances the clock faster', async ({ page }) => {
  await page.goto('/board');
  await page.getByLabel('Preset').selectOption('RC charging');
  const clock = page.getByTestId('sim-clock');
  const readMs = async () => {
    const text = (await clock.textContent()) ?? '';
    const m = text.match(/t = ([\d.]+) (ms|s)/);
    if (!m) return 0;
    return Number(m[1]) * (m[2] === 's' ? 1000 : 1);
  };

  await page.getByLabel('Speed').selectOption('1');
  await page.getByRole('button', { name: 'Play' }).click();
  await page.waitForTimeout(500);
  await page.getByRole('button', { name: 'Pause' }).click();
  const slow = await readMs();

  await page.getByRole('button', { name: 'Reset' }).click();
  await page.getByLabel('Speed').selectOption('4');
  await page.getByRole('button', { name: 'Play' }).click();
  await page.waitForTimeout(500);
  await page.getByRole('button', { name: 'Pause' }).click();
  const fast = await readMs();

  // 1x is 60 steps of 1 ms per second, so about 30 ms in 0.5 s; 4x about 120 ms.
  expect(slow).toBeGreaterThan(10);
  expect(fast).toBeGreaterThan(slow * 2.5);
});
