import fs from 'fs';
import { TestResult, TestStep } from '@playwright/test/reporter';

const BROWSER_SETUP = /^(Launch|Create|Close) /;
const CREDENTIAL_FIELD = /user|e-?mail|login|passw|secret|token|card|cvv/i;

// What the AI receives: the context that Playwright saved, plus the actions the test really did.
// Without the actions, the AI cannot tell a wrong page object from a bug in the app.
export function buildErrorContext(result: TestResult): string {
  const steps = listSteps(result.steps ?? []);
  const sections = [readPlaywrightContext(result)];
  if (steps.length > 0) sections.push(['# Steps the test did', '', 'OK means that Playwright found the element and did the action.', '', ...steps].join('\n'));
  return sections.join('\n\n');
}

// Playwright writes the error, the page and the source of the test in error-context.md
function readPlaywrightContext(result: TestResult): string {
  const attachment = result.attachments.find((a) => a.name === 'error-context');
  if (attachment?.body) return attachment.body.toString('utf-8');
  if (attachment?.path && fs.existsSync(attachment.path)) return fs.readFileSync(attachment.path, 'utf-8');

  return ['# Error details', '', result.error?.message ?? 'Unknown error', result.error?.stack ?? ''].join('\n');
}

function listSteps(steps: TestStep[]): string[] {
  return steps.flatMap((step) => {
    const isAction = step.category === 'pw:api' || step.category === 'expect' || step.category === 'test.step';
    const own = isAction && !BROWSER_SETUP.test(step.title) ? [`- ${describeStep(step)}`] : [];
    return [...own, ...listSteps(step.steps)];
  });
}

function describeStep(step: TestStep): string {
  const target = step.subtitle ? ` in ${step.subtitle}` : '';
  // What is typed in credential and card fields never leaves the machine in this list
  const title = CREDENTIAL_FIELD.test(target) ? step.title.replace(/"[\s\S]*"/, '"***"') : step.title;
  return `${step.error ? 'FAILED' : 'OK'}: ${title}${target}`;
}
