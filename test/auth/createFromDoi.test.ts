import { expect, Page } from '@playwright/test';
import { createUrl } from '../util/createUrl';
import { selectComboboxOption, test } from '../util/fixtures';

/**
 * Assumes that diva-client is configured to use mockCrossRef API
 */
test.describe('Create from DOI', () => {
  testCreateFromDoiSuccess(
    'Article in scientific journal',
    'publication_journal-article',
    '10.1000/success',
  );
  testCreateFromDoiSuccess('Report', 'publication_report', '10.1001/success');

  function testCreateFromDoiSuccess(
    name: string,
    validationType: string,
    doi: string,
  ) {
    test(`Create from DOI successfully for ${name}`, async ({
      page,
      request,
      authtoken,
    }) => {
      await page.goto(
        createUrl(`/diva-output/create?validationType=${validationType}`),
      );
      await page
        .getByRole('button', { name: 'divaClient_createFromDoiText' })
        .click();

      const dialog = page.getByRole('dialog');
      await dialog
        .getByRole('textbox', { name: 'identifierDoiTextVarText' })
        .fill(doi);
      await dialog
        .getByRole('button', { name: 'divaClient_fetchText' })
        .click();

      await expect(dialog).not.toBeVisible();

      await expect(
        page.getByText('divaClient_doiFetchedSuccessfullyText'),
      ).toBeVisible();
      await expect(
        page.getByText('divaClient_doiFetchedSuccessfullyDetailText'),
      ).toBeVisible();

      await page
        .getByRole('button', { name: 'divaClient_SubmitButtonText' })
        .click();

      const titleGroup = page.getByRole('region', {
        name: 'titleInfoLangGroupText',
      });

      await selectComboboxOption(
        titleGroup,
        'languageCollectionVarText',
        'gerLangItemText',
        'ger',
      );
      await expect(
        page
          .getByRole('textbox', {
            name: 'titleTextVarText',
            exact: true,
          })
          .first(),
      ).toHaveValue('Example Title');

      if (validationType === 'publication_journal-article') {
        await page
          .getByRole('combobox', {
            name: 'publicationStatusCollectionVarText',
          })
          .selectOption({ label: 'publishedItemText' });
      }

      await page
        .getByRole('combobox', { name: 'genreContentTypeCollectionText' })
        .selectOption({ label: 'peerReviewedItemText' });

      const subject = page.getByRole('region', {
        name: 'subjectKeywordGroupText',
      });
      await selectComboboxOption(
        subject,
        'languageCollectionVarText',
        'gerLangItemText',
        'ger',
      );

      const ssif = page.getByRole('region', { name: 'ssifCollectionVarText' });
      await selectComboboxOption(
        ssif,
        'ssifCollectionVarText',
        '1ItemText',
        '1',
      );

      const recordInfoOutputUpdateGroup = page.getByRole('region', {
        name: 'recordInfoOutputUpdateGroupText',
      });
      await recordInfoOutputUpdateGroup
        .getByRole('combobox', {
          name: 'visibilityCollectionVarText',
        })
        .selectOption({ label: 'publishedItemText' });

      await page
        .getByRole('button', { name: 'divaClient_SubmitButtonText' })
        .click();

      // Assert redirected to update form
      await expect(
        page.getByText('divaClient_recordSuccessfullyCreatedText'),
      ).toBeVisible();

      // Clean up created record
      const id = getRecordIdFromUpdatePageUrl(page);
      await request.delete(
        `${process.env.CORA_API_URL}/record/diva-output/${id}`,
        {
          headers: { Authtoken: authtoken },
        },
      );
    });
  }

  test('Fail to create from DOI with rate limit', async ({
    page,
    request,
    authtoken,
  }) => {
    await page.goto(
      createUrl(
        '/diva-output/create?validationType=publication_journal-article',
      ),
    );
    await page
      .getByRole('button', { name: 'divaClient_createFromDoiText' })
      .click();

    const dialog = page.getByRole('dialog');
    await dialog
      .getByRole('textbox', { name: 'identifierDoiTextVarText' })
      .fill('10.1000/rate-limit');

    await dialog.getByRole('button', { name: 'divaClient_fetchText' }).click();

    await expect(dialog).toBeVisible();
    await expect(page.getByText('divaClient_doiRateLimitedText')).toBeVisible();
  });
  test('Fail to create from DOI with missing DOI', async ({
    page,
    request,
    authtoken,
  }) => {
    await page.goto(
      createUrl(
        '/diva-output/create?validationType=publication_journal-article',
      ),
    );
    await page
      .getByRole('button', { name: 'divaClient_createFromDoiText' })
      .click();

    const dialog = page.getByRole('dialog');
    await dialog
      .getByRole('textbox', { name: 'identifierDoiTextVarText' })
      .fill('10.1000/not-found');
    await dialog.getByRole('button', { name: 'divaClient_fetchText' }).click();

    await expect(dialog).toBeVisible();
    await expect(page.getByText('divaClient_doiNotFoundText')).toBeVisible();
  });
  test('Fail to create from DOI because server error', async ({
    page,
    request,
    authtoken,
  }) => {
    await page.goto(
      createUrl(
        '/diva-output/create?validationType=publication_journal-article',
      ),
    );
    await page
      .getByRole('button', { name: 'divaClient_createFromDoiText' })
      .click();

    const dialog = page.getByRole('dialog');
    await dialog
      .getByRole('textbox', { name: 'identifierDoiTextVarText' })
      .fill('10.1000/server-error');
    await dialog.getByRole('button', { name: 'divaClient_fetchText' }).click();

    await expect(dialog).toBeVisible();
    await expect(
      page.getByText('divaClient_doiValidationFailedText'),
    ).toBeVisible();
  });

  test('CreateFromDoi button should not be visible for degree project', async ({
    page,
  }) => {
    await page.goto(
      createUrl('/diva-output/create?validationType=diva_degree-project'),
    );

    await expect(
      page.getByRole('button', { name: 'divaClient_createFromDoiText' }),
    ).not.toBeVisible();
  });

  test('CreateFromDoi button should not be visible for diva-person', async ({
    page,
  }) => {
    await page.goto(
      createUrl('/diva-person/create?validationType=diva-person'),
    );

    await expect(
      page.getByRole('button', { name: 'divaClient_createFromDoiText' }),
    ).not.toBeVisible();
  });
});

const getRecordIdFromUpdatePageUrl = (page: Page) => {
  const url = page.url(); // /diva-output/:id/update
  const segments = url.split('/');
  return segments[segments.length - 2];
};
