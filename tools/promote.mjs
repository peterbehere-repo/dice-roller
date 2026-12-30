#!/usr/bin/env node
// Promote staging/index.html to index.html (the live page).
//   usage: node tools/promote.mjs [version]      e.g. node tools/promote.mjs 1.2.29
// Writes the version into both files: staging as "STAGING ... v<ver>" + span "v<ver>-staging",
// prod as plain "v<ver>". staging sits one folder deeper, so ../vendor/ becomes ./vendor/.
import { readFileSync, writeFileSync } from 'fs';
import path from 'path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const stgPath = path.join(root, 'staging/index.html');
const prodPath = path.join(root, 'index.html');
let s = readFileSync(stgPath, 'utf8');
const ver = process.argv[2];
if (ver && !/^\d+\.\d+\.\d+[a-z]*$/.test(ver)) { console.error('version must look like 1.2.29'); process.exit(1); }
if (ver) {
  s = s.replace(/(<title>STAGING Dice Table )v[\d.a-z-]+/, `$1v${ver}`)
       .replace(/(<span id="ver">)v[\d.a-z-]+/, `$1v${ver}-staging`);
  writeFileSync(stgPath, s);
}
if (!/<title>STAGING Dice Table v/.test(s) || !/-staging<\/span>/.test(s)) {
  console.error('staging markers missing (STAGING title prefix / -staging version suffix)'); process.exit(1);
}
const p = s.replace('<title>STAGING Dice Table ', '<title>Dice Table ')
           .replace(/(<span id="ver">)v([\d.a-z]+)-staging/, '$1v$2')
           .replaceAll('../vendor/', './vendor/');
writeFileSync(prodPath, p);
console.log('promoted staging/index.html -> index.html', ver ? `(v${ver})` : '');
