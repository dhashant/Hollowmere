#!/usr/bin/env node
/*
 * Audit scope: which files need auditing since the last audit.
 *
 * devlog/audit-ledger.json records, for every audited file, a hash of the exact content that was
 * audited and how deeply it was checked:
 *   full       read line by line
 *   partial    read in part (the ledger says which part)
 *   automated  covered only by type-checking, lint, tests and screenshots
 *
 *   node scripts/audit-scope.mjs            list files that are new or changed since their audit,
 *                                           files that were deleted, and files not yet read in full
 *   node scripts/audit-scope.mjs --stamp devlog/phase-1/audit-s1.md [--full a,b] [--partial c] [--automated d]
 *                                           after an audit: record the current content of every file.
 *                                           Changed and new files are stamped `full` unless listed in
 *                                           --partial or --automated; unchanged files keep their
 *                                           recorded depth unless one of the lists names them.
 *
 * Hashes ignore line-ending differences, so a CRLF checkout doesn't count as a change.
 */
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const ROOT = process.cwd();
const LEDGER = 'devlog/audit-ledger.json';
/** What counts as code to audit. Docs and the devlog itself are not audited. */
const INCLUDE_DIRS = ['src', 'tests', 'scripts', 'public'];
const INCLUDE_FILES = ['index.html', 'package.json', 'tsconfig.json', 'vite.config.ts', 'biome.json'];
const SKIP = /\.(png|jpe?g|gif|webp|ico)$/i;

const walk = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });

function auditableFiles() {
  const files = INCLUDE_DIRS.filter((d) => existsSync(d)).flatMap(walk);
  for (const f of INCLUDE_FILES) if (existsSync(f)) files.push(f);
  return files
    .map((f) => relative(ROOT, f).split(sep).join('/'))
    .filter((f) => !SKIP.test(f))
    .sort();
}

const hash = (file) => createHash('sha256').update(readFileSync(file, 'utf8').replace(/\r\n/g, '\n')).digest('hex').slice(0, 16);

const ledger = existsSync(LEDGER) ? JSON.parse(readFileSync(LEDGER, 'utf8')) : { audits: [], files: {} };
const args = process.argv.slice(2);
const listArg = (name) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1].split(',').map((s) => s.trim()) : [];
};

const current = auditableFiles();
const changed = current.filter((f) => ledger.files[f] && ledger.files[f].hash !== hash(f));
const added = current.filter((f) => !ledger.files[f]);
const removed = Object.keys(ledger.files).filter((f) => !current.includes(f));
const shallow = current.filter((f) => ledger.files[f] && ledger.files[f].hash === hash(f) && ledger.files[f].depth !== 'full');

if (args[0] === '--stamp') {
  const audit = args[1];
  if (!audit || !existsSync(audit)) {
    console.error('Usage: --stamp <path to the audit report> [--full files] [--partial files] [--automated files]');
    process.exit(1);
  }
  const full = listArg('--full');
  const partial = listArg('--partial');
  const automated = listArg('--automated');
  const named = (f) => full.includes(f) || partial.includes(f) || automated.includes(f);
  for (const f of [...full, ...partial, ...automated]) {
    if (!current.includes(f)) { console.error(`Not an auditable file: ${f}`); process.exit(1); }
  }
  const files = {};
  for (const f of current) {
    const prev = ledger.files[f];
    const touched = !prev || prev.hash !== hash(f);
    const depth = partial.includes(f) ? 'partial' : automated.includes(f) ? 'automated' : full.includes(f) || touched ? 'full' : prev.depth;
    files[f] = { hash: hash(f), depth, audit: touched || named(f) ? audit : prev.audit };
  }
  ledger.files = files;
  ledger.audits.push({ report: audit, date: new Date().toISOString().slice(0, 10) });
  writeFileSync(LEDGER, `${JSON.stringify(ledger, null, 2)}\n`);
  console.log(`Stamped ${current.length} files against ${audit}.`);
  process.exit(0);
}

const last = ledger.audits.at(-1);
console.log(last ? `Last audit: ${last.report} (${last.date})` : 'No audit recorded yet.');
const section = (title, list, note = () => '') => {
  console.log(`\n${title} (${list.length})`);
  for (const f of list) console.log(`  ${f}${note(f)}`);
};
section('Changed since audited — audit these', changed);
section('New — audit these', added);
section('Deleted since the last audit', removed);
section('Unchanged, but not read in full yet — optional', shallow, (f) => `  [${ledger.files[f].depth}]`);
