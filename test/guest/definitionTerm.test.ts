import { expect, test } from '@playwright/test';
import { getByDefinitionTerm, getByHeadingAndContent } from '../util/fixtures';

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

test('finds the project title when other regions have titles', async ({ page }) => {
  await page.setContent(`
    <section aria-labelledby="research"><h2 id="research">Research data</h2><dl><dt>Title</dt><dd>Research title</dd></dl></section>
    <section aria-labelledby="projects"><h2 id="projects">Projects</h2><dl><dt>Title</dt><dd>Project title</dd></dl></section>
    <section aria-labelledby="series"><h2 id="series">Series</h2><dl><dt>Title</dt><dd>Series title</dd></dl></section>
  `);

  const projects = page.getByRole('region', { name: 'Projects', exact: true });
  await expect(getByDefinitionTerm(projects, 'Title')).toHaveText('Project title');
});

test('finds a heading and its child content within the given scope', async ({
  page,
}) => {
  await page.setContent(`
    <main>
      <section id="first">
        <h2>Research data</h2>
        <dl><dt>Title</dt><dd>First title</dd></dl>
      </section>
      <div id="second">
        <h2>Research data</h2>
        <dl><dt>Title</dt><dd>Second title</dd></dl>
      </div>
    </main>
  `);

  await expect(getByHeadingAndContent(page, 'Research data')).toHaveCount(2);
  const section = getByHeadingAndContent(
    page.locator('#first'),
    'Research data',
  );
  await expect(section.getByRole('heading', { level: 2 })).toHaveText(
    'Research data',
  );
  await expect(getByDefinitionTerm(section, 'Title')).toHaveText('First title');
});
