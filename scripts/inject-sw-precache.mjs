#!/usr/bin/env node
/**
 * Injects all built student route JS/CSS chunk URLs (excluding StudioPage) into
 * dist/sw.js so every student screen works on airplane-mode cold reload after
 * the initial online app visit, without bloating initial startup transfer.
 */
import fs from 'node:fs';
import path from 'node:path';

const distDir = path.resolve('dist');
const assetsDir = path.join(distDir, 'assets');
const swPath = path.join(distDir, 'sw.js');

const chunkUrls = fs
  .readdirSync(assetsDir)
  .filter((name) => (name.endsWith('.js') || name.endsWith('.css')) && !name.startsWith('StudioPage'))
  .sort()
  .map((name) => `/assets/${name}`);

let sw = fs.readFileSync(swPath, 'utf8');
const marker = "  '/assets/icons/icon-512.png',\n];";
if (!sw.includes(marker)) {
  throw new Error('Could not find SHELL_URLS marker in dist/sw.js');
}

const injected = [
  "  '/assets/icons/icon-512.png',",
  ...chunkUrls.map((u) => `  '${u}',`),
  '];',
].join('\n');

sw = sw.replace(marker, injected);
fs.writeFileSync(swPath, sw, 'utf8');
console.log(`Injected ${chunkUrls.length} student route/shell assets into dist/sw.js for full offline cold reload.`);
