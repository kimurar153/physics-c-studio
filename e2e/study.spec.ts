import { expect, test } from '@playwright/test';

test('the study hub lists all 13 units, every one written', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Study', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Mechanics' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Electricity and Magnetism' })).toBeVisible();
  for (let n = 1; n <= 13; n++) await expect(page.getByTestId(`unit-${n}`)).toBeVisible();
  await page.getByTestId('unit-1').click();
  await expect(page.getByRole('heading', { name: 'Kinematics' })).toBeVisible();
  await expect(page.getByText(/coming soon/)).toHaveCount(0);
  await page.goBack();
  await expect(page.getByText(/coming soon/)).toHaveCount(0); // the list marks no unit as unwritten
});

test('the unit template renders math, grades questions, and remembers progress', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/study/template');
  await expect(page.locator('.katex').first()).toBeVisible();
  // Sections in PLANNING.md order.
  await expect(page.getByRole('heading', { level: 2 })).toHaveText([
    'Summary', 'Key equations', 'Worked example', 'Try it', 'Practice', 'Free response', 'Common mistakes',
  ]);

  // Nothing picked is not an attempt.
  const mc = page.getByTestId('question-template-mc');
  await mc.getByRole('button', { name: /Check/ }).click();
  await expect(mc.getByTestId('feedback')).toContainText('Pick one of the choices first.');
  await expect(mc).not.toContainText('1 try');

  // A wrong answer says why and explains; checking the same answer again is not a second try.
  await mc.getByRole('radio').nth(0).check();
  await mc.getByRole('button', { name: /Check/ }).click();
  await mc.getByRole('button', { name: /Check/ }).click();
  await expect(mc.getByTestId('feedback')).toContainText('adds 2 instead of multiplying');
  await expect(mc.getByTestId('feedback')).toContainText('Explanation');
  await expect(mc).toContainText('1 try');
  await mc.getByRole('radio').nth(1).check();
  await mc.getByRole('button', { name: /Check/ }).click();
  await expect(mc.getByTestId('feedback')).toContainText('Correct.');

  // Numeric answer with an SI prefix: 7 m typed as 7000mm. The TeX \times survives the JSON.
  const num = page.getByTestId('question-template-numeric');
  await expect(num.locator('annotation').first()).toHaveText('2 \\times 3.5');
  await num.getByLabel(/Your answer/).fill('7000mm');
  await num.getByRole('button', { name: /Check/ }).click();
  await expect(num.getByTestId('feedback')).toContainText('Correct.');
  await expect(page.getByTestId('unit-score')).toHaveText('2 of 3 solved');

  await page.reload();
  await expect(page.getByTestId('unit-score')).toHaveText('2 of 3 solved');
  await expect(page.getByTestId('question-template-mc')).toContainText('Solved · 2 tries');
  expect(errors).toEqual([]);
});

test('"Open on the board" loads the preset and it survives a reload', async ({ page }) => {
  await page.goto('/study/template');
  await page.getByRole('link', { name: /Open “RC charging” on the board/ }).click();
  await expect(page).toHaveURL(/\/board$/);
  await expect(page.getByLabel('Preset')).toHaveValue('RC charging');
  await expect
    .poll(() => page.evaluate(() => window.localStorage.getItem('physics-c-studio.board.v1') ?? ''))
    .toContain('RC charging');
  await page.reload();
  await expect(page.getByLabel('Preset')).toHaveValue('RC charging');
});

test('a study link asks before replacing a circuit the student built', async ({ page }) => {
  const parts = page.locator('[data-testid^="part-"]');
  const build = async () => {
    await page.goto('/board');
    await page.getByLabel('Preset').selectOption('Blank board');
    await page.getByRole('button', { name: 'Ground', exact: true }).click();
    await page.locator('svg[aria-label="Circuit board"]').click({ position: { x: 200, y: 200 } });
    await page.keyboard.press('Escape');
    await expect(parts).toHaveCount(1);
  };
  await build();
  await page.getByRole('link', { name: 'Study', exact: true }).click();
  await page.goto('/study/template');
  await page.getByRole('link', { name: /Open “Voltage divider”/ }).click();

  const ask = page.getByRole('alertdialog');
  await expect(ask).toContainText('replaces the circuit on your board');
  await expect(parts).toHaveCount(1);
  await ask.getByRole('button', { name: 'Keep my circuit' }).click();
  await expect(ask).toHaveCount(0);
  await expect(parts).toHaveCount(1);

  // Choosing another preset while the question is open answers it, and is not overwritten.
  await page.goto('/board?preset=Voltage%20divider');
  await expect(ask).toBeVisible();
  await page.getByLabel('Preset').selectOption('RLC oscillation');
  await expect(ask).toHaveCount(0);
  await expect(page.getByLabel('Preset')).toHaveValue('RLC oscillation');

  await build();
  await expect
    .poll(() => page.evaluate(() => window.localStorage.getItem('physics-c-studio.board.v1') ?? ''))
    .toContain('"GND"');
  await page.goto('/board?preset=Voltage%20divider');
  await page.getByRole('button', { name: 'Open preset' }).click();
  await expect(page.getByLabel('Preset')).toHaveValue('Voltage divider');
  await expect(page).toHaveURL(/\/board$/);
});
