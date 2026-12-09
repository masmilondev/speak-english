import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isMainModule } from './is-main-module.mjs';

const REQUIRED_FILES = ['index.html', 'manifest.webmanifest', 'sw.js'];
const SHIPPED_DIRECTORIES = ['src', 'content', 'assets'];
const MANIFEST_NAME = 'precache-manifest.json';

function requireDirectoryArgument(value, name) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new TypeError(`buildSite needs ${name} as a non-empty path string`);
  }
  return path.resolve(value);
}

function isSameOrInside(candidate, parent) {
  const relative = path.relative(parent, candidate);
  return relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative));
}

function assertSafeOutDir(rootDir, outDir) {
  const protectedPaths = [...REQUIRED_FILES, ...SHIPPED_DIRECTORIES].map((entry) => path.join(rootDir, entry));
  const deletesSources = isSameOrInside(rootDir, outDir) || protectedPaths.some((entry) => isSameOrInside(outDir, entry));
  if (deletesSources) {
    throw new Error(`build-site: output directory ${outDir} would overwrite the site sources in ${rootDir}`);
  }
}

async function statIfExists(filePath) {
  try {
    return await stat(filePath);
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

async function assertRequiredFiles(rootDir) {
  const missing = [];
  for (const name of REQUIRED_FILES) {
    const stats = await statIfExists(path.join(rootDir, name));
    if (!stats || !stats.isFile()) missing.push(name);
  }
  if (missing.length > 0) {
    throw new Error(`build-site: missing required file(s) in ${rootDir}: ${missing.join(', ')}`);
  }
}

function isExcluded(name) {
  return name.startsWith('.') || name.toLowerCase().endsWith('.md');
}

async function listFilesUnder(rootDir, relativeDir) {
  const entries = await readdir(path.join(rootDir, relativeDir), { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    if (isExcluded(entry.name)) continue;
    const relativePath = `${relativeDir}/${entry.name}`;
    if (entry.isDirectory()) files.push(...(await listFilesUnder(rootDir, relativePath)));
    else if (entry.isFile()) files.push(relativePath);
    else throw new Error(`build-site: ${relativePath} is neither a regular file nor a directory`);
  }
  return files;
}

async function collectShippedFiles(rootDir) {
  const files = [...REQUIRED_FILES];
  for (const directory of SHIPPED_DIRECTORIES) {
    const stats = await statIfExists(path.join(rootDir, directory));
    if (stats === null) continue;
    if (!stats.isDirectory()) throw new Error(`build-site: ${directory} must be a directory`);
    files.push(...(await listFilesUnder(rootDir, directory)));
  }
  return files.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
}

export async function buildSite({ rootDir, outDir } = {}) {
  const root = requireDirectoryArgument(rootDir, 'rootDir');
  const out = requireDirectoryArgument(outDir, 'outDir');
  assertSafeOutDir(root, out);
  await assertRequiredFiles(root);
  const relativePaths = await collectShippedFiles(root);

  await rm(out, { recursive: true, force: true });
  const hash = createHash('sha256');
  for (const relativePath of relativePaths) {
    const bytes = await readFile(path.join(root, relativePath));
    hash.update(`${relativePath}\0${bytes.length}\0`);
    hash.update(bytes);
    const target = path.join(out, relativePath);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, bytes);
  }

  const version = hash.digest('hex').slice(0, 12);
  const files = ['./', ...relativePaths.map((relativePath) => `./${relativePath}`)];
  await writeFile(path.join(out, MANIFEST_NAME), `${JSON.stringify({ version, files }, null, 2)}\n`);
  return { version, files };
}

if (isMainModule(import.meta.url)) {
  const rootDir = fileURLToPath(new URL('..', import.meta.url));
  try {
    const { version, files } = await buildSite({ rootDir, outDir: path.join(rootDir, 'dist') });
    console.log(`Built dist/ version ${version} with ${files.length - 1} files`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
