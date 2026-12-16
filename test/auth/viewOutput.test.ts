import { expect } from '@playwright/test';
import { createUrl } from '../util/createUrl';
import { getRecordId } from '../util/coraUtils';
import { test } from '../guest/divaOutput.fixtures';

test.describe('View output', () => {
  test.describe.configure({ mode: 'default' });

  test.describe('Report', () => {
    test('shows viewOutput', async ({ page, divaOutputIds }) => {
      await page.goto(createUrl(`/diva-output/${divaOutputIds.report}`));
      const recordInformation = page.locator('details.record-details');
      await recordInformation.locator('summary').click();
      await expect(recordInformation).toHaveJSProperty('open', true);
      await expect(page.getByDefinitionTerm('Created'), {
        message: 'Shows creation date',
      }).toHaveText(/^\d{2}\/\d{2}\/\d{4}, \d{2}:\d{2}:\d{2}$/);
      await expect(page.getByDefinitionTerm('Updated'), {
        message: 'Shows update date',
      }).toHaveText(/^\d{2}\/\d{2}\/\d{4}, \d{2}:\d{2}:\d{2}$/);
      await expect(page.getByDefinitionTerm('Visibility of the record'), {
        message: 'Shows record visibility',
      }).toHaveText(/^Published \(\d{2}\/\d{2}\/\d{4}, \d{2}:\d{2}:\d{2}\)$/);
      await expect(page.getByDefinitionTerm('DiVA Member'), {
        message: 'Shows DiVA member',
      }).toHaveText('diva');
      await expect(page.getByDefinitionTerm('Data quality'), {
        message: 'Shows data quality',
      }).toHaveText('DiVA-2026');
      await expect(page.getByDefinitionTerm('Internal note'), {
        message: 'Shows internal note',
      }).toHaveText('internal note');
      await expect(page.getByDefinitionTerm('Bibliographically reviewed'), {
        message: 'Shows bibliographically reviewed',
      }).toHaveText('Yes');
    });

    test('shows viewOutput for report in trash', async ({
      page,
      divaOutputFactory,
    }) => {
      const trashReport = await divaOutputFactory(
        'publication_report-trash.xml',
      );
      await page.goto(createUrl(`/diva-output/${getRecordId(trashReport)}`));

      await expect(page.getByText('This record is in the trash bin'), {
        message: 'Shows trashed alert',
      }).toBeVisible();
    });
  });

  test.describe('Degree project', () => {
    test.beforeEach(async ({ page, divaOutputIds }) => {
      await page.goto(createUrl(`/diva-output/${divaOutputIds.degreeProject}`));
    });

    test('shows a degree project', async ({ page }) => {
      const recordInformation = page.locator('details.record-details');
      await recordInformation.locator('summary').click();
      await expect(recordInformation).toHaveJSProperty('open', true);

      await expect(page.getByDefinitionTerm('Failed'), {
        message: 'Shows Failed',
      }).toHaveText('No');
    });
  });
});
