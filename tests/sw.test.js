import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';

const sw = await readFile(new URL('../sw.js', import.meta.url), 'utf8');

test('Service Worker umgeht beim Vorladen den HTTP-Cache', () => {
  assert.match(sw, /cache:\s*'reload'/);
});

test('Service Worker lädt alle App-Dateien vor', async () => {
  const listed = new Set([...sw.matchAll(/'\.\/([^']*)'/g)].map(m => m[1]));
  const dirs = ['src', 'src/ui', 'icons'];
  const expected = ['index.html', 'styles.css', 'manifest.webmanifest'];
  for (const dir of dirs) {
    for (const entry of await readdir(new URL(`../${dir}/`, import.meta.url), { withFileTypes: true })) {
      if (entry.isFile()) expected.push(`${dir}/${entry.name}`);
    }
  }
  for (const file of expected) assert.ok(listed.has(file), `${file} fehlt in FILES von sw.js`);
});
