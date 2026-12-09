import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { buildSite } from '../scripts/build-site.mjs';

const ICON_BYTES = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x00, 0xff, 0x10]);

const FIXTURE = {
  'index.html': '<!doctype html><title>Bolo</title>',
  'manifest.webmanifest': '{"name":"Bolo"}',
  'sw.js': "'use strict';",
  'src/main.js': 'export const main = 1;\n',
  'src/core/a.js': 'export const a = 1;\n',
  'src/.hidden.js': 'secret',
  'content/course.json': '{"weeks":[]}',
  'content/NOTES.md': '# notes',
  'assets/icons/icon.png': ICON_BYTES,
  '.DS_Store': 'finder',
  'README.md': '# readme',
  'package.json': '{}',
  'docs/plan.txt': 'not shipped',
};

const EXPECTED_FILES = [
  './',
  './assets/icons/icon.png',
  './content/course.json',
  './index.html',
  './manifest.webmanifest',
  './src/core/a.js',
  './src/main.js',
  './sw.js',
];

async function makeFixture(t, files = FIXTURE) {
  const base = await mkdtemp(path.join(os.tmpdir(), 'bolo-build-'));
  t.after(() => rm(base, { recursive: true, force: true }));
  const rootDir = path.join(base, 'site');
  for (const [relativePath, content] of Object.entries(files)) {
    const target = path.join(rootDir, relativePath);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, content);
  }
  return { base, rootDir, outDir: path.join(rootDir, 'dist') };
}

async function exists(filePath) {
  try {
    await stat(filePath);
    return true;
  } catch (error) {
    if (error.code === 'ENOENT') return false;
    throw error;
  }
}

test('copies the shipped files and writes the precache manifest', async (t) => {
  const { rootDir, outDir } = await makeFixture(t);

  const result = await buildSite({ rootDir, outDir });

  assert.match(result.version, /^[0-9a-f]{12}$/);
  assert.deepEqual(result.files, EXPECTED_FILES);
  const manifest = JSON.parse(await readFile(path.join(outDir, 'precache-manifest.json'), 'utf8'));
  assert.deepEqual(manifest, result);
  assert.deepEqual(await readFile(path.join(outDir, 'assets/icons/icon.png')), ICON_BYTES);
  assert.equal(await readFile(path.join(outDir, 'src/core/a.js'), 'utf8'), FIXTURE['src/core/a.js']);
  for (const excluded of ['src/.hidden.js', 'content/NOTES.md', '.DS_Store', 'README.md', 'package.json', 'docs']) {
    assert.equal(await exists(path.join(outDir, excluded)), false, `${excluded} must not be shipped`);
  }
});

test('the version is identical for identical input', async (t) => {
  const { rootDir, base } = await makeFixture(t);

  const first = await buildSite({ rootDir, outDir: path.join(base, 'out-a') });
  const second = await buildSite({ rootDir, outDir: path.join(base, 'out-b') });

  assert.deepEqual(first, second);
});

test('the version changes when a shipped byte changes', async (t) => {
  const { rootDir, outDir } = await makeFixture(t);
  const before = await buildSite({ rootDir, outDir });

  await writeFile(path.join(rootDir, 'content/course.json'), '{"weeks":[1]}');
  const after = await buildSite({ rootDir, outDir });

  assert.notEqual(after.version, before.version);
});

test('the version changes when a shipped path changes', async (t) => {
  const { rootDir, outDir } = await makeFixture(t);
  const before = await buildSite({ rootDir, outDir });

  await rename(path.join(rootDir, 'src/core/a.js'), path.join(rootDir, 'src/core/b.js'));
  const after = await buildSite({ rootDir, outDir });

  assert.notEqual(after.version, before.version);
  assert.ok(after.files.includes('./src/core/b.js'));
});

test('changes to excluded files do not change the version', async (t) => {
  const { rootDir, outDir } = await makeFixture(t);
  const before = await buildSite({ rootDir, outDir });

  await writeFile(path.join(rootDir, 'content/NOTES.md'), '# changed notes');
  await writeFile(path.join(rootDir, 'src/.hidden.js'), 'changed');
  const after = await buildSite({ rootDir, outDir });

  assert.equal(after.version, before.version);
});

test('cleans the output directory first', async (t) => {
  const { rootDir, outDir } = await makeFixture(t);
  await mkdir(outDir, { recursive: true });
  await writeFile(path.join(outDir, 'stale.js'), 'old');

  await buildSite({ rootDir, outDir });

  assert.equal(await exists(path.join(outDir, 'stale.js')), false);
});

for (const required of ['index.html', 'sw.js', 'manifest.webmanifest']) {
  test(`fails with a clear message when ${required} is missing`, async (t) => {
    const files = { ...FIXTURE };
    delete files[required];
    const { rootDir, outDir } = await makeFixture(t, files);

    await assert.rejects(buildSite({ rootDir, outDir }), (error) => error.message.includes(required));
  });
}

test('refuses an output directory that would delete the sources', async (t) => {
  const { rootDir, base } = await makeFixture(t);

  await assert.rejects(buildSite({ rootDir, outDir: rootDir }), /output directory/i);
  await assert.rejects(buildSite({ rootDir, outDir: base }), /output directory/i);
  await assert.rejects(buildSite({ rootDir, outDir: path.join(rootDir, 'src', 'dist') }), /output directory/i);
  assert.equal(await exists(path.join(rootDir, 'src/main.js')), true);
});

test('rejects missing arguments', async () => {
  await assert.rejects(buildSite({ outDir: 'dist' }), TypeError);
  await assert.rejects(buildSite({ rootDir: '.' }), TypeError);
});
