import {
  APIRequestContext,
  test as base,
  expect,
  Locator,
  type Page,
} from '@playwright/test';
import { createHash } from 'crypto';
import fs from 'fs';
import path from 'path';
import { createDivaOutput } from '../testData/divaOutput';
import type { DataGroup, RecordWrapper } from './coraTypes';
import { getFirstDataAtomicValueWithNameInData, getRecordId } from './coraUtils';

interface CoraData {
  name: string;
  value?: string;
  children?: CoraData[];
  attributes?: { [key: string]: string };
}

interface DeploymentInfo {
  applicationName: string;
  deploymentName: string;
  coraVersion: string;
  applicationVersion: string;
  urls: {
    REST: string;
    appTokenLogin: string;
    passwordLogin: string;
    record: string;
    recordType: string;
    iiif: string;
    [key: string]: string;
  };
  exampleUsers: ExampleUser[];
}

interface ExampleUser {
  name: string;
  text: string;
  type: string;
  loginId: string;
  appToken: string;
}

const { CORA_API_URL, TARGET_URL } = process.env;

interface CustomPage extends Page {
  getByDefinitionTerm: (dtText: string) => Locator;
}

interface WorkerFixtures {
  authtoken: string;
  divaOutputFactory: (xmlFile: string) => Promise<DataGroup>;
}

interface Fixtures {
  page: CustomPage;
  divaOutput: DataGroup;
  divaOutputReportLinkedData: DataGroup;
  divaOutputJournalArticleLinkedData: DataGroup;
  divaOutputDegreeProjectLinkedData: DataGroup;
  divaOutputDoctoralThesisCompilationLinkedData: DataGroup;
  divaOutputWithBinary: DataGroup;
  divaPublisher: DataGroup;
  divaProject: DataGroup;
  divaJournal: DataGroup;
  divaSeries: DataGroup;
  divaPerson: DataGroup;
  divaCourse: DataGroup;
  divaLocalLabel: DataGroup;
  divaProgramme: DataGroup;
  divaOrganisation: DataGroup;
  divaFunder: DataGroup;
  divaSubject: DataGroup;
}

export const getByDefinitionTerm = (parent: Page | Locator, dtText: string) => {
  return parent.locator(
    `xpath=.//dt[.='${dtText}']/following-sibling::dd[preceding-sibling::dt[1][.='${dtText}']]`,
  );
};

export const selectComboboxOption = async (
  scope: Locator,
  comboboxName: string,
  optionName: string,
  filterText = optionName,
) => {
  const combobox = scope.getByRole('combobox', {
    name: comboboxName,
    exact: true,
  });

  await combobox.click();
  const filter = scope.getByRole('textbox', { name: /Filtrera alternativ/i });
  await filter.fill(filterText);
  await filter.press('Enter');
  await expect(combobox).toContainText(optionName);
};

export const test = base.extend<Fixtures, WorkerFixtures>({
  page: async ({ page, context }, use) => {
    const domain = new URL(TARGET_URL!).hostname;
    await context.addCookies([
      {
        name: 'userPreferences',
        value: base64Encode('{"language":"cimode"}'),
        domain,
        path: '/',
        httpOnly: false,
        secure: false,
        sameSite: 'Lax',
      },
    ]);
    await use(
      Object.assign(page, {
        getByDefinitionTerm: (dtText: string) =>
          getByDefinitionTerm(page, dtText),
      }),
    );
  },

  authtoken: [
    // Playwright requires fixture parameters to be destructured.
    // eslint-disable-next-line no-empty-pattern
    async ({ }, use) => {
      const deploymentInfoRes = await fetch(`${CORA_API_URL}/`, {
        headers: {
          Accept: 'application/vnd.cora.deploymentInfo+json',
        },
      });
      const deploymentInfo = (await deploymentInfoRes.json()) as DeploymentInfo;
      const playwrightUser = deploymentInfo.exampleUsers.find(
        (user) => user.loginId === 'divaAdmin@cora.epc.ub.uu.se',
      );

      if (!playwrightUser) {
        throw new Error(`Playwright user not found in deployment info.`);
      }

      const loginResponse = await fetch(deploymentInfo.urls.appTokenLogin, {
        method: 'POST',
        body: `${playwrightUser.loginId}\n${playwrightUser.appToken}`,
        headers: {
          'Content-Type': 'application/vnd.cora.login',
        },
      });
      const { authentication } = await loginResponse.json();
      const token = getFirstDataAtomicValueWithNameInData(
        authentication.data,
        'token',
      );

      await use(token);

      // Clean up: delete the token
      await fetch(authentication.actionLinks.delete.url, {
        method: 'DELETE',
        headers: { Authtoken: token },
      });
    },
    { scope: 'worker' },
  ],

  divaOutput: async ({ request, authtoken }, use) => {
    const response = await request.post(`${CORA_API_URL}/record/diva-output`, {
      data: createDivaOutput(),
      headers: {
        Accept: 'application/vnd.cora.record+json',
        'Content-Type': 'application/vnd.cora.recordGroup+json',
        Authtoken: authtoken,
      },
    });

    if (!response.ok()) {
      throw new Error(`Failed to create diva output: ${await response.text()}`);
    }

    const responseBody = await response.json();

    await use(responseBody.record.data);

    await request.delete(responseBody.record.actionLinks.delete.url, {
      headers: { Authtoken: authtoken },
    });
  },

  divaOutputFactory: [
    async ({ playwright, authtoken }, use) => {
      const request = await playwright.request.newContext();
      const deleteUrls: string[] = [];

      const createDivaOutputRecord = async (xmlFile: string) => {
        const xml = fs.readFileSync(
          path.join(__dirname, `../testData/validationTypes/${xmlFile}`),
          'utf-8',
        );

        const response = await request.post(
          `${CORA_API_URL}/record/diva-output`,
          {
            data: xml,
            headers: {
              Accept: 'application/vnd.cora.record+json',
              'Content-Type': 'application/vnd.cora.recordgroup+xml',
              Authtoken: authtoken,
            },
          },
        );

        if (!response.ok()) {
          throw new Error(
            `Failed to create diva output: ${await response.text()}`,
          );
        }

        const responseBody: RecordWrapper = await response.json();
        deleteUrls.push(responseBody.record.actionLinks.delete.url);
        return responseBody.record.data;
      };

      const failures: string[] = [];
      try {
        await use(createDivaOutputRecord);
      } finally {
        try {
          for (const url of deleteUrls) {
            const response = await request.delete(url, {
              headers: { Authtoken: authtoken },
            });
            if (!response.ok()) {
              failures.push(
                `${url}: ${response.status()} ${await response.text()}`,
              );
            }
          }
        } finally {
          await request.dispose();
        }
      }
      if (failures.length > 0) {
        throw new Error(
          `Failed to delete diva outputs:\n${failures.join('\n')}`,
        );
      }
    },
    { scope: 'worker' },
  ],

  divaOutputReportLinkedData: async ({ request, authtoken }, use) => {
    // Set up
    const { id: publisherId, delete: deletePublisher } =
      await createRecordFromXML(
        request,
        '../testData/publisher.xml',
        'diva-publisher',
        authtoken,
      );

    const { id: subjectId, delete: deleteSubject } = await createRecordFromXML(
      request,
      '../testData/subject.xml',
      'diva-subject',
      authtoken,
    );

    const { id: localLabelId, delete: deleteLocalLabel } =
      await createRecordFromXML(
        request,
        '../testData/localLabel.xml',
        'diva-localLabel',
        authtoken,
      );
    const { id: organisationId, delete: deleteOrganisation } =
      await createRecordFromXML(
        request,
        '../testData/organisation.xml',
        'diva-organisation',
        authtoken,
      );
    const { id: personId, delete: deletePerson } = await createRecordFromXML(
      request,
      '../testData/person.xml',
      'diva-person',
      authtoken,
    );

    const { id: seriesId, delete: deleteSeries } = await createRecordFromXML(
      request,
      '../testData/series.xml',
      'diva-series',
      authtoken,
    );

    const { id: projectId, delete: deleteProject } = await createRecordFromXML(
      request,
      '../testData/project.xml',
      'diva-project',
      authtoken,
    );

    const { id: funderId, delete: deleteFunder } = await createRecordFromXML(
      request,
      '../testData/funder.xml',
      'diva-funder',
      authtoken,
    );

    const { id: outputId, delete: deleteOutput } = await createRecordFromXML(
      request,
      '../testData/validationTypes/publication_report-related.xml',
      'diva-output',
      authtoken,
    );

    const xml = fs.readFileSync(
      path.join(
        __dirname,
        '../testData/validationTypes/publication_report-linkedData.xml',
      ),
      'utf-8',
    );

    const updatedXML = xml
      .replaceAll('{{LINKED_PUBLISHER_ID}}', publisherId)
      .replaceAll('{{LINKED_SUBJECT_ID}}', subjectId)
      .replaceAll('{{LINKED_LOCAL_LABEL_ID}}', localLabelId)
      .replaceAll('{{LINKED_SERIES_ID}}', seriesId)
      .replaceAll('{{LINKED_PROJECT_ID}}', projectId)
      .replaceAll('{{LINKED_ORGANISATION_ID}}', organisationId)
      .replaceAll('{{LINKED_PERSON_ID}}', personId)
      .replaceAll('{{LINKED_OUTPUT_ID}}', outputId)
      .replaceAll('{{LINKED_FUNDER_ID}}', funderId);

    const response = await request.post(`${CORA_API_URL}/record/diva-output`, {
      data: updatedXML,
      headers: {
        Accept: 'application/vnd.cora.record+json',
        'Content-Type': 'application/vnd.cora.recordgroup+xml',
        Authtoken: authtoken,
      },
    });

    if (!response.ok()) {
      throw new Error(`Failed to create diva output: ${await response.text()}`);
    }

    const responseBody = await response.json();

    // Run test
    await use(responseBody.record.data);

    // Clean up
    await request.delete(responseBody.record.actionLinks.delete.url, {
      headers: { Authtoken: authtoken },
    });
    await deletePublisher();
    await deleteSubject();
    await deleteLocalLabel();
    await deleteSeries();
    await deleteProject();
    await deleteOrganisation();
    await deletePerson();
    await deleteFunder();
    await deleteOutput();
  },

  divaOutputJournalArticleLinkedData: async ({ request, authtoken }, use) => {
    // Set up
    const { id: journalId, delete: deleteJournal } = await createRecordFromXML(
      request,
      '../testData/journal.xml',
      'diva-journal',
      authtoken,
      {
        '{{RANDOM_PISSN}}': `1234-4790`,
        '{{RANDOM_EISSN}}': `1234-4791`,
      },
    );

    const xml = fs.readFileSync(
      path.join(
        __dirname,
        '../testData/validationTypes/publication_journal-article-linkedData.xml',
      ),
      'utf-8',
    );

    const updatedXML = xml.replaceAll('{{LINKED_JOURNAL_ID}}', journalId);

    const response = await request.post(`${CORA_API_URL}/record/diva-output`, {
      data: updatedXML,
      headers: {
        Accept: 'application/vnd.cora.record+json',
        'Content-Type': 'application/vnd.cora.recordgroup+xml',
        Authtoken: authtoken,
      },
    });

    if (!response.ok()) {
      throw new Error(`Failed to create diva output: ${await response.text()}`);
    }

    const responseBody = await response.json();

    // Run test
    await use(responseBody.record.data);

    // Clean up
    await request.delete(responseBody.record.actionLinks.delete.url, {
      headers: { Authtoken: authtoken },
    });
    await deleteJournal();
  },

  divaOutputDegreeProjectLinkedData: async ({ request, authtoken }, use) => {
    // Set up
    const { id: courseId, delete: deleteCourse } = await createRecordFromXML(
      request,
      '../testData/course.xml',
      'diva-course',
      authtoken,
    );

    const { id: programmeId, delete: deleteProgramme } =
      await createRecordFromXML(
        request,
        '../testData/programme.xml',
        'diva-programme',
        authtoken,
      );

    const xml = fs.readFileSync(
      path.join(
        __dirname,
        '../testData/validationTypes/diva_degree-project-linkedData.xml',
      ),
      'utf-8',
    );

    const updatedXML = xml
      .replaceAll('{{LINKED_COURSE_ID}}', courseId)
      .replaceAll('{{LINKED_PROGRAMME_ID}}', programmeId);

    const response = await request.post(`${CORA_API_URL}/record/diva-output`, {
      data: updatedXML,
      headers: {
        Accept: 'application/vnd.cora.record+json',
        'Content-Type': 'application/vnd.cora.recordgroup+xml',
        Authtoken: authtoken,
      },
    });

    if (!response.ok()) {
      throw new Error(`Failed to create diva output: ${await response.text()}`);
    }

    const responseBody = await response.json();

    // Run test
    await use(responseBody.record.data);

    // Clean up
    await request.delete(responseBody.record.actionLinks.delete.url, {
      headers: { Authtoken: authtoken },
    });
    await deleteCourse();
    await deleteProgramme();
  },

  divaOutputWithBinary: async ({ request, authtoken }, use) => {

    // Set up
    const xml = fs.readFileSync(
      path.join(
        __dirname,
        '../testData/validationTypes/publication_report-binary.xml',
      ),
      'utf-8',
    );


    const response = await request.post(`${CORA_API_URL}/record/diva-output`, {
      data: xml,
      headers: {
        Accept: 'application/vnd.cora.record+json',
        'Content-Type': 'application/vnd.cora.recordgroup+xml',
        Authtoken: authtoken,
      },
    });

    if (!response.ok()) {
      throw new Error(`Failed to create diva output: ${await response.text()}`);
    }

    const responseBody = await response.json();


    const fileSize = fs.statSync(path.join(__dirname, '../assets/dog.jpg')).size.toString();
    const checkSum = createHash('sha512')
      .update(fs.readFileSync(path.join(__dirname, '../assets/dog.jpg')))
      .digest('hex');

    const { id: binaryId, responseBody: binaryResponse } = await createRecordFromXML(
      request,
      '../testData/binary.xml',
      'binary',
      authtoken,
      {
        '{{HOST_RECORD_ID}}': getRecordId(responseBody.record.data),
        '{{EXPECTED_FILE_SIZE}}': fileSize,
        '{{EXPECTED_CHECKSUM}}': checkSum,
      },
    );
    const uploadResponse = await request.post(binaryResponse.record.actionLinks.upload.url, {
      headers: { Authtoken: authtoken },
      multipart: {
        file: {
          name: 'dog.jpg',
          mimeType: 'image/jpeg',
          buffer: fs.readFileSync(path.join(__dirname, '../assets/dog.jpg')),
        },
      },
    });
    if (!uploadResponse.ok()) {
      throw new Error(`Failed to upload binary: ${await uploadResponse.text()}`);
    }

    const updatedRecord: DataGroup = structuredClone(responseBody.record.data);
    updatedRecord.children.push({
      name: 'attachments',
      children: [
        {
          name: 'attachment',
          attributes: { label: 'fullText' },
          repeatId: '0',
          children: [
            {
              name: 'file',
              children: [
                { name: 'linkedRecordType', value: 'binary' },
                { name: 'linkedRecordId', value: binaryId },
              ],
            },
            { name: 'displayLabel', value: 'Fulltext displayLabel' },
            { name: 'digitized', value: 'true' },
            { name: 'printReadyFile', value: 'true' },
          ],
        },
        { name: 'reviewed', value: 'true' },
      ],
    });

    const updateResponse = await request.post(`${CORA_API_URL}/record/diva-output/${getRecordId(responseBody.record.data)}`, {
      data: updatedRecord,
      headers: {
        Accept: 'application/vnd.cora.record+json',
        'Content-Type': 'application/vnd.cora.recordgroup+json',
        Authtoken: authtoken,
      },
    });

    if (!updateResponse.ok()) {
      throw new Error(`Failed to create diva output: ${await updateResponse.text()}`);
    }

    const updateResponseBody = await updateResponse.json();

    // Run test
    await use(updateResponseBody.record.data);
    // Clean up
    const updatedRecordWithoutAttachments: DataGroup = structuredClone(updateResponseBody.record.data);
    updatedRecordWithoutAttachments.children = updatedRecordWithoutAttachments.children.filter(
      (child) => child.name !== 'attachments',
    );
    const deleteAttachmentResponse = await request.post(`${CORA_API_URL}/record/diva-output/${getRecordId(responseBody.record.data)}`, {
      data: updatedRecordWithoutAttachments,
      headers: {
        Accept: 'application/vnd.cora.record+json',
        'Content-Type': 'application/vnd.cora.recordgroup+json',
        Authtoken: authtoken,
      },
    });
    if (!deleteAttachmentResponse.ok()) {
      throw new Error(`Failed to delete diva output: ${await deleteAttachmentResponse.text()}`);
    }

    const deleteResponseBody = await deleteAttachmentResponse.json();
    console.log('Cleaning up diva output...', JSON.stringify(deleteResponseBody.record.data, null, 2));
    await request.delete(`${CORA_API_URL}/record/binary/${binaryId}`, {
      headers: { Authtoken: authtoken },
    });
    await request.delete(`${CORA_API_URL}/record/diva-output/${getRecordId(responseBody.record.data)}`, {
      headers: {
        Authtoken: authtoken,
      },
    });
  },

  divaOutputDoctoralThesisCompilationLinkedData: async (
    { request, authtoken },
    use,
  ) => {
    // Set up
    const { id: OutputId, delete: deleteOutput } = await createRecordFromXML(
      request,
      '../testData/validationTypes/publication_report-related.xml',
      'diva-output',
      authtoken,
    );

    const xml = fs.readFileSync(
      path.join(
        __dirname,
        '../testData/validationTypes/publication_doctoral-thesis-compilation-linkedData.xml',
      ),
      'utf-8',
    );

    const updatedXML = xml.replaceAll('{{LINKED_OUTPUT_ID}}', OutputId);

    const response = await request.post(`${CORA_API_URL}/record/diva-output`, {
      data: updatedXML,
      headers: {
        Accept: 'application/vnd.cora.record+json',
        'Content-Type': 'application/vnd.cora.recordgroup+xml',
        Authtoken: authtoken,
      },
    });

    if (!response.ok()) {
      throw new Error(`Failed to create diva output: ${await response.text()}`);
    }

    const responseBody = await response.json();

    // Run test
    await use(responseBody.record.data);

    // Clean up
    await request.delete(responseBody.record.actionLinks.delete.url, {
      headers: { Authtoken: authtoken },
    });
    await deleteOutput();
  },

  divaPublisher: async ({ request, authtoken }, use) => {
    const { responseBody, delete: deletePublisher } = await createRecordFromXML(
      request,
      '../testData/publisher.xml',
      'diva-publisher',
      authtoken,
    );

    await use(responseBody.record.data);
    await deletePublisher();
  },

  divaProject: async ({ request, authtoken }, use) => {
    const { responseBody, delete: deleteProject } = await createRecordFromXML(
      request,
      '../testData/project.xml',
      'diva-project',
      authtoken,
    );

    await use(responseBody.record.data);
    await deleteProject();
  },

  divaJournal: async ({ request, authtoken }, use) => {
    const suffix = `${Date.now()}`.slice(-4);
    const { responseBody, delete: deleteJournal } = await createRecordFromXML(
      request,
      '../testData/journal.xml',
      'diva-journal',
      authtoken,
      {
        '{{RANDOM_PISSN}}': `1234-${suffix}`,
        '{{RANDOM_EISSN}}': `1235-${suffix}`,
      },
    );

    await use(responseBody.record.data);
    await deleteJournal();
  },

  divaSeries: async ({ request, authtoken }, use) => {
    const { responseBody, delete: deleteSeries } = await createRecordFromXML(
      request,
      '../testData/series.xml',
      'diva-series',
      authtoken,
    );

    await use(responseBody.record.data);
    await deleteSeries();
  },

  divaPerson: async ({ request, authtoken }, use) => {
    const { responseBody, delete: deletePerson } = await createRecordFromXML(
      request,
      '../testData/person.xml',
      'diva-person',
      authtoken,
    );

    await use(responseBody.record.data);
    await deletePerson();
  },

  divaCourse: async ({ request, authtoken }, use) => {
    const { responseBody, delete: deleteCourse } = await createRecordFromXML(
      request,
      '../testData/course.xml',
      'diva-course',
      authtoken,
    );

    await use(responseBody.record.data);
    await deleteCourse();
  },

  divaLocalLabel: async ({ request, authtoken }, use) => {
    const { responseBody, delete: deleteLocalLabel } =
      await createRecordFromXML(
        request,
        '../testData/localLabel.xml',
        'diva-localLabel',
        authtoken,
      );

    await use(responseBody.record.data);
    await deleteLocalLabel();
  },

  divaProgramme: async ({ request, authtoken }, use) => {
    const { responseBody, delete: deleteProgramme } = await createRecordFromXML(
      request,
      '../testData/programme.xml',
      'diva-programme',
      authtoken,
    );

    await use(responseBody.record.data);
    await deleteProgramme();
  },

  divaOrganisation: async ({ request, authtoken }, use) => {
    const { responseBody, delete: deleteOrganisation } =
      await createRecordFromXML(
        request,
        '../testData/organisation.xml',
        'diva-organisation',
        authtoken,
      );

    await use(responseBody.record.data);
    await deleteOrganisation();
  },

  divaFunder: async ({ request, authtoken }, use) => {
    const { responseBody, delete: deleteFunder } = await createRecordFromXML(
      request,
      '../testData/funder.xml',
      'diva-funder',
      authtoken,
    );

    await use(responseBody.record.data);
    await deleteFunder();
  },

  divaSubject: async ({ request, authtoken }, use) => {
    const { responseBody, delete: deleteSubject } = await createRecordFromXML(
      request,
      '../testData/subject.xml',
      'diva-subject',
      authtoken,
    );

    await use(responseBody.record.data);
    await deleteSubject();
  },

  // divaOldRecord
});

async function createRecordFromXML(
  request: APIRequestContext,
  xmlPath: string,
  recordType: string,
  authtoken: string,
  tokens: Record<string, string> = {},
) {
  let xml = fs.readFileSync(path.join(__dirname, xmlPath), 'utf-8');
  for (const [key, value] of Object.entries(tokens)) {
    xml = xml.replaceAll(key, value);
  }
  const response = await request.post(`${CORA_API_URL}/record/${recordType}`, {
    data: xml,
    headers: {
      Accept: 'application/vnd.cora.record+json',
      'Content-Type': 'application/vnd.cora.recordgroup+xml',
      Authtoken: authtoken,
    },
  });

  const responseBody = await response.json();

  const id = responseBody.record.data.children
    .find((c: CoraData) => c.name === 'recordInfo')
    ?.children.find((c: CoraData) => c.name === 'id')?.value;

  if (!response.ok()) {
    throw new Error(`Failed to create diva ${recordType}`);
  }

  return {
    id,
    responseBody,
    delete: () =>
      request.delete(responseBody.record.actionLinks.delete.url, {
        headers: { Authtoken: authtoken },
      }),
    ...(responseBody.record.actionLinks.upload.url && {
      upload: () =>
        request.post(responseBody.record.actionLinks.upload.url, {
          headers: { Authtoken: authtoken },
        }),
    }),
  };
}
const base64Encode = (str: string) => {
  return Buffer.from(str).toString('base64');
};
