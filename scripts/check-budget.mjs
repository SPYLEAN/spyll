#!/usr/bin/env node
/**
 * Measures real production Vite bundle sizes (raw & gzipped) against
 * SPYLL performance budgets:
 * - Initial compressed JS < 150 KB
 * - Initial transferred app shell < 500 KB (excluding optional subject packs)
 * - Studio chunk completely separated from initial entry chunks
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const distDir = path.resolve('dist');
const indexHtml = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');

// Extract entry JS and CSS referenced directly in index.html
const entryScripts = [...indexHtml.matchAll(/<script[^>]+src="([^"]+)"/g)].map((m) => m[1]);
const modulePreloads = [...indexHtml.matchAll(/<link[^>]+rel="modulepreload"[^>]+href="([^"]+)"/g)].map((m) => m[1]);
const entryStyles = [...indexHtml.matchAll(/<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"/g)].map((m) => m[1]);

const initialJsFiles = [...new Set([...entryScripts, ...modulePreloads])];
const initialCssFiles = [...new Set(entryStyles)];

function sizeOf(relUrl) {
  const filePath = path.join(distDir, relUrl.replace(/^\//, ''));
  const buf = fs.readFileSync(filePath);
  const gz = zlib.gzipSync(buf, { level: 9 }).length;
  return { relUrl, raw: buf.length, gz };
}

let initialJsRaw = 0;
let initialJsGz = 0;
let initialCssGz = 0;

console.log('\n=== SPYLL Production Bundle Budget Report ===');
console.log('Initial JS chunks:');
for (const f of initialJsFiles) {
  const s = sizeOf(f);
  initialJsRaw += s.raw;
  initialJsGz += s.gz;
  console.log(`  ${s.relUrl.padEnd(42)} raw=${(s.raw / 1024).toFixed(1)} KB  gzip=${(s.gz / 1024).toFixed(1)} KB`);
  if (s.relUrl.includes('studio')) {
    console.error('FAIL: Studio chunk was loaded in initial student entry!');
    process.exit(1);
  }
}

console.log('Initial CSS chunks:');
for (const f of initialCssFiles) {
  const s = sizeOf(f);
  initialCssGz += s.gz;
  console.log(`  ${s.relUrl.padEnd(42)} raw=${(s.raw / 1024).toFixed(1)} KB  gzip=${(s.gz / 1024).toFixed(1)} KB`);
}

const htmlGz = zlib.gzipSync(Buffer.from(indexHtml, 'utf8'), { level: 9 }).length;
const initialTotalGz = initialJsGz + initialCssGz + htmlGz;

const assetsDir = path.join(distDir, 'assets');
const lazyFiles = fs.existsSync(assetsDir)
  ? fs
      .readdirSync(assetsDir)
      .filter((n) => n.endsWith('.js') && !initialJsFiles.includes(`/assets/${n}`))
  : [];

console.log(`Lazy-loaded route/studio JS chunks (${lazyFiles.length}):`);
for (const n of lazyFiles.sort()) {
  const s = sizeOf(`/assets/${n}`);
  console.log(`  /assets/${n.padEnd(34)} raw=${(s.raw / 1024).toFixed(1)} KB  gzip=${(s.gz / 1024).toFixed(1)} KB`);
}

console.log('---------------------------------------------');
console.log(`Initial JS (gzip):      ${(initialJsGz / 1024).toFixed(2)} KB / 150.00 KB budget`);
console.log(`Initial Shell (gzip):   ${(initialTotalGz / 1024).toFixed(2)} KB / 500.00 KB budget`);

if (initialJsGz > 150 * 1024) {
  console.error('FAIL: Initial compressed JS exceeded 150 KB budget!');
  process.exit(1);
}
if (initialTotalGz > 500 * 1024) {
  console.error('FAIL: Initial compressed app shell exceeded 500 KB budget!');
  process.exit(1);
}
console.log('PASS: All bundle performance budgets met!\n');
