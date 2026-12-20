// Writes playtest/hollowmere-playtest.json: a character past everything built before S15 (see src/tools/playtestSave.ts).
import { mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';

const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
try {
  const { buildPlaytestSave } = await server.ssrLoadModule('/src/tools/playtestSave.ts');
  mkdirSync('playtest', { recursive: true });
  writeFileSync('playtest/hollowmere-playtest.json', `${JSON.stringify(buildPlaytestSave())}\n`, { encoding: 'utf8' });
  console.log('Wrote playtest/hollowmere-playtest.json. In the game: Settings, Import.');
} finally {
  await server.close();
}
