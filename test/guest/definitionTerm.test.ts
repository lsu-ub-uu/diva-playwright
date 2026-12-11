import { expect, test } from '@playwright/test';
import { getByDefinitionTerm } from '../util/fixtures';

test('finds definition values within the given scope', async ({ page }) => {
  await page.setContent(`
    <section id="first"><dl><dt>ROR</dt><dd>first</dd><dd>second</dd></dl></section>
    <section id="other"><dl><dt>ROR</dt><dd>other</dd></dl></section>
  `);

  await expect(getByDefinitionTerm(page, 'ROR')).toHaveText([
    'first',
    'second',
    'other',
  ]);
  await expect(
    getByDefinitionTerm(page.locator('#first'), 'ROR'),
  ).toHaveText(['first', 'second']);
});
