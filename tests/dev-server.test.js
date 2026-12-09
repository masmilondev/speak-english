import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import http from 'node:http';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from '../scripts/dev-server.mjs';

const SERVER_SCRIPT = fileURLToPath(new URL('../scripts/dev-server.mjs', import.meta.url));

const FILES = {
  'index.html': '<!doctype html><title>root</title>',
  'app.js': 'export {};',
  'module.mjs': 'export {};',
  'style.css': 'body {}',
  'data.json': '{}',
  'manifest.webmanifest': '{}',
  'font.woff2': 'woff2',
  'icon.png': 'png',
  'icon.svg': '<svg></svg>',
  'favicon.ico': 'ico',
  'clip.webm': 'webm',
  'clip.mp4': 'mp4',
  'sub/index.html': '<!doctype html><title>sub</title>',
  'empty-dir/readme.txt': 'no index here',
};

const EXPECTED_TYPES = {
  '/index.html': 'text/html; charset=utf-8',
  '/app.js': 'text/javascript; charset=utf-8',
  '/module.mjs': 'text/javascript; charset=utf-8',
  '/style.css': 'text/css; charset=utf-8',
  '/data.json': 'application/json; charset=utf-8',
  '/manifest.webmanifest': 'application/manifest+json; charset=utf-8',
  '/font.woff2': 'font/woff2',
  '/icon.png': 'image/png',
  '/icon.svg': 'image/svg+xml',
  '/favicon.ico': 'image/x-icon',
  '/clip.webm': 'video/webm',
  '/clip.mp4': 'video/mp4',
};

let base;
let rootDir;
let server;
let origin;

before(async () => {
  base = await mkdtemp(path.join(os.tmpdir(), 'bolo-dev-server-'));
  rootDir = path.join(base, 'site');
  for (const [relativePath, content] of Object.entries(FILES)) {
    const target = path.join(rootDir, relativePath);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, content);
  }
  await writeFile(path.join(base, 'secret.txt'), 'TOP SECRET');
  server = createServer({ rootDir });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  origin = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  server.closeAllConnections();
  server.close();
  await once(server, 'close');
  await rm(base, { recursive: true, force: true });
});

function rawRequest(requestPath, method = 'GET') {
  return new Promise((resolve, reject) => {
    const request = http.request(`${origin}/`, { method, path: requestPath, agent: false }, (response) => {
      let body = '';
      response.setEncoding('utf8');
      response.on('data', (chunk) => {
        body += chunk;
      });
      response.on('end', () => resolve({ status: response.statusCode, headers: response.headers, body }));
      response.on('error', reject);
    });
    request.on('error', reject);
    request.end();
  });
}

test('serves files with the right Content-Type and no caching', async () => {
  for (const [requestPath, contentType] of Object.entries(EXPECTED_TYPES)) {
    const response = await fetch(origin + requestPath);
    assert.equal(response.status, 200, requestPath);
    assert.equal(response.headers.get('content-type'), contentType, requestPath);
    assert.equal(response.headers.get('cache-control'), 'no-store', requestPath);
    assert.equal(await response.text(), FILES[requestPath.slice(1)], requestPath);
  }
});

test('a directory request serves its index.html', async () => {
  const rootResponse = await fetch(`${origin}/?sw`);
  assert.equal(rootResponse.headers.get('content-type'), 'text/html; charset=utf-8');
  assert.equal(await rootResponse.text(), FILES['index.html']);

  const subResponse = await fetch(`${origin}/sub/`);
  assert.equal(await subResponse.text(), FILES['sub/index.html']);

  const redirect = await fetch(`${origin}/sub?x=1`, { redirect: 'manual' });
  assert.equal(redirect.status, 301);
  assert.equal(redirect.headers.get('location'), '/sub/?x=1');
});

test('missing files and directories without an index answer 404', async () => {
  assert.equal((await fetch(`${origin}/nope.js`)).status, 404);
  assert.equal((await fetch(`${origin}/empty-dir/`)).status, 404);
});

test('path traversal attempts are refused', async () => {
  for (const attempt of ['/../secret.txt', '/..%2fsecret.txt', '/%2e%2e/secret.txt', '/sub/..%2f..%2fsecret.txt']) {
    const response = await rawRequest(attempt);
    assert.equal(response.status, 403, attempt);
    assert.ok(!response.body.includes('TOP SECRET'), attempt);
  }
  assert.equal((await rawRequest('/%E0%A4%A.js')).status, 400);
});

test('only GET and HEAD are allowed', async () => {
  const post = await fetch(`${origin}/index.html`, { method: 'POST', body: 'x' });
  assert.equal(post.status, 405);
  assert.equal(post.headers.get('allow'), 'GET, HEAD');

  const head = await rawRequest('/app.js', 'HEAD');
  assert.equal(head.status, 200);
  assert.equal(head.headers['content-length'], String(FILES['app.js'].length));
  assert.equal(head.body, '');
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  test(`the CLI shuts down cleanly on ${signal}`, async (t) => {
    const child = spawn(process.execPath, [SERVER_SCRIPT, '--root', rootDir, '--port', '0'], {
      stdio: ['ignore', 'pipe', 'inherit'],
    });
    t.after(() => {
      if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL');
    });
    child.stdout.setEncoding('utf8');
    let output = '';
    await new Promise((resolve, reject) => {
      child.on('error', reject);
      child.on('exit', (code) => reject(new Error(`dev server exited early with code ${code}`)));
      child.stdout.on('data', (chunk) => {
        output += chunk;
        if (output.includes('http://127.0.0.1:')) resolve();
      });
    });
    const port = output.match(/http:\/\/127\.0\.0\.1:(\d+)\//)[1];
    assert.equal((await fetch(`http://127.0.0.1:${port}/app.js`)).status, 200);

    const exited = once(child, 'exit');
    child.kill(signal);
    const [code] = await exited;
    assert.equal(code, 0);
  });
}
