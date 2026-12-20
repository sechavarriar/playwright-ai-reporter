import fs from 'fs';
import path from 'path';
import { Reporter, TestCase, TestResult } from '@playwright/test/reporter';
import 'dotenv/config';
import { AIProvider } from '../src/ai/AIProvider.interface';
import { createProvider, providerName } from '../src/ai/providerFactory';
import { buildErrorContext } from './errorContext';

type Options = {
  outputFile?: string;
  // When many tests fail at once the cause is usually the same, so only the first ones are analyzed
  maxFailures?: number;
  // Replaces the AI service, for the unit tests
  provider?: AIProvider;
};

export default class AIReporter implements Reporter {
  private outputFile: string;
  private maxFailures: number;
  private provider?: AIProvider;
  private failures: { title: string; context: string }[] = [];

  constructor(options: Options = {}) {
    this.outputFile = options.outputFile ?? path.join('test-results', 'ai-diagnosis.md');
    this.maxFailures = options.maxFailures ?? 10;
    this.provider = options.provider;
  }

  // Playwright does not wait here, so the failure is only kept; it is analyzed in onEnd
  onTestEnd(test: TestCase, result: TestResult): void {
    const failed = result.status === 'failed' || result.status === 'timedOut';
    const expected = result.status === test.expectedStatus;
    const willRetry = result.retry < test.retries;
    if (!failed || expected || willRetry) return;

    this.failures.push({ title: test.title, context: buildErrorContext(result) });
  }

  async onEnd(): Promise<void> {
    if (this.failures.length === 0) return;

    const analyzed = this.failures.slice(0, this.maxFailures);
    console.log(`\n🤖 Analyzing ${analyzed.length} of ${this.failures.length} failure(s) with ${providerName()}...\n`);

    const lines = ['# AI diagnosis', ''];
    // One at a time: the free plans limit the tokens per minute
    for (const { title, context } of analyzed) lines.push(`## ❌ ${title}`, '', await this.analyze(context), '');
    const skipped = this.failures.length - analyzed.length;
    if (skipped > 0) lines.push(`${skipped} more failure(s) were not analyzed.`, '');

    const report = lines.join('\n');
    fs.mkdirSync(path.dirname(this.outputFile), { recursive: true });
    fs.writeFileSync(this.outputFile, report, 'utf-8');
    console.log(`${report}\n📄 Saved in ${this.outputFile}\n`);
  }

  // A problem with the AI never hides the test failure or stops the run, but it is written in the report
  private async analyze(context: string): Promise<string> {
    try {
      this.provider ??= createProvider();
      return await this.provider.analyze(context);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      // The services put the account id in some messages, and this report can be public
      return `⚠️ The AI could not analyze this failure: ${message.replace(/\borg[-_]\w+/g, 'org_***')}`;
    }
  }
}
