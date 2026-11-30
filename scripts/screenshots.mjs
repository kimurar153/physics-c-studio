// Takes the README screenshots. Start the dev server first (npm run dev -- --port 5199), then:
//   node scripts/screenshots.mjs http://localhost:5199
// Uses the installed Chrome through Playwright, like the e2e tests.

import { chromium } from '@playwright/test';

const base = process.argv[2] ?? 'http://localhost:5199';
const out = 'docs/screenshots';
const browser = await chromium.launch({ channel: 'chrome' });

const page = await browser.newPage({ viewport: { width: 1280, height: 860 } });
await page.goto(`${base}/board?preset=RLC%20oscillation`);
await page.getByRole('button', { name: 'Play' }).click();
await page.waitForTimeout(2500);
await page.getByRole('button', { name: 'Pause' }).click();
await page.screenshot({ path: `${out}/board.png` });

await page.goto(`${base}/study/sims/field-lines`);
await page.getByTestId('sim-field-lines').locator('svg').first().waitFor();
await page.getByTestId('sim-field-lines').screenshot({ path: `${out}/field-lines.png` });

await page.goto(`${base}/study/13`);
await page.locator('.katex').first().waitFor();
await page.screenshot({ path: `${out}/unit.png` });

await page.goto(`${base}/study/sims/rolling`);
await page.getByRole('button', { name: 'Play' }).click();
await page.waitForTimeout(1800);
await page.getByTestId('sim-rolling').screenshot({ path: `${out}/rolling.png` });

const dark = await browser.newPage({ viewport: { width: 1280, height: 860 }, colorScheme: 'dark' });
await dark.goto(`${base}/study`);
await dark.waitForTimeout(500);
await dark.screenshot({ path: `${out}/study-dark.png` });

const phone = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
await phone.goto(`${base}/study/sims/oscillator`);
await phone.getByTestId('sim-oscillator').locator('svg').first().waitFor();
await phone.screenshot({ path: `${out}/phone.png` });

await browser.close();
console.log(`Saved screenshots to ${out}/`);
