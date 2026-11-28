#!/usr/bin/env node
import { readdirSync, statSync } from 'node:fs';
import { join, relative, extname } from 'node:path';
import { execFileSync } from 'node:child_process';

const BUCKET = 'afgan-page-assets';
const PUBLIC_DIR = join(process.cwd(), 'public');
// Keep Draco decoder JS/WASM on same origin to satisfy browser Web Worker Same-Origin Policy
const EXCLUDED_PREFIXES = ['draco/'];
const EXCLUDED_FILES = new Set(['favicon.svg', 'icons.svg']);

const MIME_TYPES = {
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.wasm': 'application/wasm',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8'
};

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const onlyArg = args.find((a) => a.startsWith('--only='));
const onlyPrefix = onlyArg ? onlyArg.slice('--only='.length).replace(/^\/+/, '') : '';

function walkFiles(dir) {
  const results = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const stat = statSync(full);
    if (stat.isDirectory()) {
      results.push(...walkFiles(full));
    } else if (stat.isFile()) {
      results.push({ full, size: stat.size });
    }
  }
  return results;
}

function getCacheControl(key) {
  if (key.toLowerCase().endsWith('.json')) {
    return 'public, max-age=60, s-maxage=60, stale-while-revalidate=300';
  }
  return 'public, max-age=31536000, s-maxage=31536000, immutable';
}

const allFiles = walkFiles(PUBLIC_DIR)
  .map(({ full, size }) => {
    const key = relative(PUBLIC_DIR, full).replace(/\\/g, '/');
    return { full, key, size };
  })
  .filter(({ key }) => {
    if (EXCLUDED_FILES.has(key)) return false;
    if (EXCLUDED_PREFIXES.some((prefix) => key.startsWith(prefix))) return false;
    if (onlyPrefix && !key.startsWith(onlyPrefix)) return false;
    return true;
  })
  .sort((a, b) => a.key.localeCompare(b.key));

if (allFiles.length === 0) {
  console.log('No matching files to upload.');
  process.exit(0);
}

const totalMB = (allFiles.reduce((acc, f) => acc + f.size, 0) / (1024 * 1024)).toFixed(2);
console.log(`${dryRun ? '[DRY RUN] ' : ''}Syncing ${allFiles.length} files (${totalMB} MB) to R2 bucket "${BUCKET}"...`);

const npxCmd = process.platform === 'win32' ? 'npx.cmd' : 'npx';

function quoteWinArg(arg) {
  if (process.platform !== 'win32') return arg;
  if (!/[\s"&|<>^()]/.test(arg)) return arg;
  return `"${arg.replace(/"/g, '\\"')}"`;
}

for (const [index, file] of allFiles.entries()) {
  const ext = extname(file.key).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  const cacheControl = getCacheControl(file.key);
  const sizeLabel = `${(file.size / (1024 * 1024)).toFixed(2)} MB`;

  console.log(`[${index + 1}/${allFiles.length}] ${file.key} (${sizeLabel}, ${contentType})`);

  if (dryRun) continue;

  const wranglerArgs = [
    '--yes',
    'wrangler',
    'r2',
    'object',
    'put',
    `${BUCKET}/${file.key}`,
    '--file',
    file.full,
    '--content-type',
    contentType,
    '--cache-control',
    cacheControl,
    '--remote'
  ].map(quoteWinArg);

  execFileSync(npxCmd, wranglerArgs, {
    stdio: 'inherit',
    shell: process.platform === 'win32'
  });
}

console.log(dryRun ? 'Dry run complete.' : 'All assets synced to Cloudflare R2.');
