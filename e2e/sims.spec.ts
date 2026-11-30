import { expect, test, type Locator, type Page } from '@playwright/test';

const open = async (page: Page, id: string) => {
  await page.goto(`/study/sims/${id}`);
  const sim = page.getByTestId(`sim-${id}`);
  await expect(sim.locator('svg').first()).toBeVisible();
  return sim;
};
/** Set a range input by its label. */
const slide = (sim: Locator, name: string, value: number) => sim.getByRole('slider', { name, exact: true }).fill(String(value));

test('every interactive opens without errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && !m.text().includes('404') && errors.push(m.text()));
  await page.goto('/study');
  await page.getByRole('link', { name: 'Browse every interactive' }).click();
  const links = page.getByRole('navigation', { name: 'Interactives' }).getByRole('link');
  await expect(links).toHaveCount(14);
  for (const id of ['projectile', 'terminal-velocity', 'energy-curve', 'collisions', 'atwood', 'rolling', 'oscillator', 'field-lines', 'gauss-surface', 'equipotential', 'plate-explorer', 'charged-particle', 'wire-field', 'sliding-rod']) {
    await page.locator(`a[href$="/study/sims/${id}"]`).click();
    await expect(page.getByTestId(`sim-${id}`).locator('svg').first()).toBeVisible();
  }
  expect(errors).toEqual([]);
});

test('Gauss: moving the surface off the charge drops the flux to zero', async ({ page }) => {
  const sim = await open(page, 'gauss-surface');
  // 2 nC / 8.854e-12 = 225.9 N m^2/C. Both readings agree.
  await expect(sim.getByTestId('gauss-flux')).toHaveText('226 N·m²/C');
  await expect(sim.getByTestId('patch-flux')).toHaveText('226 N·m²/C');
  // Around both charges of the dipole: no net charge.
  await sim.getByRole('button', { name: /^Center of the surface/ }).focus();
  for (let k = 0; k < 10; k++) await page.keyboard.press('ArrowRight');
  await slide(sim, 'Sphere radius', 0.4);
  await expect(sim.getByTestId('enclosed')).toHaveText('0 C');
  await expect(sim.getByTestId('patch-flux')).toHaveText('0 N·m²/C');
});

test('dragging a charge moves it and changes the field', async ({ page }) => {
  const sim = await open(page, 'field-lines');
  const before = await sim.getByTestId('probe-e').textContent();
  // 20 lines leave the positive charge; 4 go past the edge, and 4 come back in to the negative one.
  await expect(sim.getByTestId('field-line')).toHaveCount(24);
  const box = (await sim.getByRole('button', { name: /^Charge 1/ }).boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + 60, box.y - 60, { steps: 5 });
  await page.mouse.up();
  await expect(sim.getByTestId('probe-e')).not.toHaveText(before!);
});

test('a finger can drag a charge all the way without scrolling the page', async ({ browser }) => {
  // Chrome ignores touch-action on inline elements such as <g>, and then cancels the drag to scroll.
  const context = await browser.newContext({ hasTouch: true, viewport: { width: 400, height: 500 } });
  const page = await context.newPage();
  const sim = await open(page, 'field-lines');
  const charge = sim.getByRole('button', { name: /^Charge 1/ });
  await charge.scrollIntoViewIfNeeded();
  const scroll = await page.evaluate(() => window.scrollY);
  const box = (await charge.boundingBox())!;
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  const cdp = await context.newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', dy: number) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: y + dy }] });
  await touch('touchStart', 0);
  for (let k = 1; k <= 12; k++) await touch('touchMove', -5 * k);
  await touch('touchEnd', 0);
  const after = (await charge.boundingBox())!;
  expect(Math.abs(after.y + after.height / 2 - (y - 60))).toBeLessThan(3);
  expect(await page.evaluate(() => window.scrollY)).toBe(scroll);
  await context.close();
});

test('equipotentials: the work reading is q times the difference of the two voltages', async ({ page }) => {
  const sim = await open(page, 'equipotential');
  await expect(sim.locator('path[data-level]')).toHaveCount(9);
  const read = async (id: string) => parseFloat((await sim.getByTestId(id).textContent())!);
  expect(Math.abs((await read('move-work')) - ((await read('vb')) - (await read('va'))))).toBeLessThan(0.2); // nJ, V
  // A focused probe shows a ring and moves with the arrow keys.
  const probe = sim.getByRole('button', { name: /^Probe A/ });
  await page.keyboard.press('Tab');
  await probe.focus();
  await expect(probe.locator('circle').nth(1)).toHaveCSS('opacity', '1');
  const before = await read('va');
  await page.keyboard.press('ArrowRight');
  expect(await read('va')).not.toBe(before);
});

test('plates: with the battery disconnected, doubling the gap doubles V and keeps Q', async ({ page }) => {
  const sim = await open(page, 'plate-explorer');
  // C = eps0 (0.02)/1 mm = 177 pF, Q = 2.125 nC at 12 V.
  await expect(sim.getByTestId('plate-c')).toHaveText('177 pF');
  await sim.getByRole('button', { name: 'Disconnected' }).click();
  await slide(sim, 'Gap', 2);
  await expect(sim.getByTestId('plate-v')).toHaveText('24 V');
  await expect(sim.getByTestId('plate-q')).toHaveText(/^2\.1[23] nC$/);
  await sim.getByRole('button', { name: 'Connected', exact: true }).click();
  await expect(sim.getByTestId('plate-v')).toHaveText('12 V');
});

test('charged particle: radius, and the clock runs only while playing', async ({ page }) => {
  const sim = await open(page, 'charged-particle');
  await expect(sim.getByTestId('orbit-r')).toHaveText('104 mm');
  await sim.getByRole('button', { name: 'Play' }).click();
  await expect(sim.getByTestId('particle-clock')).not.toHaveText('0 s');
  await sim.getByRole('button', { name: 'Pause' }).click();
  // A frame already scheduled when Pause was clicked can still land, so read after it.
  await page.waitForTimeout(100);
  const stopped = await sim.getByTestId('particle-clock').textContent();
  await page.waitForTimeout(150);
  await expect(sim.getByTestId('particle-clock')).toHaveText(stopped!);
  await slide(sim, 'Field', 0);
  await expect(sim.getByTestId('orbit-r')).toHaveText('straight line');
});

test('wires and solenoid readings', async ({ page }) => {
  const sim = await open(page, 'wire-field');
  await expect(sim.getByTestId('wire-b')).toHaveText('40 µT'); // 10 A at 5 cm
  await sim.getByRole('button', { name: 'Two wires' }).click();
  await expect(sim.getByTestId('wire-f')).toHaveText('200 µN/m, repel'); // 10 A each, opposite, 10 cm
  await sim.getByRole('button', { name: 'Solenoid' }).click();
  await expect(sim.getByTestId('sol-ideal')).toHaveText('5.03 mT');
});

test('sliding rod reaches its terminal speed', async ({ page }) => {
  const sim = await open(page, 'sliding-rod');
  await expect(sim.getByTestId('rod-vt')).toHaveText('1 m/s');
  await sim.getByRole('button', { name: 'Play' }).click();
  // 5 time constants take 8 real seconds: 1 - e^-5 = 0.993.
  await expect(sim.getByTestId('rod-v')).toHaveText('993 mm/s', { timeout: 12_000 });
  // The run is over: the button offers Play, which starts it over.
  await sim.getByRole('button', { name: 'Play' }).click();
  await expect(sim.getByTestId('rod-v')).not.toHaveText('993 mm/s');
  await sim.getByRole('button', { name: 'Reset' }).click();
  // A slider does not start a run, and Play does.
  await slide(sim, 'Rod mass', 200);
  await page.waitForTimeout(150);
  await expect(sim.getByTestId('rod-clock')).toHaveText('0 s');
  await sim.getByRole('button', { name: 'Play' }).click();
  await expect(sim.getByTestId('rod-clock')).not.toHaveText('0 s');
});

test('a unit page shows its interactive', async ({ page }) => {
  await page.goto('/study/template');
  await expect(page.getByTestId('sim-plate-explorer').locator('svg')).toBeVisible();
});

test('the board shows series capacitors splitting by 1/C in DC', async ({ page }) => {
  await page.goto('/board?preset=Capacitors%20in%20series');
  await expect(page.getByRole('button', { name: 'DC steady state' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-testid^="reading-"]').filter({ hasText: '9 V' })).toHaveCount(1);
  await expect(page.locator('[data-testid^="reading-"]').filter({ hasText: '3 V' })).toHaveCount(1);
});

test('mechanics interactives show their hand-calculated readings', async ({ page }) => {
  // 20 m/s at 45 degrees on level ground: T = 2.886 s, R = 40.82 m, H = 10.20 m.
  let sim = await open(page, 'projectile');
  await expect(sim.getByTestId('proj-range')).toHaveText('40.8 m');
  await expect(sim.getByTestId('proj-time')).toHaveText('2.89 s');
  // Launched level from the ground, it lands at once; nothing on the page may break.
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await slide(sim, 'Launch angle', 0);
  await expect(sim.getByTestId('proj-range')).toHaveText('0 m');
  expect(errors).toEqual([]);

  // m = 0.5 kg, b = 0.25 kg/s: vt = 19.6 m/s, tau = 2 s.
  sim = await open(page, 'terminal-velocity');
  await expect(sim.getByTestId('fall-vt')).toHaveText('19.6 m/s');
  await expect(sim.getByTestId('fall-tau')).toHaveText('2 s');

  // Double well from 1.5 m at rest: E = 2 (1.25)^2 = 3.125 J, turning points at -1.5 m and 1.5 m.
  sim = await open(page, 'energy-curve');
  await expect(sim.getByTestId('curve-e')).toHaveText('3.13 J');
  await expect(sim.getByTestId('curve-turns')).toHaveText('-1.5 m, 1.5 m');

  // 2 kg at 2 m/s hits 1 kg at rest, elastic: 0.667 and 2.67 m/s; p = 4 kg m/s and KE = 4 J both sides.
  sim = await open(page, 'collisions');
  await expect(sim.getByTestId('carts-after')).toHaveText('667 mm/s, 2.67 m/s');
  await expect(sim.getByTestId('carts-k1')).toHaveText('4 J');
  await slide(sim, 'Bounciness e', 0);
  // Stuck together at 4/3 m/s: KE = 1.5 (4/3)^2 = 2.67 J.
  await expect(sim.getByTestId('carts-k1')).toHaveText('2.67 J');

  // m1 = 1, m2 = 2, M = 2 kg: a = 2.45 m/s^2, T1 = 12.25 N, T2 = 14.7 N.
  sim = await open(page, 'atwood');
  await expect(sim.getByTestId('atwood-a')).toHaveText('2.45 m/s²');
  await expect(sim.getByTestId('atwood-t2')).toHaveText('14.7 N');

  // Hoop on 20 degrees: a = 9.8 sin 20 / 2 = 1.676 m/s^2, t = sqrt(4 / 1.676) = 1.545 s.
  sim = await open(page, 'rolling');
  await expect(sim.getByTestId('roll-table')).toContainText('Hoop1.681.54');

  // m = 0.5 kg, k = 50 N/m: T = 0.628 s, E = 25 (0.2)^2 = 1 J. Pendulum 1 m: T0 = 2.01 s.
  sim = await open(page, 'oscillator');
  await expect(sim.getByTestId('osc-period')).toHaveText('628 ms');
  await expect(sim.getByTestId('osc-energy')).toHaveText('1 J');
  await sim.getByRole('button', { name: 'Pendulum', exact: true }).click();
  await expect(sim.getByTestId('osc-period0')).toHaveText('2.01 s');
  await sim.getByRole('button', { name: 'Play' }).click();
  await expect(sim.getByTestId('osc-clock')).not.toHaveText('0 s');
});
