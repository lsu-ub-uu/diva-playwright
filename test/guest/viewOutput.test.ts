import { expect } from '@playwright/test';
import { createUrl } from '../util/createUrl';
import { getRecordId } from '../util/coraUtils';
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

      await expect(page.getByDefinitionTerm('Copyright date'), {
        message: 'Shows copyright date',
      }).toHaveText('2022-05-16');

      await expect(page.getByDefinitionTerm('Other date  (online)'), {
        message: 'Shows other date (online)',
      }).toHaveText('2025-02-14');

      await expect(page.getByDefinitionTerm('Publication'), {
        message: 'Shows publisher',
      }).toHaveText('Example Corp (Other Corp), Example City');

      await expect(page.getByDefinitionTerm('Content type'), {
        message: 'Shows content type',
      }).toHaveText('Peer-reviewed');

      await expect(page.getByDefinitionTerm('Abstract (English)'), {
        message: 'Shows abstract',
      }).toHaveText('A short description of the report.');

      await expect(page.getByDefinitionTerm('Number of pages'), {
        message: 'Shows number of pages',
      }).toHaveText('1 page');

      await expect(page.getByDefinitionTerm('Note'), {
        message: 'Shows external note',
      }).toHaveText('test note');
    });

    test('shows grouped data', async ({ page }) => {
      const projects = page.getByRole('region', {
        name: 'Projects',
        exact: true,
      });
      await expect(getByDefinitionTerm(projects, 'Title'), {
        message: 'Shows project title',
      }).toHaveText('Example Project Title: Example Project Subtitle');

      await expect(getByDefinitionTerm(projects, 'Project ID'), {
        message: 'Shows project ID',
      }).toHaveText('example-project');

      await expect(page.getByDefinitionTerm('Funder (free text)'), {
        message: 'Shows funder (free text)',
      }).toHaveText('Example Funder');
      const researchData = page.getByRole('region', {
        name: 'Research data',
        exact: true,
      });

      await expect(researchData.getByRole('heading', { level: 2 })).toHaveText(
        'Research data',
      );
      await expect(getByDefinitionTerm(researchData, 'Title')).toHaveText(
        'Example Research Data Title: Example Research Data Subtitle',
      );
      await expect(getByDefinitionTerm(researchData, 'DOI')).toHaveText(
        '10.1234/example-research-data',
      );
      await expect(
        getByDefinitionTerm(researchData, 'URL').getByRole('link', {
          name: 'Test url',
          exact: true,
        }),
      ).toHaveAttribute('href', 'https://www.test.se');

      const series = page.getByRole('region', { name: 'Series', exact: true });
      await expect(series.getByRole('heading', { level: 2 })).toHaveText(
        'Series',
      );
      await expect(getByDefinitionTerm(series, 'Title')).toHaveText(
        'Example Series Title: Example Series Subtitle',
      );
      await expect(getByDefinitionTerm(series, 'EISSN')).toHaveText(
        '1234-5678',
      );
      await expect(getByDefinitionTerm(series, 'PISSN')).toHaveText(
        '1234-5678',
      );
      await expect(getByDefinitionTerm(series, 'Part number')).toHaveText('1');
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
      await expect(getByDefinitionTerm(page, 'Number of creators')).toHaveText(
        '2',
      );
      /* TODO:
       *   name type:{personal}
       *       person
       *       namePart type:{date}
       *       nameIdentifier type:{orcid}
       *       nameIdentifier type:{localId}
       */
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
      await expect(getByDefinitionTerm(aside, 'Order link'), {
        message: 'Shows order link',
      }).toHaveText('Test order url');
      await expect(getByDefinitionTerm(aside, 'URL'), {
        message: 'Shows link',
      }).toHaveText('Test url');

      await expect(getByDefinitionTerm(aside, 'Access condition'), {
        message: 'Shows access condition',
      }).toHaveText('Open access');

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

    test('shows linkes to searches', async ({ page }) => {
      const aside = page.getByRole('complementary');
      await expect(
        page.getByRole('heading', { name: 'National subject category (SSIF)' }),
        { message: 'Shows SSIF heading' },
      ).toBeVisible();
      const ssifLink = page
        .getByRole('list', { name: 'National subject category (SSIF)' })
        .getByRole('link', { name: 'Natural sciences' });
      await expect(ssifLink, { message: 'Shows SSIF link' }).toBeVisible();
      await expect(ssifLink).toHaveAttribute(
        'href',
        createUrl('/diva-output?ssifSearchTerm=1'),
      );

      await expect(aside.getByRole('heading', { name: 'Keywords', level: 2 }), {
        message: 'Shows keywords',
      }).toBeVisible();
      const keywordsList = aside.getByRole('list', { name: 'Keywords' });
      const exampleTopicLink = keywordsList.getByRole('link', {
        name: 'Example topic',
      });
      await expect(exampleTopicLink, {
        message: 'Shows Example topic keyword link',
      }).toBeVisible();
      await expect(exampleTopicLink).toHaveAttribute(
        'href',
        createUrl('/diva-output?keywordsSearchTerm=Example topic'),
      );
      const otherTopicLink = keywordsList.getByRole('link', {
        name: 'Other topic',
      });
      await expect(otherTopicLink, {
        message: 'Shows Other topic keyword link',
      }).toBeVisible();
      await expect(otherTopicLink).toHaveAttribute(
        'href',
        createUrl('/diva-output?keywordsSearchTerm=Other topic'),
      );
      await expect(
        aside.getByRole('heading', {
          name: 'National subject category (SSIF)',
        }),
        { message: 'Shows Sustainable Development heading' },
      ).toBeVisible();
      const sustainableDevelopmentLink = aside
        .getByRole('list', { name: 'Sustainable Development' })
        .getByRole('link', { name: '1. No poverty' });
      await expect(sustainableDevelopmentLink, {
        message: 'Shows Sustainable Development goal link',
      }).toBeVisible();
      await expect(sustainableDevelopmentLink).toHaveAttribute(
        'href',
        createUrl('/diva-output?sdgSearchTerm=sdg1'),
      );
    });

    test('shows report with fulltext binary', async ({ page, divaOutputWithBinary }) => {
      test.setTimeout(60_000);
      await page.goto(
        createUrl(`/diva-output/${getRecordId(divaOutputWithBinary)}`),
      );

      await expect.poll(async () => {
        await page.reload();
        return page.getByRole('img').first().isVisible();
      }, { timeout: 30_000 }).toBe(true);

      const attachment = page.getByRole('listitem').filter({
        has: page.getByRole('heading', { name: 'Full text (1.19 MB)', level: 3 }),
      });
      const thumbnailLink = attachment.getByRole('link', { name: 'File', exact: true });

      await expect.poll(async () => {
        await page.reload();
        return thumbnailLink.isVisible();
      }, { timeout: 30_000 }).toBe(true);

      await expect(thumbnailLink.getByRole('img', { name: 'File' })).toBeVisible();
      await expect(thumbnailLink).toHaveAttribute('href', /\/binary\/[^/]+\/master$/);
      const downloadLink = attachment.getByRole('heading', {
        name: 'Full text (1.19 MB)',
        level: 3,
      }).getByRole('link', { name: 'Full text (1.19 MB)' });
      await expect(downloadLink).toHaveAttribute('href', (await thumbnailLink.getAttribute('href'))!);
      await attachment.getByRole('button', { name: 'Attachment information' }).click();
      await expect(getByDefinitionTerm(attachment, 'File display name')).toHaveText('Fulltext displayLabel');
      await expect(attachment.getByText('JPEG', { exact: true })).toBeVisible();
    });
  });

  test.describe('Degree project', () => {
    test.beforeEach(async ({ page, divaOutputIds }) => {
      await page.goto(createUrl(`/diva-output/${divaOutputIds.degreeProject}`));
    });

    test('shows a degree project', async ({ page }) => {
      await expect(page.getByDefinitionTerm('Academic semester'), {
        message: 'Shows academic semester',
      }).toHaveText('HT 2025');
      await expect(page.getByDefinitionTerm('Degree level'), {
        message: 'Shows degree level',
      }).toHaveText('Degree of Master (Two Years)');
      await expect(page.getByDefinitionTerm('Credits'), {
        message: 'Shows credits',
      }).toHaveText('15 hp');
      await expect(page.getByDefinitionTerm('Credits'), {
        message: 'Shows credits',
      }).toHaveText('15 hp');
      await expect(page.getByDefinitionTerm('External collaboration').first(), {
        message: 'Shows external collaboration',
      }).toHaveText('External Collaboration Name');
      /* 		<identifier type="ror">024mw5h28</identifier> */

      await expect(page.getByDefinitionTerm('Presentation'), {
        message: 'Shows presentation',
      }).toHaveText(
        '2025-10-15 14:30, Rum 101, Example Street 1, Example City, (Adangme),',
      );
      /* , på slutet? */
      /* location tas inte hand om */
    });

    test('shows supervisor and examiner', async ({ page }) => {
      const supervisorTerms = page.getByDefinitionTerm('Supervisor');
      const supervisorViewMoreButton = supervisorTerms.last();
      await supervisorViewMoreButton.click();

      const supervisor = supervisorTerms.first();
      await expect(supervisor, {
        message: 'Shows supervisor',
      }).toContainText('Jane Smith');
      await expect(supervisor, {
        message: 'Shows supervisor location',
      }).toContainText('University of Example');
      await expect(getByDefinitionTerm(supervisor, 'ROR'), {
        message: 'Shows supervisor ROR',
      }).toHaveText('024mw5h28');
      /* TODO:
       *   termsOfAddress
       */

      const examinerTerms = page.getByDefinitionTerm('Examiner');
      const examinerViewMoreButton = examinerTerms.last();
      await examinerViewMoreButton.click();

      const examiner = examinerTerms.first();
      await expect(examiner, {
        message: 'Shows examiner',
      }).toContainText('Jonathan Smith');
      await expect(examiner, {
        message: 'Shows examiner location',
      }).toContainText('University of Example');
      await expect(getByDefinitionTerm(examiner, 'ROR'), {
        message: 'Shows examiner ROR',
      }).toHaveText('024mw5h28');
      /* TODO:
       *   termsOfAddress
       */
    });
  });

  test.describe('Linked data', () => {
    test('shows linked data possible for Degree project', async ({
      page,
      divaOutputDegreeProjectLinkedData,
    }) => {
      await page.goto(
        createUrl(
          `/diva-output/${getRecordId(divaOutputDegreeProjectLinkedData)}`,
        ),
      );

      await expect(page.getByDefinitionTerm('Course/subject'), {
        message: 'Shows linked course',
      }).toHaveText('Egyptology');
      await expect(page.getByDefinitionTerm('Degree programme'), {
        message: 'Shows linked programme',
      }).toHaveText('Archaeology programme');
    });

    test('Shows linked data possible for Report', async ({
      page,
      divaOutputReportLinkedData,
    }) => {
      await page.goto(
        createUrl(`/diva-output/${getRecordId(divaOutputReportLinkedData)}`),
      );
      const personTerms = page.getByDefinitionTerm(
        'Author, editor or other role',
      );
      await expect(
        personTerms.first().getByRole('link', { name: 'Jane Doe' }),
        {
          message: 'Shows linked person',
        },
      ).toBeVisible();

      await expect(
        page.getByDefinitionTerm('Organisation as originator').first(),
        {
          message: 'Shows linked organisation',
        },
      ).toHaveText('Svenska Inlänkade Föreningen');

      await expect(page.getByDefinitionTerm('Publication'), {
        message: 'Shows linked publisher',
      }).toHaveText('My Linked Publisher');

      await expect(
        page.getByRole('heading', { name: 'Subject', exact: true }),
        {
          message: 'Shows linked subject',
        },
      ).toBeVisible();

      const ssifLink = page
        .getByRole('list', { name: 'Subject' })
        .getByRole('link', { name: 'Microbiology' });
      await expect(ssifLink, { message: 'Shows linked subject' }).toBeVisible();
      await expect(ssifLink).toHaveAttribute(
        'href',
        /subjectLinkedRecordIdSearchTerm=diva-subject_\d+$/,
      );

      await expect(page.getByDefinitionTerm('Series'), {
        message: 'Shows linked series',
      }).toHaveText(
        'Lecture Notes in Computer Science: Artificial Intelligence and Bioinformatics',
      );

      await expect(page.getByDefinitionTerm('Project'), {
        message: 'Shows linked projects',
      }).toHaveText(
        'Deep Learning for Time Series Forecasting: The Electric Load Case',
      );

      const localLabelLink = page
        .getByRole('list', { name: 'Local lable' })
        .getByRole('link', { name: 'Extra viktig publikation' });
      await expect(localLabelLink, {
        message: 'Shows linked local label',
      }).toBeVisible();
      await expect(localLabelLink).toHaveAttribute(
        'href',
        /localLabelLinkedRecordIdSearchTerm=diva-localLabel_\d+$/,
      );

      const funderTerms = page.getByDefinitionTerm('Funder');
      await expect(
        funderTerms.first().getByRole('link', { name: 'Vetenskapsrådet' }),
        {
          message: 'Shows linked funder',
        },
      ).toBeVisible();

      const outputTerms = page.getByDefinitionTerm('Related record in DiVA');
      await expect(
        outputTerms
          .first()
          .getByRole('link', { name: 'Linked title: With a linked subtitle' }),
        {
          message: 'Shows linked output',
        },
      ).toBeVisible();
    });

    test('Shows linked data possible for Journal Article', async ({
      page,
      divaOutputJournalArticleLinkedData,
    }) => {
      await page.goto(
        createUrl(
          `/diva-output/${getRecordId(divaOutputJournalArticleLinkedData)}`,
        ),
      );

      const journal = page.getByRole('region', {
        name: 'Journal',
        exact: true,
      });
      await expect(getByDefinitionTerm(journal, 'Title'), {
        message: 'Shows linked journal',
      }).toHaveText("Nature: It's about nature and stuff");
      await expect(getByDefinitionTerm(journal, 'PISSN'), {
        message: 'Shows PISSN',
      }).toHaveText('1234-4790');
      await expect(getByDefinitionTerm(journal, 'EISSN'), {
        message: 'Shows EISSN',
      }).toHaveText('1234-4791');
    });

    test('Shows linked data for Doctoral Thesis Compilation', async ({
      page,
      divaOutputDoctoralThesisCompilationLinkedData,
    }) => {
      await page.goto(
        createUrl(
          `/diva-output/${getRecordId(divaOutputDoctoralThesisCompilationLinkedData)}`,
        ),
      );

      const outputTerms = page.getByDefinitionTerm('Constituent');
      await expect(
        outputTerms
          .first()
          .getByRole('link', { name: 'Linked title: With a linked subtitle' }),
        {
          message: 'Shows constituent',
        },
      ).toBeVisible();
    });
  });

  test.describe('Artistic work: Original creative work', () => {
    test.beforeEach(async ({ page, divaOutputIds }) => {
      await page.goto(
        createUrl(
          `/diva-output/${divaOutputIds.artisticWorkOriginalCreativeWork}`,
        ),
      );
    });

    test('shows an original creative work', async ({ page }) => {
      await expect(page.getByDefinitionTerm('Artistic work'), {
        message: 'Shows an artistic work',
      }).toHaveText('Yes');
      await expect(page.getByDefinitionTerm('Type of resource'), {
        message: 'Shows the type of resource',
      }).toHaveText('Mixed material');
      await expect(page.getByDefinitionTerm('Type'), {
        message: 'Shows the type',
      }).toHaveText('Kleidung');
      await expect(page.getByDefinitionTerm('Material'), {
        message: 'Shows the material',
      }).toHaveText('Wolle');
      await expect(page.getByDefinitionTerm('Technique'), {
        message: 'Shows the technique',
      }).toHaveText('Stricken');
      await expect(page.getByDefinitionTerm('Duration (time)'), {
        message: 'Shows the duration',
      }).toHaveText('12h 32m 20s');
    });
  });
});
