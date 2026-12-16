import { expect, type Locator, type Page } from '@playwright/test';
import {
  getAllChildrenWithNameInData,
  getFirstDataAtomicValueWithNameInData,
  getFirstDataGroupWithNameInData,
} from '../util/coraUtils';
import { test } from '../util/fixtures';
import { goToPageAndWaitForHydration } from '../util/goToPage';

test.describe('Search', () => {
  test('Search for outputs', async ({ page, divaOutput }) => {
    const recordTitle = getFirstDataAtomicValueWithNameInData(
      getFirstDataGroupWithNameInData(divaOutput, 'titleInfo'),
      'title',
    );

    const recordId = getFirstDataAtomicValueWithNameInData(
      getFirstDataGroupWithNameInData(divaOutput, 'recordInfo'),
      'id',
    );

    await goToPageAndWaitForHydration(page, '/diva-output');

    await page.getByRole('searchbox').fill(recordTitle);

    await expect(await page.getByRole('searchbox')).toHaveValue(recordTitle);
    await page
      .getByRole('button', { name: 'divaClient_SearchButtonText', exact: true })
      .click();

    await expect(page).toHaveURL((url) => {
      const params = url.searchParams;
      return (
        params.get('q') === recordTitle &&
        params.get('start') === '1' &&
        params.get('rows') === '20'
      );
    });

    await expect(
      await page.getByText(recordTitle, { exact: true }),
    ).toBeVisible();

    await page
      .getByRole('combobox', { name: 'divaClient_paginationRowsPerPageText' })
      .first()
      .selectOption({ label: '40' });

    await expect(page).toHaveURL((url) => {
      const params = url.searchParams;
      return (
        params.get('q') === recordTitle &&
        params.get('start') === '1' &&
        params.get('rows') === '40'
      );
    });

    await page
      .getByRole('textbox', { name: 'searchRecordIdDivaTextVarText' })
      .fill(recordId);

    const genericId = 'genericId123';
    await page
      .getByRole('textbox', { name: 'genericIdSearchTextVarText' })
      .fill(genericId);

    await selectComboboxOption(
      page,
      'ssifSearchCollectionVarText',
      '101ItemText',
      '101',
    );

    await expect(page).toHaveURL((url) => {
      const params = url.searchParams;
      return (
        params.get('q') === recordTitle &&
        params.get('start') === '1' &&
        params.get('rows') === '40' &&
        params.get('genericIdSearchTerm') === genericId &&
        params.get('recordIdSearchTerm') === recordId &&
        params.get('ssifSearchTerm') === '101'
      );
    });
  });

  test('Search for publishers', async ({ page, divaPublisher }) => {
    const name = getFirstDataAtomicValueWithNameInData(
      getFirstDataGroupWithNameInData(divaPublisher, 'name'),
      'namePart',
    );

    await goToPageAndWaitForHydration(page, '/diva-publisher');

    await page.getByRole('searchbox').fill(name);

    await expect(await page.getByRole('searchbox')).toHaveValue(name);
    await page
      .getByRole('button', { name: 'divaClient_SearchButtonText', exact: true })
      .click();

    await expect(page).toHaveURL((url) => {
      const params = url.searchParams;
      return (
        params.get('q') === name &&
        params.get('start') === '1' &&
        params.get('rows') === '20'
      );
    });

    await expect(
      await page.getByRole('link', { name: 'My Linked Publisher' }),
    ).toBeVisible();
  });

  test('Search for projects', async ({ page, divaProject }) => {
    const title = getFirstDataAtomicValueWithNameInData(
      getFirstDataGroupWithNameInData(divaProject, 'titleInfo'),
      'title',
    );

    await searchAndExpectResult(page, '/diva-project', title);
  });

  test('Search for journals', async ({ page, divaJournal }) => {
    const title = getFirstDataAtomicValueWithNameInData(
      getFirstDataGroupWithNameInData(divaJournal, 'titleInfo'),
      'title',
    );

    await searchAndExpectResult(page, '/diva-journal', title);
  });

  test('Search for series', async ({ page, divaSeries }) => {
    const title = getFirstDataAtomicValueWithNameInData(
      getFirstDataGroupWithNameInData(divaSeries, 'titleInfo'),
      'title',
    );

    await searchAndExpectResult(page, '/diva-series', title);
  });

  test('Search for persons', async ({ page, divaPerson }) => {
    const authority = getFirstDataGroupWithNameInData(divaPerson, 'authority');
    const name = getFirstDataGroupWithNameInData(authority, 'name');
    const nameParts = getAllChildrenWithNameInData(name, 'namePart');
    const personName = nameParts
      .filter(
        (part) =>
          'value' in part &&
          (part.attributes?.type === 'given' ||
            part.attributes?.type === 'family'),
      )
      .map((part) => ('value' in part ? part.value : ''))
      .join(' ');

    await searchAndExpectResult(page, '/diva-person', personName);
  });

  test('Search for courses', async ({ page, divaCourse }) => {
    const authority = getFirstDataGroupWithNameInData(divaCourse, 'authority');
    const topic = getFirstDataAtomicValueWithNameInData(authority, 'topic');

    await searchAndExpectResult(page, '/diva-course', topic);
  });

  test('Search for local labels', async ({ page, divaLocalLabel }) => {
    const label = getFirstDataAtomicValueWithNameInData(
      divaLocalLabel,
      'localLabel',
    );

    await searchAndExpectResult(page, '/diva-localLabel', label);
  });

  test('Search for programmes', async ({ page, divaProgramme }) => {
    const authority = getFirstDataGroupWithNameInData(
      divaProgramme,
      'authority',
    );
    const topic = getFirstDataAtomicValueWithNameInData(authority, 'topic');

    await searchAndExpectResult(page, '/diva-programme', topic);
  });

  test('Search for organisations', async ({ page, divaOrganisation }) => {
    const authority = getFirstDataGroupWithNameInData(
      divaOrganisation,
      'authority',
    );
    const name = getFirstDataGroupWithNameInData(authority, 'name');
    const namePart = getFirstDataAtomicValueWithNameInData(name, 'namePart');

    await searchAndExpectResult(page, '/diva-organisation', namePart);
  });

  test('Search for funders', async ({ page, divaFunder }) => {
    const authority = getFirstDataGroupWithNameInData(divaFunder, 'authority');
    const name = getFirstDataGroupWithNameInData(authority, 'name');
    const namePart = getFirstDataAtomicValueWithNameInData(name, 'namePart');

    await searchAndExpectResult(page, '/diva-funder', namePart);
  });

  test('Search for subjects', async ({ page, divaSubject }) => {
    const authority = getFirstDataGroupWithNameInData(divaSubject, 'authority');
    const topic = getFirstDataAtomicValueWithNameInData(authority, 'topic');

    await searchAndExpectResult(page, '/diva-subject', topic);
  });
});

const selectComboboxOption = async (
  scope: Locator | Page,
  comboboxName: string,
  optionName: string,
  filterText = optionName,
) => {
  const combobox = scope.getByRole('combobox', {
    name: comboboxName,
    exact: true,
  });

  await combobox.click();
  const filter = scope
    .getByRole('textbox', { name: /Filtrera alternativ/i })
    .first();
  const hasVisibleFilter = await filter.isVisible().catch(() => false);

  if (hasVisibleFilter) {
    await filter.fill(filterText);
    await filter.press('Enter');
    await expect(combobox).toContainText(optionName);
    return;
  }

  await combobox.fill(filterText);
  await scope
    .getByRole('option', { name: optionName, exact: true })
    .first()
    .waitFor();
  await combobox.press('Enter');
};

const searchAndExpectResult = async (
  page: Page,
  route: string,
  searchText: string,
) => {
  await goToPageAndWaitForHydration(page, route);
  await page.getByRole('searchbox').fill(searchText);
  await expect(page.getByRole('searchbox')).toHaveValue(searchText);

  await page
    .getByRole('button', { name: 'divaClient_SearchButtonText', exact: true })
    .click();

  await expect(page).toHaveURL((url) => {
    const params = url.searchParams;
    return (
      params.get('q') === searchText &&
      params.get('start') === '1' &&
      params.get('rows') === '20'
    );
  });

  await expect(
    page.getByText(searchText, { exact: true }).first(),
  ).toBeVisible();
};
