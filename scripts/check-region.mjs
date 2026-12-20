#!/usr/bin/env node
/* npm run check:region -- <id>   validates one region pack on its own (docs/16 §5). */
import { createServer } from 'vite';

const id = process.argv[2];
if (!id) { console.error('usage: npm run check:region -- <id>'); process.exit(1); }
const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent' });
let problems = [];
try {
  const { checkRegion } = await server.ssrLoadModule('/src/tools/checkRegion.ts');
  problems = checkRegion(id);
} finally {
  await server.close();
}
if (problems.length) { console.error(`${id}: ${problems.length} problem(s)\n- ${problems.join('\n- ')}`); process.exit(1); }
console.log(`${id}: pack looks good (run npm run check for the full tests)`);
