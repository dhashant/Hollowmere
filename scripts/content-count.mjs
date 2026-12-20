#!/usr/bin/env node
/*
 * Content counter: npm run content:count
 * Counts what the game has against the full-game targets (docs/00 §6). It loads the real data
 * through Vite (so it sees exactly what the game does), with no browser.
 */
import { createServer } from 'vite';

const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent' });
try {
  const { countContent } = await server.ssrLoadModule('/src/tools/contentCount.ts');
  const rows = countContent();
  const w = Math.max(...rows.map((r) => r.label.length));
  console.log(`${'Content'.padEnd(w)}  Built  Target`);
  for (const r of rows) {
    const t = r.target == null ? '' : `${r.target}${r.note ? ` (${r.note})` : ''}`;
    console.log(`${r.label.padEnd(w)}  ${String(r.built).padStart(5)}  ${t}`);
  }
} finally {
  await server.close();
}
