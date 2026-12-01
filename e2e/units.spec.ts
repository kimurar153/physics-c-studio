import { expect, test } from '@playwright/test';

/** All 13 units, with the interactives and board presets each page shows. */
const UNITS = [
  { n: 1, sims: ['projectile'], boards: [] },
  { n: 2, sims: ['terminal-velocity'], boards: [] },
  { n: 3, sims: ['energy-curve'], boards: [] },
  { n: 4, sims: ['collisions'], boards: [] },
  { n: 5, sims: ['atwood'], boards: [] },
  { n: 6, sims: ['rolling'], boards: [] },
  { n: 7, sims: ['oscillator'], boards: [] },
  { n: 8, sims: ['field-lines', 'gauss-surface'], boards: [] },
  { n: 9, sims: ['equipotential'], boards: [] },
  { n: 10, sims: ['plate-explorer'], boards: ['Capacitors in series', 'Capacitors in parallel'] },
  { n: 11, sims: [], boards: ['Series and parallel', 'Two loop (Kirchhoff)', 'RC charging', 'RC discharge'] },
  { n: 12, sims: ['charged-particle', 'wire-field'], boards: [] },
  { n: 13, sims: ['sliding-rod'], boards: ['RL circuit', 'LC oscillation'] },
];

for (const u of UNITS) {
  test(`unit ${u.n} renders its notes, interactives, and five questions`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => m.type() === 'error' && !m.text().includes('404') && errors.push(m.text()));
    await page.goto(`/study/${u.n}`);
    await expect(page.locator('.katex').first()).toBeVisible();
    for (const id of u.sims) await expect(page.getByTestId(`sim-${id}`).locator('svg').first()).toBeVisible();
    const hrefs = await page.locator('a[href*="/board?preset="]').evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).href));
    expect(hrefs.map((h) => new URL(h).searchParams.get('preset'))).toEqual(u.boards);
    await expect(page.getByRole('button', { name: /^Check/ })).toHaveCount(5);
    await page.getByTestId('show-all-questions').click();
    await expect(page.getByRole('button', { name: /^Check/ })).toHaveCount(25);
    // Answer every question, so explanations are on the page too.
    const cards = page.locator('article article');
    for (let k = 0; k < 5; k++) {
      const card = cards.nth(k);
      if (await card.getByRole('radio').count()) await card.getByRole('radio').last().check();
      else await card.getByRole('textbox').fill('12345');
      await card.getByRole('button', { name: /^Check question/ }).click();
      await expect(card.getByText('Explanation', { exact: true })).toBeVisible();
    }
    await expect(page.locator('.katex-error')).toHaveCount(0);
    // Nothing is left as raw TeX or Markdown.
    const text = await page.locator('main').evaluate((m) => {
      const c = m.cloneNode(true) as HTMLElement;
      c.querySelectorAll('.katex, code, pre').forEach((e) => e.remove());
      return c.innerText;
    });
    expect(text).not.toMatch(/\\[A-Za-z]+|\*|\$\$|###/);
    // The page does not scroll sideways on a phone.
    await page.setViewportSize({ width: 375, height: 700 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
    expect(errors).toEqual([]);
  });
}

test('unit 8: the numbers quoted in Try it are what the sims show', async ({ page }) => {
  await page.goto('/study/8');
  const field = page.getByTestId('sim-field-lines');
  const probe = field.getByRole('button', { name: /^Probe/ });
  const e = field.getByTestId('probe-e');
  const press = async (key: string, times: number) => {
    for (let k = 0; k < times; k++) await page.keyboard.press(key);
  };
  await field.getByRole('button', { name: 'One', exact: true }).click();
  await expect(e).toHaveText('288 N/C');
  // Shift+Tab from the setup buttons reaches the probe.
  await page.keyboard.press('Shift+Tab');
  await expect(probe).toBeFocused();
  await press('ArrowUp', 20);
  await expect(e).toHaveText('71.9 N/C');
  await field.getByRole('button', { name: 'Line', exact: true }).click();
  await expect(e).toHaveText('128 N/C');
  await field.getByRole('button', { name: 'Dipole' }).click();
  await probe.focus();
  await press('ArrowDown', 25);
  await expect(e).toHaveText('899 N/C');

  const gauss = page.getByTestId('sim-gauss-surface');
  const flux = gauss.getByTestId('patch-flux');
  const radius = gauss.getByRole('slider', { name: 'Sphere radius' });
  await radius.fill('0.35');
  await expect(flux).toHaveText('226 N·m²/C');
  await radius.fill('0.45');
  await expect(flux).toHaveText('0 N·m²/C');
  await gauss.getByRole('button', { name: 'Like pair' }).click();
  await radius.fill('0.35');
  await gauss.getByRole('button', { name: /^Charge 2/ }).focus();
  await gauss.getByRole('slider', { name: 'Charge 2' }).fill('3');
  await expect(flux).toHaveText('226 N·m²/C');
  await radius.fill('0.45');
  await expect(flux).toHaveText('565 N·m²/C');
  await gauss.getByRole('button', { name: 'One', exact: true }).click();
  await radius.fill('0.25');
  await gauss.getByRole('button', { name: /^Center of the surface/ }).focus();
  await press('ArrowRight', 10);
  await expect(flux).toHaveText('226 N·m²/C');
});

test('units 9, 12 and 13: readings quoted in Try it are what the sims show', async ({ page }) => {
  await page.goto('/study/9');
  const eq = page.getByTestId('sim-equipotential');
  await eq.getByRole('button', { name: 'One', exact: true }).click();
  await expect(eq.getByTestId('va')).toHaveText('44.6 V');
  await expect(eq.getByTestId('vb')).toHaveText('46 V');
  await expect(eq.getByTestId('move-work')).toHaveText('1.44 nJ');
  await eq.getByRole('button', { name: /^Probe A/ }).focus();
  for (let k = 0; k < 10; k++) await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowLeft');
  await expect(eq.getByTestId('va')).toHaveText('48.6 V');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(eq.getByTestId('va')).toHaveText('54.5 V');

  await page.goto('/study/12');
  const wire = page.getByTestId('sim-wire-field');
  await wire.getByRole('button', { name: 'Solenoid' }).click();
  await wire.getByRole('slider', { name: 'Radius' }).fill('8');
  await expect(wire.getByTestId('sol-center')).toHaveText('4.23 mT');
  await expect(page.getByTestId('orbit-t')).toHaveText('1.31 µs');

  await page.goto('/study/13');
  const rod = page.getByTestId('sim-sliding-rod');
  await rod.getByRole('slider', { name: 'Field B, into the page' }).fill('1');
  await expect(rod.getByTestId('rod-vt')).toHaveText('250 mm/s');
});

test('mechanics: graphs trace as the run plays, and Try it readings match the sims', async ({ page }) => {
  await page.goto('/study/1');
  const proj = page.getByTestId('sim-projectile');
  // Before Play, the vy curve is a single point at t = 0.
  const xs = async () =>
    new Set((await proj.getByTestId('plot-vy').locator('polyline').first().getAttribute('points'))!.split(' ').map((p) => p.split(',')[0]));
  expect((await xs()).size).toBe(1);
  await expect(proj.getByTestId('proj-time')).toHaveText('2.89 s');
  await expect(proj.getByTestId('proj-height')).toHaveText('10.2 m');
  await proj.getByRole('button', { name: 'Play' }).click();
  await expect(proj.getByTestId('proj-clock')).not.toHaveText('0 s');
  expect((await xs()).size).toBeGreaterThan(1);

  await page.goto('/study/5');
  await expect(page.getByTestId('atwood-t1')).toHaveText('12.3 N'); // 1 (9.8 + 2.45) = 12.25 N
  await page.goto('/study/6');
  const roll = page.getByTestId('sim-rolling');
  await roll.getByRole('slider', { name: 'Incline angle' }).fill('30');
  await expect(roll.getByTestId('roll-table')).toContainText('Solid sphere3.501.073.74'); // a, t, v at 30 degrees
  await page.goto('/study/7');
  const osc = page.getByTestId('sim-oscillator');
  await osc.getByRole('button', { name: 'Pendulum', exact: true }).click();
  await expect(osc.getByTestId('osc-period0')).toHaveText('2.01 s');
  await expect(osc.getByTestId('osc-period')).toHaveText('2.02 s');
});
