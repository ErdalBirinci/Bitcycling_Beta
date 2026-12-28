#!/usr/bin/env node
/* Generate every raster icon/splash from the vector mark (icon.svg shapes).
   Outputs:
     root:    icon-192.png, icon-512.png, icon-maskable-512.png, apple-touch-icon.png, favicon-32.png
     assets/: Capacitor Assets custom-mode sources (icon-only/foreground/background, splash, splash-dark) */
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const assets = path.join(root, 'assets');

const GRAD = `<defs>
  <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#34D399"/><stop offset="1" stop-color="#047857"/>
  </linearGradient>
</defs>`;
const GLYPH = `<g fill="none" stroke="#FFFFFF" stroke-width="26" stroke-linecap="round" stroke-linejoin="round">
  <circle cx="146" cy="330" r="76"/>
  <circle cx="366" cy="330" r="76"/>
  <path d="M146 330l68-140h76l42 140"/>
  <path d="M214 190l86 140"/>
  <path d="M240 138h72"/>
</g>
<circle cx="366" cy="330" r="26" fill="#F59E0B"/>`;

/* rounded full icon (same as icon.svg) */
const svgIcon = (size) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">
  ${GRAD}<rect width="512" height="512" rx="116" fill="url(#g)"/>${GLYPH}</svg>`;

/* opaque square icon for platforms that apply their own mask (iOS, maskable PWA) */
const svgSquare = (size, glyphScale = 1) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">
  ${GRAD}<rect width="512" height="512" fill="url(#g)"/>
  <g transform="translate(256 256) scale(${glyphScale}) translate(-256 -256)">${GLYPH}</g></svg>`;

/* adaptive-icon layers: transparent foreground + full-bleed background */
const svgForeground = (size) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">
  <g transform="translate(256 256) scale(0.66) translate(-256 -256)">${GLYPH}</g></svg>`;
const svgBackground = (size) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">
  ${GRAD}<rect width="512" height="512" fill="url(#g)"/></svg>`;

/* splash: 2732×2732 canvas, logo ~22% width */
const svgSplash = (bg) => `<svg xmlns="http://www.w3.org/2000/svg" width="2732" height="2732" viewBox="0 0 2732 2732">
  <rect width="2732" height="2732" fill="${bg}"/>
  <g transform="translate(1366 1366) scale(1.18) translate(-256 -256)">
    ${GRAD}<rect x="-24" y="-24" width="560" height="560" rx="128" fill="url(#g)"/>${GLYPH}
  </g></svg>`;

const render = async (svg, size, out) => {
  await sharp(Buffer.from(svg)).resize(size, size).png({ compressionLevel: 9 }).toFile(path.join(root, out));
  console.log('wrote', out);
};

await mkdir(assets, { recursive: true });

await render(svgIcon(192), 192, 'icon-192.png');
await render(svgIcon(512), 512, 'icon-512.png');
await render(svgSquare(512, 0.78), 512, 'icon-maskable-512.png');
await render(svgSquare(180, 0.84), 180, 'apple-touch-icon.png');
await render(svgIcon(32), 32, 'favicon-32.png');

await render(svgSquare(1024, 0.86), 1024, 'assets/icon-only.png');
await render(svgForeground(1024), 1024, 'assets/icon-foreground.png');
await render(svgBackground(1024), 1024, 'assets/icon-background.png');
await sharp(Buffer.from(svgSplash('#F2F6F4'))).resize(2732, 2732).png({ compressionLevel: 9 }).toFile(path.join(assets, 'splash.png'));
console.log('wrote assets/splash.png');
await sharp(Buffer.from(svgSplash('#0B1412'))).resize(2732, 2732).png({ compressionLevel: 9 }).toFile(path.join(assets, 'splash-dark.png'));
console.log('wrote assets/splash-dark.png');
