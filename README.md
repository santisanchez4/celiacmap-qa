# celiacmap-qa

[![QA](https://github.com/santisanchez4/celiacmap-qa/actions/workflows/qa.yml/badge.svg?branch=main)](https://github.com/santisanchez4/celiacmap-qa/actions/workflows/qa.yml)
[![Allure report](https://img.shields.io/badge/Allure-latest%20report-brightgreen)](https://santisanchez4.github.io/celiacmap-qa/)
[![Playwright](https://img.shields.io/badge/Playwright-TypeScript-2EAD33)](https://playwright.dev)
[![k6](https://img.shields.io/badge/k6-smoke-7D64FF)](https://k6.io)

End-to-end, API and performance tests for [celiacmap.org](https://celiacmap.org), a live map of gluten-free places in
Uruguay and Argentina.

**Latest results:** [Allure report](https://santisanchez4.github.io/celiacmap-qa/) ·
[k6 dashboard](https://santisanchez4.github.io/celiacmap-qa/k6/)

**Documents:** [Test plan](TEST_PLAN.md) · [Bugs found](BUGS.md)

## What this demonstrates

- **Risk-based testing.** The [plan](TEST_PLAN.md) starts from what can hurt a user. A wrong "100% gluten-free" label is
  a health risk, so the suite checks that an unknown value never gets that label.
- **Safe testing in production.** Form submissions are intercepted and answered in the browser. A safety net aborts any
  other write and fails the test that tried it.
- **Maintainable UI tests.** Page Objects, role and label locators for user-facing controls, and no fixed waits. Time
  limits in the forms are tested with a fake clock.
- **API contract and access control.** Schemas are validated with Zod, and the suite checks that unpublished and private
  data cannot be read with the public key.
- **Performance thresholds in CI.** A small k6 smoke test fails the build if p95 reaches 2 s or errors reach 1%.
- **Honest reporting.** This work found [four real bugs](BUGS.md), documented with steps and evidence. Three are
  already fixed.
- **CI/CD.** Every pull request runs the whole suite and publishes the report. API keys are removed from the results
  before they are published.

## Run it

Requirements: Node.js 22 or later, and [k6](https://grafana.com/docs/k6/latest/set-up/install-k6/) for the performance
test. No account or secret is needed.

```bash
npm ci
npx playwright install chromium

npm test               # everything: API, desktop and mobile
npm run test:ui        # desktop and mobile
npm run test:mobile    # mobile viewport only
npm run test:api       # API only
npm run test:perf      # k6, at most 5 virtual users for less than 1 minute

npm run report && npm run report:open   # Allure report of the last run
```

To change the site under test, copy `.env.example` to `.env` and edit `BASE_URL`. For k6, use
`k6 run -e BASE_URL=<url> k6/smoke.js`.

## Structure

```txt
pages/       Page Objects
fixtures/    Playwright fixtures: production safety net and read-only API client
tests/ui/    UI tests
tests/api/   API tests
utils/       Schemas, test data and request mocks
k6/          Performance smoke test
scripts/     Result summary and API key removal
```

## Known bugs in the results

A test for a known bug asserts the correct behaviour and is marked with `test.fail()` right before the assertion that
the bug breaks. Playwright and Allure count this expected failure as **passed**, so a green build does not mean there
are no bugs. In the report, filter by the `known-bug` tag to see them. The summary of each CI run counts them
separately. When a bug is fixed, its test turns the build red until the mark is removed.

## CI

The [QA workflow](.github/workflows/qa.yml) runs on every pull request and on `main`:

1. Type check and format check.
2. Playwright, in parallel jobs: `chromium`, `mobile` and `api`.
3. k6 smoke test.
4. Allure report and k6 dashboard, published to GitHub Pages, also when a test fails. The page always shows the latest
   run, from `main` or from a pull request.

To publish from pull requests, the `github-pages` environment must accept deployments from any branch. Pull requests
from forks run the tests but do not publish.
