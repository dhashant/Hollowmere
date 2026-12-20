#!/usr/bin/env node
/*
 * npm run agent:worktree -- <role> <region>
 * Creates a git worktree and branch `region/<region>/<role>` beside the repo, and prints the brief
 * paths to give the agent (docs/16 §5). Run from the main checkout.
 */
import { existsSync, readdirSync, symlinkSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { basename, dirname, join, resolve } from 'node:path';

const [role, region] = process.argv.slice(2);
const roles = readdirSync('docs/agents').filter((f) => f.endsWith('.md') && f !== 'README.md').map((f) => f.replace('.md', ''));
if (!role || !region || !roles.includes(role)) {
  console.error(`usage: npm run agent:worktree -- <role> <region>\nroles: ${roles.join(', ')}`);
  process.exit(1);
}
if (!existsSync(join('src', 'data', 'regions', region, 'BRIEF.md'))) {
  console.error(`No pack for "${region}": run npm run region:new -- ${region} first, and write its BRIEF.md.`);
  process.exit(1);
}
const root = resolve('.');
const dir = join(dirname(root), `${basename(root)}-${region}-${role}`);
const branch = `region/${region}/${role}`;
execFileSync('git', ['worktree', 'add', dir, '-b', branch], { stdio: 'inherit' });
// Share the main checkout's dependencies instead of a slow npm install per worktree.
if (!existsSync(join(dir, 'node_modules'))) symlinkSync(join(root, 'node_modules'), join(dir, 'node_modules'), 'junction');
console.log(`\nWorktree: ${dir}\nBranch:   ${branch}\nGive the agent: docs/agents/${role}.md and src/data/regions/${region}/BRIEF.md\nnode_modules is linked to the main checkout; run npm run check:region -- ${region} in the worktree.`);
