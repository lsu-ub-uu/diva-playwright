import { getRecordId } from '../util/coraUtils';
import { test as base } from '../util/fixtures';

export const test = base.extend<
  object,
  {
    divaOutputIds: {
      report: string;
      degreeProject: string;
      artisticWorkOriginalCreativeWork: string;
    };
  }
>({
  page: async ({ page, context }, use) => {
    await context.addCookies([
      {
        name: 'userPreferences',
        value: Buffer.from('{"language":"en"}').toString('base64'),
        domain: new URL(process.env.TARGET_URL!).hostname,
        path: '/',
      },
    ]);

    await use(page);
  },

  divaOutputIds: [
    async ({ divaOutputFactory }, use) => {
      const report = await divaOutputFactory('publication_report.xml');
      const degreeProject = await divaOutputFactory('diva_degree-project.xml');
      const artisticWorkOriginalCreativeWork = await divaOutputFactory(
        'artistic-work_original-creative-work.xml',
      );
      await use({
        report: getRecordId(report),
        degreeProject: getRecordId(degreeProject),
        artisticWorkOriginalCreativeWork: getRecordId(
          artisticWorkOriginalCreativeWork,
        ),
      });
    },
    { scope: 'worker' },
  ],
});
