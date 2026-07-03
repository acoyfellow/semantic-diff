// Run every experiments/E-*/run.mjs, write its receipt.json alongside it (a
// committed proof artifact, not scratch output), and fail the whole script if
// any experiment's own kill/keep criterion fails.

import { readdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const dirs = readdirSync(here, { withFileTypes: true })
  .filter((d) => d.isDirectory() && d.name.startsWith('E-'))
  .map((d) => d.name)
  .sort();

let allOk = true;
const summary = [];

for (const name of dirs) {
  const modUrl = pathToFileURL(join(here, name, 'run.mjs')).href;
  const mod = await import(modUrl);
  const receipt = mod.receipt;
  writeFileSync(join(here, name, 'receipt.json'), JSON.stringify(receipt, null, 2) + '\n');
  const ok = receipt.ok !== false;
  allOk = allOk && ok;
  summary.push({ experiment: name, ok, skipped: !!receipt.skipped });
  console.log(`${ok ? '✔' : '✖'} ${name}${receipt.skipped ? ' (skipped: optional capability unavailable)' : ''}`);
}

console.log(`\n${summary.filter((s) => s.ok).length}/${summary.length} experiments passed their own criterion.`);
process.exit(allOk ? 0 : 1);
