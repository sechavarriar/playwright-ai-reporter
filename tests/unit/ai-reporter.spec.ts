import fs from 'fs';
import { test, expect } from '@playwright/test';
import { TestCase, TestResult, TestStep } from '@playwright/test/reporter';
import AIReporter from '../../reporters/AIReporter';
import { createProvider } from '../../src/ai/providerFactory';

type Run = { status?: TestResult['status']; expectedStatus?: TestCase['expectedStatus']; retry?: number; retries?: number; attachments?: TestResult['attachments']; steps?: TestResult['steps'] };

// Runs the reporter with one test result and a fake AI, and returns what the AI received and the report
async function report(outputFile: string, run: Run, answer: () => Promise<string> = async () => 'The diagnosis') {
  const received: string[] = [];
  const provider = {
    analyze: async (context: string) => {
      received.push(context);
      return answer();
    },
  };
  const reporter = new AIReporter({ outputFile, provider });
  const testCase = { title: 'a test', expectedStatus: run.expectedStatus ?? 'passed', retries: run.retries ?? 0 } as TestCase;
  const result = {
    status: run.status ?? 'failed',
    retry: run.retry ?? 0,
    attachments: run.attachments ?? [],
    steps: run.steps ?? [],
    error: { message: 'The error message' },
  } as TestResult;

  reporter.onTestEnd(testCase, result);
  await reporter.onEnd();
  return { received, file: fs.existsSync(outputFile) ? fs.readFileSync(outputFile, 'utf-8') : null };
}

test.describe('AI reporter', () => {
  // The reporter prints the diagnosis; here it would look like a real failure in the log
  const log = console.log;
  test.beforeEach(() => {
    console.log = () => {};
  });
  test.afterEach(() => {
    console.log = log;
  });

  for (const status of ['failed', 'timedOut'] as const) {
    test(`writes a diagnosis when a test ends as ${status}`, async ({}, testInfo) => {
      const { received, file } = await report(testInfo.outputPath('diagnosis.md'), { status });
      expect(received).toHaveLength(1);
      expect(file).toContain('a test');
      expect(file).toContain('The diagnosis');
    });
  }

  test('does not call the AI when a test passes', async ({}, testInfo) => {
    const { received, file } = await report(testInfo.outputPath('diagnosis.md'), { status: 'passed' });
    expect(received).toHaveLength(0);
    expect(file).toBeNull();
  });

  test('does not call the AI when the failure is expected', async ({}, testInfo) => {
    const { received } = await report(testInfo.outputPath('diagnosis.md'), { expectedStatus: 'failed' });
    expect(received).toHaveLength(0);
  });

  test('analyzes only the last attempt of a test with retries', async ({}, testInfo) => {
    const first = await report(testInfo.outputPath('first.md'), { retries: 1, retry: 0 });
    const last = await report(testInfo.outputPath('last.md'), { retries: 1, retry: 1 });
    expect(first.received).toHaveLength(0);
    expect(last.received).toHaveLength(1);
  });

  test('sends the context that Playwright saved, with the page and the test source', async ({}, testInfo) => {
    const attachments = [{ name: 'error-context', contentType: 'text/markdown', body: Buffer.from('The page and the source') }];
    const { received } = await report(testInfo.outputPath('diagnosis.md'), { attachments });
    expect(received).toEqual(['The page and the source']);
  });

  test('sends the error message when Playwright saved no context', async ({}, testInfo) => {
    const { received } = await report(testInfo.outputPath('diagnosis.md'), {});
    expect(received[0]).toContain('The error message');
  });

  test('sends the steps of the test, without what is typed in credential fields', async ({}, testInfo) => {
    const step = (title: string, subtitle: string) => ({ title, subtitle, category: 'pw:api', steps: [] }) as unknown as TestStep;
    const steps = [step('Fill "my-password"', "locator('#password')"), step('Fill "Doe"', "locator('#lastName')")];
    const { received } = await report(testInfo.outputPath('diagnosis.md'), { steps });
    expect(received[0]).toContain('Fill "Doe" in locator(\'#lastName\')');
    expect(received[0]).toContain('Fill "***" in locator(\'#password\')');
    expect(received[0]).not.toContain('my-password');
  });

  test('says in the report when the AI fails, without breaking the run', async ({}, testInfo) => {
    const { file } = await report(testInfo.outputPath('diagnosis.md'), {}, async () => {
      throw new Error('model_not_found in org_abc123');
    });
    expect(file).toContain('The AI could not analyze this failure: model_not_found in org_***');
  });

  test('analyzes only the first failures when many tests fail', async ({}, testInfo) => {
    let calls = 0;
    const outputFile = testInfo.outputPath('diagnosis.md');
    const reporter = new AIReporter({ outputFile, maxFailures: 2, provider: { analyze: async () => `Answer ${++calls}` } });
    const testCase = { title: 'a test', expectedStatus: 'passed', retries: 0 } as TestCase;
    for (let i = 0; i < 5; i++) reporter.onTestEnd(testCase, { status: 'failed', retry: 0, attachments: [], steps: [] } as unknown as TestResult);
    await reporter.onEnd();
    expect(calls).toBe(2);
    expect(fs.readFileSync(outputFile, 'utf-8')).toContain('3 more failure(s) were not analyzed');
  });

  test('rejects an unknown provider instead of using another one', async () => {
    const previous = process.env.AI_PROVIDER;
    process.env.AI_PROVIDER = 'unknown';
    try {
      expect(() => createProvider()).toThrow('Unknown AI_PROVIDER "unknown"');
    } finally {
      if (previous === undefined) delete process.env.AI_PROVIDER;
      else process.env.AI_PROVIDER = previous;
    }
  });
});
