#!/usr/bin/env node
/* Refresh the self-hosted vendor libraries and web fonts in vendor/.
   Everything the app needs at runtime is stored in this repository so the
   PWA and the native apps work offline without third-party CDNs. */
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const vendor = path.join(root, 'vendor');

const FILES = [
  ['leaflet/leaflet.js', 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'],
  ['leaflet/leaflet.css', 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'],
  ['leaflet/images/marker-icon.png', 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png'],
  ['leaflet/images/marker-icon-2x.png', 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png'],
  ['leaflet/images/marker-shadow.png', 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png'],
  ['leaflet/images/layers.png', 'https://unpkg.com/leaflet@1.9.4/dist/images/layers.png'],
  ['leaflet/images/layers-2x.png', 'https://unpkg.com/leaflet@1.9.4/dist/images/layers-2x.png'],
  ['leaflet/LICENSE', 'https://unpkg.com/leaflet@1.9.4/LICENSE'],
  ['jsqr/jsQR.js', 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js'],
  ['jsqr/LICENSE', 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/LICENSE'],
  ['three/three.min.js', 'https://unpkg.com/three@0.160.0/build/three.min.js'],
  ['three/LICENSE', 'https://unpkg.com/three@0.160.0/LICENSE']
];

/* Google Fonts: keep latin + latin-ext subsets and rewrite the URLs locally */
const FONT_CSS_URL =
  'https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800;900&family=Space+Grotesk:wght@500;600;700&display=swap';
const KEEP_SUBSETS = new Set(['latin', 'latin-ext']);
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

async function fetchOk(url) {
  const res = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res;
}

async function main() {
  for (const [rel, url] of FILES) {
    const dest = path.join(vendor, rel);
    await mkdir(path.dirname(dest), { recursive: true });
    const res = await fetchOk(url);
    const buf = Buffer.from(await res.arrayBuffer());
    await writeFile(dest, buf);
    console.log(`saved vendor/${rel} (${buf.length} bytes)`);
  }

  const css = await (await fetchOk(FONT_CSS_URL)).text();
  const blocks = css.split('/*').slice(1);
  const out = ['/* Self-hosted web fonts (Manrope, Space Grotesk) — SIL Open Font License 1.1 */'];
  const fontsDir = path.join(vendor, 'fonts');
  await mkdir(fontsDir, { recursive: true });
  for (const block of blocks) {
    const subset = block.slice(0, block.indexOf('*/')).trim();
    if (!KEEP_SUBSETS.has(subset)) continue;
    const family = /font-family:\s*'([^']+)'/.exec(block)?.[1];
    const weight = /font-weight:\s*(\d+)/.exec(block)?.[1];
    const style = /font-style:\s*(\w+)/.exec(block)?.[1] || 'normal';
    const url = /url\((https:\/\/[^)]+\.woff2)\)/.exec(block)?.[1];
    if (!family || !weight || !url || style !== 'normal') continue;
    const slug = family.toLowerCase().replace(/\s+/g, '-');
    const file = `${slug}-${weight}-${subset}.woff2`;
    const res = await fetchOk(url);
    const buf = Buffer.from(await res.arrayBuffer());
    await writeFile(path.join(fontsDir, file), buf);
    out.push(block.replace(/^\s*[^*]*\*\/\s*/, '').replace(url, `fonts/${file}`).trim());
    console.log(`saved vendor/fonts/${file} (${buf.length} bytes)`);
  }
  await writeFile(path.join(vendor, 'fonts.css'), out.join('\n\n') + '\n');

  /* licenses for the two font families (OFL 1.1) */
  for (const [rel, url] of [
    ['licenses/Manrope-OFL.txt', 'https://raw.githubusercontent.com/google/fonts/main/ofl/manrope/OFL.txt'],
    ['licenses/SpaceGrotesk-OFL.txt', 'https://raw.githubusercontent.com/google/fonts/main/ofl/spacegrotesk/OFL.txt']
  ]) {
    const dest = path.join(vendor, rel);
    await mkdir(path.dirname(dest), { recursive: true });
    await writeFile(dest, Buffer.from(await (await fetchOk(url)).arrayBuffer()));
    console.log(`saved vendor/${rel}`);
  }
  console.log('vendor refresh complete');
}

main().catch(err => { console.error(err); process.exit(1); });
