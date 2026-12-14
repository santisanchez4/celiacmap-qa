// Removes API keys from the test output before it is published.
// Playwright prints request headers in its failure logs, and the report ends up on a public branch. The key is public
// by design, but it has no reason to live in this repository.
//
// Usage: node scripts/redact.mjs <dir>           rewrite the text files under <dir>
//        node scripts/redact.mjs <dir> --check   only fail if something is left
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const PATTERNS = [
  /eyJ[\w-]+\.eyJ[\w-]+\.[\w-]+/g, // JSON Web Tokens
  /\bsb_(?:publishable|secret)_[\w-]+/g, // Supabase keys
  /(?<=basemaps\.cartocdn\.com\/[^\s"']*[?&]key=)(?!\[redacted\])[^\s"'&]+/g, // map tile key
];
const BINARY = /\.(png|jpe?g|webp|webm|woff2?|ico)$/i;

const [directory, flag] = process.argv.slice(2);
if (!directory) throw new Error('Usage: node scripts/redact.mjs <dir> [--check]');

const entries = await readdir(directory, { recursive: true, withFileTypes: true });
const affected = [];
for (const entry of entries) {
  if (!entry.isFile() || BINARY.test(entry.name)) continue;
  const path = join(entry.parentPath, entry.name);
  if (entry.name.endsWith('.zip')) {
    if (flag === '--check') affected.push(`${path} (archives cannot be checked)`);
    continue;
  }
  const original = await readFile(path, 'utf8');
  const clean = PATTERNS.reduce((text, pattern) => text.replace(pattern, '[redacted]'), original);
  if (clean === original) continue;
  affected.push(path);
  if (flag !== '--check') await writeFile(path, clean);
}

if (flag === '--check' && affected.length > 0) {
  console.error(`Keys or unchecked archives found:\n${affected.join('\n')}`);
  process.exit(1);
}
console.log(flag === '--check' ? 'No keys found.' : `Redacted ${affected.length} file(s).`);
