import { existsSync, realpathSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export function isMainModule(moduleUrl) {
  const entry = process.argv[1];
  if (typeof entry !== 'string' || !existsSync(entry)) return false;
  return pathToFileURL(realpathSync(entry)).href === moduleUrl;
}
