import { chmodSync, lstatSync, readdirSync, readFileSync } from 'node:fs';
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

// Catch branding regressions when merging upstream UI changes.
for (const [file, expected] of [
  ['dist/index.html', '<title>RDESK Console</title>'],
  ['config/defaultSettings.ts', 'RDESK Console'],
  ['src/app.tsx', 'title: defaultSettings.title'],
  ['src/app.tsx', 'footerRender: () => <Footer />'],
  ['src/pages/user/login/index.tsx', 'RDESK Remote Desktop Management Console'],
  ['src/pages/user/login/index.tsx', '<Footer />'],
  ['src/components/Footer/index.tsx', '© 2026 ITDISTR.RU™ Храни. Делись. Устанавливай.'],
]) {
  const source = readFileSync(new URL('../' + file, import.meta.url), 'utf8');
  if (!source.includes(expected)) throw new Error('Check RDESK branding in ' + file);
}
