import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer as createHttpServer } from 'node:http';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { isMainModule } from './is-main-module.mjs';

const HOST = '127.0.0.1';
const DEFAULT_PORT = 4173;
const REPO_ROOT = fileURLToPath(new URL('..', import.meta.url));

const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webm': 'video/webm',
  '.mp4': 'video/mp4',
};

function contentTypeFor(filePath) {
  return CONTENT_TYPES[path.extname(filePath).toLowerCase()] ?? 'application/octet-stream';
}

function sendText(response, status, text, headers = {}) {
  response.writeHead(status, {
    'Content-Type': 'text/plain; charset=utf-8',
    'Content-Length': Buffer.byteLength(text),
    'Cache-Control': 'no-store',
    ...headers,
  });
  response.end(text);
}

function splitRequestTarget(rawUrl) {
  const queryStart = rawUrl.search(/[?#]/);
  if (queryStart === -1) return { rawPath: rawUrl, query: '' };
  return { rawPath: rawUrl.slice(0, queryStart), query: rawUrl.slice(queryStart) };
}

function decodePath(rawPath) {
  if (!rawPath.startsWith('/')) return null;
  let decoded;
  try {
    decoded = decodeURIComponent(rawPath);
  } catch (error) {
    if (error instanceof URIError) return null;
    throw error;
  }
  return decoded.includes('\0') ? null : decoded;
}

async function statIfExists(filePath) {
  try {
    return await stat(filePath);
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return null;
    throw error;
  }
}

async function handleRequest(root, request, response) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    sendText(response, 405, 'Method Not Allowed', { Allow: 'GET, HEAD' });
    return;
  }
  const { rawPath, query } = splitRequestTarget(request.url);
  const decodedPath = decodePath(rawPath);
  if (decodedPath === null) {
    sendText(response, 400, 'Bad Request');
    return;
  }
  const requestedPath = path.join(root, decodedPath);
  if (requestedPath !== root && !requestedPath.startsWith(root + path.sep)) {
    sendText(response, 403, 'Forbidden');
    return;
  }

  let filePath = requestedPath;
  let stats = await statIfExists(filePath);
  if (stats?.isDirectory()) {
    if (!rawPath.endsWith('/')) {
      sendText(response, 301, 'Moved Permanently', { Location: `${rawPath}/${query}` });
      return;
    }
    filePath = path.join(requestedPath, 'index.html');
    stats = await statIfExists(filePath);
  }
  if (!stats?.isFile()) {
    sendText(response, 404, 'Not Found');
    return;
  }

  response.writeHead(200, {
    'Content-Type': contentTypeFor(filePath),
    'Content-Length': stats.size,
    'Cache-Control': 'no-store',
  });
  if (request.method === 'HEAD') {
    response.end();
    return;
  }
  await pipeline(createReadStream(filePath), response);
}

export function createServer({ rootDir } = {}) {
  if (typeof rootDir !== 'string' || rootDir.trim() === '') {
    throw new TypeError('createServer needs rootDir as a non-empty path string');
  }
  const root = path.resolve(rootDir);
  return createHttpServer((request, response) => {
    handleRequest(root, request, response).catch((error) => {
      // A client that disconnects mid-download is not a server failure.
      if (error.code !== 'ERR_STREAM_PREMATURE_CLOSE') {
        console.error(`dev-server: ${request.method} ${request.url} failed:`, error);
      }
      if (response.headersSent) response.destroy();
      else sendText(response, 500, 'Internal Server Error');
    });
  });
}

function parseCliOptions(args, env) {
  const { values } = parseArgs({ args, options: { root: { type: 'string' }, port: { type: 'string' } } });
  const portText = values.port ?? env.PORT ?? String(DEFAULT_PORT);
  const port = Number(portText);
  if (!/^\d+$/.test(portText) || port > 65535) throw new Error(`dev-server: invalid port "${portText}"`);
  const rootDir = values.root === undefined ? REPO_ROOT : path.resolve(values.root);
  return { rootDir, port };
}

async function main() {
  const { rootDir, port } = parseCliOptions(process.argv.slice(2), process.env);
  const rootStats = await statIfExists(rootDir);
  if (!rootStats?.isDirectory()) throw new Error(`dev-server: root directory not found: ${rootDir}`);

  const server = createServer({ rootDir });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, HOST, () => {
      server.off('error', reject);
      resolve();
    });
  });
  console.log(`Serving ${rootDir} at http://${HOST}:${server.address().port}/`);

  const shutdown = () => {
    server.close((error) => {
      if (error) {
        console.error('dev-server: shutdown failed:', error);
        process.exitCode = 1;
      }
    });
    server.closeAllConnections();
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}

if (isMainModule(import.meta.url)) {
  try {
    await main();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
