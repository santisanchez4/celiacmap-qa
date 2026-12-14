import { test } from '@playwright/test';
import { issue, tag } from 'allure-js-commons';

const BUGS_URL = 'https://github.com/santisanchez4/celiacmap-qa/blob/main/BUGS.md';

/**
 * Marks the rest of the test as an expected failure caused by a documented bug. Call it right before the assertion
 * the bug breaks: a failure in any earlier step still fails the test, and so does the assertion passing, which means
 * the bug was fixed and this call must go.
 */
export async function expectKnownBug(id: `BUG-${string}`): Promise<void> {
  await issue(`${BUGS_URL}#${id.toLowerCase()}`, id);
  await tag('known-bug');
  test.info().annotations.push({ type: 'known bug', description: id });
  test.fail(true, `Known bug, see BUGS.md: ${id}`);
}
