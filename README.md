# Playwright AI reporter

[![Playwright Tests](https://github.com/sechavarriar/playwright-ai-reporter/actions/workflows/playwright.yml/badge.svg)](https://github.com/sechavarriar/playwright-ai-reporter/actions/workflows/playwright.yml)

**When a test fails, an AI reads the evidence and explains why, before anyone opens the logs.**

It is a custom reporter for Playwright, with a small suite of tests for an online shop to try it on. It works with Groq (free plan), Claude or OpenAI.

### [See a real diagnosis](docs/example-diagnosis.md) · [Contact me on LinkedIn](https://www.linkedin.com/in/sechavarriar/)

<table>
<tr>
<td width="50%">

**What the test saw**

<img src="docs/images/failed-page.png" alt="The checkout page with the last name in the first name field and the message: Error: Last Name is required">

</td>
<td>

**What Playwright says**

`locator('[data-test="finish"]')` expected: visible. Element not found.

**What the AI says**

> After clicking **Continue**, the checkout form shows the validation alert *"Error: Last Name is required"*, so the **Finish** button never appears.
>
> **App**: the test filled the field successfully, but the page still reports the field as empty.

*Shortened from [the full answer](docs/example-diagnosis.md).*

</td>
</tr>
</table>

## How it works

![A Playwright test fails after its last retry, the reporter collects the error, the page and the steps, an AI model writes a diagnosis for the terminal and the CI, and a QA engineer decides what to fix](docs/images/how-it-works.svg)

The AI receives the error, the content of the page, the source of the test and the list of actions that it really did. The AI only explains: it never changes a test, and its instructions forbid suggesting a new expected value just to turn a test green.

## How good is it?

I ran it several times on failures with a known cause, with `openai/gpt-oss-120b`:

| Failure | Right verdict (app or test) |
|---|---|
| A bug in the app | 6 of 8 |
| A wrong expected value in the test | 3 of 3 |
| A wrong selector in the test | 1 of 8 |

With a wrong selector, it usually says that the app is missing the attribute. It is a small sample, enough for one conclusion: **the diagnosis is a good starting point and a person has to confirm it.**

Sending the actions, each one marked as done or failed, made the difference. Without them, the AI blamed the test for the bug in the app, because it could not know that the test had typed in the right field.

## What this project shows

- **AI used with judgment.** Its answers are measured, and its limits are written down.
- **Built for real runs.** It skips retries and expected failures, includes timeouts, and analyzes at most 10 failures, one at a time, to stay within the free quota.
- **Failures are never hidden.** If the AI service is down, the report says so and the test result stays the same.
- **Tested.** 11 unit tests use a fake AI, and the CI also checks the real service with a test that fails on purpose. I added that check after finding that the previous model had been retired while the tests kept passing.

**Built with:** Playwright · TypeScript · Groq, Claude and OpenAI APIs · GitHub Actions

## Run it

You need Node.js 24 and a key from [Groq](https://console.groq.com), [Claude](https://platform.claude.com) or [OpenAI](https://platform.openai.com).

```bash
git clone https://github.com/sechavarriar/playwright-ai-reporter
cd playwright-ai-reporter
npm ci
npx playwright install chromium
cp .env.example .env   # add your key here
npm run demo           # one test that fails on purpose, and its diagnosis
```

| Command | Runs |
|---|---|
| `npm test` | The shop tests and the unit tests |
| `npm run test:unit` | Only the unit tests: no browser and no key |
| `npm run demo` | A test that always fails, to see the AI at work |
| `npm run typecheck` | The TypeScript compiler |

| Setting in `.env` | Values |
|---|---|
| `AI_PROVIDER` | `groq` (default), `claude` or `openai` |
| `AI_MODEL` | Optional: another model of that service |

Only Groq was tested with a real key. Claude and OpenAI use the same instructions and their official SDKs.

## Use it in your project

Copy `reporters/` and `src/ai/`, install `dotenv` and the SDKs of the three services, and add the reporter to `playwright.config.ts`:

```ts
reporter: [['list'], ['./reporters/AIReporter.ts', { maxFailures: 10 }]],
```

**Before you do:** the error, the page content and the test source are sent to the AI service. What is typed in user, password and card fields is hidden in the list of actions, but not if it is written in the test or shown on the page. Use test data only.

## Project structure

```
reporters/         The reporter, and the evidence it sends to the AI
src/ai/            One class per AI service, and the instructions they share
tests/unit/        Tests of the reporter, with a fake AI
tests/saucedemo/   Login, cart and checkout of the Sauce Demo shop
pages/, fixtures/  Page Objects and shared setup
demo/              The test that fails on purpose
```
