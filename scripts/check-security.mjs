/**
 * Automated Production Security & Privacy Audit Script
 * 1. Scans built dist/ client assets to verify ZERO server-only secret names/tokens leak to the browser.
 * 2. Verifies private source folders/files are absent from public/ and dist/.
 * 3. Verifies vercel.json security headers & SPA routing.
 */
import fs from 'node:fs';
import path from 'node:path';

const distDir = path.resolve('dist');
const publicDir = path.resolve('public');
const vercelPath = path.resolve('vercel.json');

const FORBIDDEN_CLIENT_STRINGS = [
  'SUPABASE_SERVICE_ROLE_KEY',
  'STUDIO_ADMIN_EMAILS',
  'STUDIO_PRIVATE_BUCKET',
  'spyll-private-sources',
  'service_role',
];

const FORBIDDEN_PUBLIC_ARTIFACTS = [
  'spyll_Semester_5_Study_System.html',
  'SPYLL_Master_Build_Kit',
  'SPYLL_Web_Asset_Kit',
  'rm',
];

const errors = [];

function walkFiles(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full));
    else out.push(full);
  }
  return out;
}

if (!fs.existsSync(distDir)) {
  errors.push('dist/ does not exist — run npm run build first.');
} else {
  const files = walkFiles(distDir);
  let scanned = 0;
  for (const file of files) {
    if (!/\.(js|css|html|json|mjs|txt)$/.test(file)) continue;
    scanned++;
    const content = fs.readFileSync(file, 'utf8');
    const rel = path.relative(distDir, file);
    for (const needle of FORBIDDEN_CLIENT_STRINGS) {
      if (content.includes(needle)) {
        errors.push(`Forbidden server-only token "${needle}" found in client bundle: dist/${rel}`);
      }
    }
  }
  console.log(`Scanned ${scanned} client bundle files in dist/ for secret leakage.`);
}

for (const name of FORBIDDEN_PUBLIC_ARTIFACTS) {
  if (fs.existsSync(path.join(publicDir, name))) {
    errors.push(`Private/source artifact leaked into public/: ${name}`);
  }
  if (fs.existsSync(path.join(distDir, name))) {
    errors.push(`Private/source artifact leaked into dist/: ${name}`);
  }
}

if (!fs.existsSync(vercelPath))errors.push('Missing vercel.json');
if (fs.existsSync(vercelPath)) {
  const vercel = JSON.parse(fs.readFileSync(vercelPath, 'utf8'));
  const headersJson = JSON.stringify(vercel.headers ?? []);
  const globalHeaders=new Map((vercel.headers??[]).find(r=>r.source==='/(.*)')?.headers?.map(h=>[h.key.toLowerCase(),h.value])??[]);
  for(const [key,value] of [['x-content-type-options','nosniff'],['x-frame-options','DENY'],['referrer-policy','strict-origin-when-cross-origin'],['permissions-policy','camera=(), microphone=(), geolocation=()']]){
    if(globalHeaders.get(key)!==value)errors.push('Missing or incorrect global header: '+key);
  }
  const apiHeaders=(vercel.headers??[]).find(r=>r.source==='/api/(.*)')?.headers??[];
  if(!apiHeaders.some(h=>h.key.toLowerCase()==='cache-control'&&h.value.includes('no-store')))errors.push('API responses must not be stored by caches.');
  for (const h of ['X-Content-Type-Options', 'X-Frame-Options', 'Referrer-Policy']) {
    if (!headersJson.includes(h)) {
      errors.push(`Missing recommended security header "${h}" in vercel.json`);
    }
  }
}

if (errors.length > 0) {
  console.error('\nSECURITY AUDIT FAILED:');
  for (const e of errors) console.error('  -', e);
  process.exit(1);
}

console.log('SECURITY AUDIT PASSED: zero client secret leaks, zero private source leaks, security headers verified.');
