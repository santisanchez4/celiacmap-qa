// Prints a Markdown table with the results of each Playwright project.
// Usage: node scripts/summary.mjs <allure-results>
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

const directory = process.argv[2] ?? 'allure-results';
const files = (await readdir(directory)).filter((name) => name.endsWith('-result.json'));
const results = await Promise.all(
  files.map(async (name) => JSON.parse(await readFile(join(directory, name), 'utf8'))),
);

// A retried test writes one file per attempt: keep the last one.
const lastAttempts = new Map();
for (const result of results.sort((a, b) => a.stop - b.stop)) lastAttempts.set(result.historyId, result);

const hasLabel = (result, name, value) =>
  result.labels.some((label) => label.name === name && label.value === value);
const projectOf = (result) => result.labels.find((label) => label.name === 'parentSuite')?.value ?? 'unknown';

const projects = {};
for (const result of lastAttempts.values()) {
  const row = (projects[projectOf(result)] ??= { passed: 0, knownBugs: 0, failed: 0, skipped: 0 });
  if (result.status === 'skipped') row.skipped += 1;
  else if (result.status !== 'passed') row.failed += 1;
  else if (hasLabel(result, 'tag', 'known-bug')) row.knownBugs += 1;
  else row.passed += 1;
}

console.log('| Project | Passed | Known bugs (expected failures) | Failed | Skipped |');
console.log('| --- | ---: | ---: | ---: | ---: |');
for (const [name, row] of Object.entries(projects).sort()) {
  console.log(`| ${name} | ${row.passed} | ${row.knownBugs} | ${row.failed} | ${row.skipped} |`);
}
