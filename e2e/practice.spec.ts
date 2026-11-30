import { readFileSync } from 'node:fs';
import { expect, test, type Locator } from '@playwright/test';

/** Unit 8's answers, read from the content file, so a test can answer correctly. */
const unit8 = JSON.parse(readFileSync('src/content/questions/unit08.json', 'utf-8')) as { questions: { id: string; answer: number }[] };
const answerFor = async (card: Locator) => {
  const id = (await card.getAttribute('data-testid'))!.replace('question-', '');
  return unit8.questions.find((q) => q.id === id)!.answer;
};

test('a mixed quiz records answers, lists misses for review, and shows accuracy on the dashboard', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Practice', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Start quiz' })).toBeDisabled();

  // Unit 8 has five questions, three of them numeric. 12345 is wrong for every numeric one.
  await page.getByLabel(/^8\. /).check();
  await page.getByRole('button', { name: '5', exact: true }).click();
  await page.getByRole('button', { name: 'Start quiz' }).click();
  let retried = false;
  for (let k = 1; k <= 5; k++) {
    await expect(page.getByTestId('quiz-position')).toContainText(`Question ${k} of 5 · Unit 8`);
    await expect(page.getByTestId('quiz-position')).toBeFocused();
    const card = page.locator('article').first();
    const check = card.getByRole('button', { name: /^Check question/ });
    if (await card.getByRole('radio').count()) await card.getByRole('radio').first().check();
    else await card.getByRole('textbox').fill('12345');
    await check.click();
    await expect(card.getByTestId('feedback')).toContainText('Explanation');
    // Once: a wrong answer, then the right one. The quiz must still count it as missed.
    if (!retried && (await card.getByRole('textbox').count())) {
      retried = true;
      await card.getByRole('textbox').fill(String(await answerFor(card)));
      await check.click();
      await expect(card.getByTestId('feedback')).toContainText('Correct');
    }
    await page.getByRole('button', { name: k < 5 ? 'Next question' : 'Finish' }).click();
  }
  await expect(page.getByTestId('quiz-summary')).toBeVisible();
  const right = Number((await page.getByTestId('quiz-score').textContent())!.split(' ')[0]);
  expect(right).toBeLessThanOrEqual(2);

  // Review lists every miss (the retried one too: it was missed once), and survives a reload.
  await page.getByTestId('quiz-summary').getByRole('link', { name: 'Review missed questions' }).click();
  await page.reload();
  await page.getByLabel('Only questions not solved yet').uncheck();
  const missed = page.getByTestId('review-list').locator(':scope > li');
  await expect(missed).toHaveCount(5 - right);

  // Solving one on the review page keeps it on screen with its feedback.
  await page.getByLabel('Only questions not solved yet').check();
  const open = page.getByTestId('review-list').locator('article').filter({ has: page.getByRole('textbox') }).first();
  await open.getByRole('textbox').fill(String(await answerFor(open)));
  await open.getByRole('button', { name: /^Check unit 8 question/ }).click();
  await expect(open.getByTestId('feedback')).toContainText('Correct');
  await expect(open.getByTestId('feedback')).toContainText('Explanation');

  // The dashboard shows the same numbers: 5 tried, and first-try accuracy from the quiz.
  await page.getByRole('link', { name: 'Study', exact: true }).click();
  await expect(page.getByTestId('overall-tried')).toHaveText('5 of 65');
  await expect(page.getByTestId('overall-accuracy')).toHaveText(`${Math.round((right / 5) * 100)}%`);
  await expect(page.getByTestId('accuracy-8')).toContainText(`${right} of 5 tried`);
});

test('the review page says when nothing has been missed', async ({ page }) => {
  await page.goto('/practice/review');
  await expect(page.getByTestId('review-empty')).toContainText('Nothing missed yet');
});
