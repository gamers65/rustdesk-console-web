import { chmodSync, lstatSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Only the public web bundle is served by nginx. Never follow links outside it.
function normalize(path) {
  const stat = lstatSync(path);
  if (stat.isDirectory()) {
    chmodSync(path, 0o755);
    for (const name of readdirSync(path)) normalize(join(path, name));
  } else if (stat.isFile() && stat.nlink === 1) {
    chmodSync(path, 0o644);
  } else {
    throw new Error('Unexpected public asset: ' + path);
  }
}

normalize(fileURLToPath(new URL('../dist', import.meta.url)));
