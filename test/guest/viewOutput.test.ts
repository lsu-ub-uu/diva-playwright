import { expect } from '@playwright/test';
import { createUrl } from '../util/createUrl';
import { getByDefinitionTerm } from '../util/fixtures';
import { test } from './divaOutput.fixtures';

test.describe('View output', () => {
  test.describe.configure({ mode: 'default' });

  test.describe('Report', () => {
    test.beforeEach(async ({ page, divaOutputIds }) => {
      await page.goto(createUrl(`/diva-output/${divaOutputIds.report}`));
    });

    test('shows basic metadata', async ({ page }) => {
      await expect(page.getByRole('heading', { level: 1 }), {
        message: 'Shows main heading',
      }).toHaveText('TestTitle: TestSubtitle');

      await expect(page.getByDefinitionTerm('Alternative title (Swedish)'), {
        message: 'Shows alternative title',
      }).toHaveText('Svensk titel: Svensk undertitel');

      await expect(page.getByDefinitionTerm('Publication type'), {
        message: 'Shows publication type',
      }).toHaveText('Report');

      await expect(page.getByDefinitionTerm('Language'), {
        message: 'Shows language',
      }).toHaveText('German');

      await expect(page.getByDefinitionTerm('Date of issue'), {
        message: 'Shows date of issue',
      }).toHaveText('2025-06-15');

      await expect(page.getByDefinitionTerm('Other date  (online)'), {
        message: 'Shows other date (online)',
      }).toHaveText('2025-06-15');

      await expect(page.getByDefinitionTerm('Content type'), {
        message: 'Shows content type',
      }).toHaveText('Peer-reviewed');

      await expect(page.getByDefinitionTerm('Abstract (English)'), {
        message: 'Shows abstract',
      }).toHaveText('A short description of the report.');

      await expect(page.getByDefinitionTerm('Number of pages'), {
        message: 'Shows number of pages',
      }).toHaveText('1 page');
    });

    test('shows persons', async ({ page }) => {
      const personTerms = page.getByDefinitionTerm(
        'Author, editor or other role',
      );

      await expect(personTerms.nth(0), {
        message: 'Shows first person term',
      }).toHaveText('Jane Doe');
      await expect(personTerms.nth(1), {
        message: 'Shows second person term',
      }).toHaveText('Jack Doe');
      await expect(personTerms.nth(2), {
        message: 'Shows third person term',
      }).toHaveText('Jackson Doe');
      await expect(personTerms.nth(3), {
        message: 'Shows et.al for fourth person',
      }).toHaveText('et al.');

      const viewMoreButton = personTerms.last();
      await viewMoreButton.click();

      const janeDoe = personTerms.first();
      await expect(janeDoe, {
        message: 'Shows author after expanding',
      }).toContainText('Jane Doe');
      await expect(janeDoe, {
        message: 'Shows author role',
      }).toContainText('(Author)');
      await expect(janeDoe, {
        message: 'Shows author affiliation',
      }).toContainText('Example University, Seychelles');
      await expect(getByDefinitionTerm(janeDoe, 'ROR'), {
        message: 'Shows author ROR',
      }).toHaveText('04aj4c181');
      await expect(getByDefinitionTerm(janeDoe, 'Description'), {
        message: 'Shows author description',
      }).toHaveText('Research group');

      await expect(personTerms.nth(3), {
        message: 'Shows fourth person term after expanding',
      }).toContainText('Jaxon Doe');
    });

    test('shows organisations', async ({ page }) => {
      const organisationTerms = page.getByDefinitionTerm(
        'Organisation as originator',
      );
      const exampleCorp = organisationTerms.first();

      await expect(exampleCorp, {
        message: 'Shows corporate author',
      }).toHaveText('Example Corp');

      const viewMoreButton = organisationTerms.last();

      await viewMoreButton.click();

      await expect(exampleCorp, {
        message: 'Shows organisation after expanding',
      }).toContainText('Example Corp');
      await expect(exampleCorp, {
        message: 'Shows organisation role',
      }).toContainText('(Author)');
      await expect(getByDefinitionTerm(exampleCorp, 'ROR'), {
        message: 'Shows organisation ROR',
      }).toHaveText('04aj4c181');
      await expect(getByDefinitionTerm(exampleCorp, 'Description'), {
        message: 'Shows organisation description',
      }).toHaveText('Research group');
    });

    test('shows identifiers', async ({ page, divaOutputIds }) => {
      const aside = page.getByRole('complementary');
      await expect(getByDefinitionTerm(aside, 'DiVA ID'), {
        message: 'Shows DiVA ID',
      }).toHaveText(divaOutputIds.report);

      await expect(getByDefinitionTerm(aside, 'URN'), {
        message: 'Shows URN',
      }).toHaveText(/^urn:nbn:se:diva/);

      await expect(getByDefinitionTerm(aside, 'ISBN (print)'), {
        message: 'Shows ISBN (print)',
      }).toHaveText('978-91-0-012345-6');

      await expect(getByDefinitionTerm(aside, 'ISRN'), {
        message: 'Shows ISRN',
      }).toHaveText('123-123');

      await expect(getByDefinitionTerm(aside, 'DOI'), {
        message: 'Shows DOI',
      }).toHaveText('10.1234/example-report');

      await expect(getByDefinitionTerm(aside, 'OpenAlex'), {
        message: 'Shows OpenAlex identifier',
      }).toHaveText('W1234567890');

      await expect(getByDefinitionTerm(aside, 'Libris ID'), {
        message: 'Shows Libris ID',
      }).toHaveText('123423');

      await expect(getByDefinitionTerm(aside, 'Archive number'), {
        message: 'Shows archive number',
      }).toHaveText('ARCH-2025-001');

      await expect(getByDefinitionTerm(aside, 'Local ID'), {
        message: 'Shows local ID',
      }).toHaveText('REPORT-2025-001');

      await expect(getByDefinitionTerm(aside, 'Invalid identifier (doi)'), {
        message: 'Shows invalid identifier',
      }).toHaveText('AAAAAAAAA');
    });
  });

  test.describe('Degree project', () => {
    test.beforeEach(async ({ page, divaOutputIds }) => {
      await page.goto(createUrl(`/diva-output/${divaOutputIds.degreeProject}`));
    });

    test('shows a degree project', async ({ page }) => {
      await expect(page.getByText('Doe', { exact: true })).toBeVisible();
    });
  });
});
