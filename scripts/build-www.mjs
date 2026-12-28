#!/usr/bin/env node
/* Stage the deployable web build in www/ for `npx cap sync`.
   Only runtime files are copied (no docs, screenshots, scripts, server.js or
   the investor deck), so the Android/iOS packages stay small. */
import { cp, mkdir, rm, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'www');

const FILES = [
  'index.html', 'web.html', 'privacy.html', 'privacy-tr.html', 'terms.html', 'kvkk.html',
  'styles.css', 'app.js', 'api.js', 'i18n.js', 'native.js', 'three-scene.js',
  'web.css', 'web.js', 'pixel-video.js',
  'manifest.webmanifest', 'sw.js', 'icon.svg',
  'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png', 'favicon-32.png'
];
const DIRS = ['vendor'];

async function main() {
  for (const f of FILES) {
    try { await stat(path.join(root, f)); }
    catch { throw new Error(`Missing runtime file: ${f}`); }
  }
  await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });
  for (const f of FILES) await cp(path.join(root, f), path.join(out, f));
  for (const d of DIRS) await cp(path.join(root, d), path.join(out, d), { recursive: true });
  console.log(`www/ staged: ${FILES.length} files + ${DIRS.join(', ')}`);
}
main().catch(err => { console.error(err); process.exit(1); });
