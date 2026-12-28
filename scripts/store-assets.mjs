#!/usr/bin/env node
/* Generate store listing graphics from the real app UI.
   Outputs:
     store/android/screenshots/{tr,en}/01-home.jpg ... 06-profile.jpg  (1080x2400, 20:9)
     store/ios/screenshots/{tr,en}/01-home.jpg ... 06-profile.jpg      (1320x2868, 6.9")
     store/android/feature-graphic-{tr,en}.jpg                         (1024x500, no alpha)
     store/android/feature-graphic-1024x500.jpg  (copy of the TR one = default listing)
     store/android/icon-512.png                                        (512x512 PNG with alpha)
   Requires: `node server.js` port 4173 free (the script starts and stops it), Playwright Chromium, sharp.
   Usage: npm run store:assets
   Note: the screenshots show the current DEMO build. Retake them after the UI or claims change. */
import { spawn } from 'node:child_process';
import { mkdir, readFile, writeFile, copyFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'http://127.0.0.1:4173';
const OUT = path.join(ROOT, 'store');
const LANGS = ['tr', 'en'];
const PLATFORMS = {
  android: { viewport: { width: 360, height: 800 }, deviceScaleFactor: 3, dir: 'android', size: '1080x2400' },
  ios: { viewport: { width: 440, height: 956 }, deviceScaleFactor: 3, dir: 'ios', size: '1320x2868' }
};
const CAPTIONS = {
  tr: ['Ana sayfa', 'Sürüş', 'Market', 'Etkinlikler', 'Cüzdan', 'Profil'],
  en: ['Home', 'Ride', 'Market', 'Events', 'Wallet', 'Profile']
};
const TAGLINE = {
  tr: { big: 'Pedal çevir,<br>sanal BTCYC kazan.', pill: 'DEMO · Çevrimdışı bisiklet deneyimi', shot: 'Çevrimdışı çalışır' },
  en: { big: 'Pedal to earn<br>virtual BTCYC.', pill: 'DEMO · Offline cycling experience', shot: 'Works offline' }
};

async function serverUp() {
  try { const r = await fetch(`${BASE}/index.html`); return r.ok; } catch { return false; }
}
async function waitForServer(ms = 10000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await serverUp()) return true;
    await new Promise(r => setTimeout(r, 250));
  }
  return false;
}

async function clearToasts(page) {
  await page.evaluate(() => {
    const t = document.querySelector('#toastRoot');
    if (t) t.innerHTML = '';
    const ic = document.querySelector('#installCard');
    if (ic) ic.hidden = true;
  });
}

async function enterDemo(page, lang) {
  await page.goto(`${BASE}/index.html?lang=${lang}`, { waitUntil: 'load' });
  await page.waitForTimeout(600);
  await page.click('[data-auth-go="demo"]');
  await page.waitForTimeout(900);
  const obSkip = page.locator('#obSkip');
  if (await obSkip.isVisible().catch(() => false)) {
    await obSkip.click();
    await page.waitForTimeout(500);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await clearToasts(page);
}

async function captureViews(page, platform, lang) {
  const dir = path.join(OUT, platform.dir, 'screenshots', lang);
  await mkdir(dir, { recursive: true });
  const files = [];
  const shot = async (name, n) => {
    await clearToasts(page);
    await page.waitForTimeout(350);
    const raw = await page.screenshot({ type: 'png' });
    const file = path.join(dir, `${String(n).padStart(2, '0')}-${name}.jpg`);
    const meta = await sharp(raw).jpeg({ quality: 90, mozjpeg: true }).toFile(file);
    files.push({ file: path.relative(ROOT, file), width: meta.width, height: meta.height });
    console.log(`  ${path.relative(ROOT, file)}  ${meta.width}x${meta.height}`);
  };

  // 01 Home
  await page.click('.tab[data-nav="home"]');
  await page.waitForTimeout(500);
  await page.evaluate(() => { const v = document.querySelector('.views'); if (v) v.scrollTop = 0; window.scrollTo(0, 0); });
  await shot('home', 1);

  // 02 Ride: simulation at 600x for ~3s, then pause so the route + metrics are visible.
  await page.click('.tab[data-nav="ride"]');
  await page.waitForTimeout(500);
  await page.evaluate(() => { const v = document.querySelector('.views'); if (v) v.scrollTop = 0; window.scrollTo(0, 0); });
  const sim = page.locator('#sourceSeg [data-source="sim"]');
  if (await sim.isVisible().catch(() => false)) await sim.click();
  const fast = page.locator('#speedSeg [data-mult="600"]');
  if (await fast.isVisible().catch(() => false)) await fast.click();
  await page.click('#rideToggle');
  await page.waitForTimeout(3200);
  await page.click('#rideToggle'); // pause
  await page.waitForTimeout(900);
  await page.evaluate(() => { const v = document.querySelector('.views'); if (v) v.scrollTop = 0; window.scrollTo(0, 0); });
  await shot('ride', 2);

  // 03 Market
  await page.click('.tab[data-nav="market"]');
  await page.waitForTimeout(600);
  await page.evaluate(() => { const v = document.querySelector('.views'); if (v) v.scrollTop = 0; window.scrollTo(0, 0); });
  await shot('market', 3);

  // 04 Events
  await page.click('.tab[data-nav="events"]');
  await page.waitForTimeout(700);
  await page.evaluate(() => { const v = document.querySelector('.views'); if (v) v.scrollTop = 0; window.scrollTo(0, 0); });
  await shot('events', 4);

  // 05 Wallet (via the balance chip in the top bar)
  await page.click('.balance-chip');
  await page.waitForTimeout(600);
  await page.evaluate(() => { const v = document.querySelector('.views'); if (v) v.scrollTop = 0; window.scrollTo(0, 0); });
  await shot('wallet', 5);

  // 06 Profile
  await page.click('.tab[data-nav="profile"]');
  await page.waitForTimeout(600);
  await page.evaluate(() => { const v = document.querySelector('.views'); if (v) v.scrollTop = 0; window.scrollTo(0, 0); });
  await shot('profile', 6);

  return files;
}

function featureHtml(lang, shotB64, iconB64) {
  const t = TAGLINE[lang];
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    @font-face{font-family:Manrope;src:url(http://127.0.0.1:4173/vendor/fonts/manrope-latin-800.woff2) format('woff2');font-weight:800}
    @font-face{font-family:Manrope;src:url(http://127.0.0.1:4173/vendor/fonts/manrope-latin-500.woff2) format('woff2');font-weight:500}
    @font-face{font-family:Manrope;src:url(http://127.0.0.1:4173/vendor/fonts/manrope-latin-700.woff2) format('woff2');font-weight:700}
    *{box-sizing:border-box;margin:0;padding:0}
    body{width:1024px;height:500px;overflow:hidden;font-family:Manrope,system-ui,sans-serif;color:#f4fbf7;
      background:radial-gradient(900px 600px at 92% 8%,rgba(45,212,160,.38),transparent 62%),
                 radial-gradient(700px 500px at 0% 100%,rgba(250,204,21,.16),transparent 60%),
                 linear-gradient(135deg,#08211a 0%,#0d3328 55%,#0a241d 100%);position:relative}
    body:before{content:"";position:absolute;inset:0;background-image:radial-gradient(rgba(255,255,255,.06) 1px,transparent 1px);background-size:22px 22px;opacity:.6}
    .wrap{position:relative;height:100%;display:flex;align-items:center;padding:0 54px;gap:30px}
    .copy{flex:1;min-width:0}
    .brand{display:flex;align-items:center;gap:14px;margin-bottom:22px}
    .brand img{width:56px;height:56px;border-radius:16px;box-shadow:0 10px 24px rgba(0,0,0,.35)}
    .brand b{font-size:30px;font-weight:800;letter-spacing:-.5px}
    h1{font-size:54px;line-height:1.06;font-weight:800;letter-spacing:-1.6px;margin-bottom:20px}
    h1 span{color:#5eead4}
    .pill{display:inline-flex;align-items:center;gap:9px;padding:10px 18px;border-radius:999px;background:rgba(94,234,212,.14);
      border:1px solid rgba(94,234,212,.42);color:#a7f3d0;font-size:19px;font-weight:700}
    .dot{width:9px;height:9px;border-radius:50%;background:#5eead4}
    .foot{margin-top:22px;font-size:17px;font-weight:500;color:rgba(226,245,236,.72)}
    .phone{flex:none;width:255px;height:452px;border-radius:38px;background:#0a0f0e;border:7px solid #1e2b27;
      box-shadow:0 30px 70px rgba(0,0,0,.55),0 0 0 1px rgba(255,255,255,.08) inset;transform:rotate(3deg);overflow:hidden;margin-right:10px}
    .phone img{width:100%;height:100%;object-fit:cover;object-position:top center;display:block}
    .glow{position:absolute;right:70px;top:30px;width:300px;height:440px;border-radius:50%;background:rgba(16,185,129,.28);filter:blur(60px)}
  </style></head><body><div class="glow"></div><div class="wrap">
    <div class="copy">
      <div class="brand"><img src="data:image/png;base64,${iconB64}" alt=""><b>Bitcycling</b></div>
      <h1>${t.big}</h1>
      <div class="pill"><span class="dot"></span>${t.pill}</div>
      <div class="foot">${lang === 'tr' ? 'Sanal ödüller · Yerel kayıt · Türkçe ve İngilizce' : 'Virtual rewards · Local-only data · English and Turkish'}</div>
    </div>
    <div class="phone"><img src="data:image/png;base64,${shotB64}" alt=""></div>
  </div></body></html>`;
}

async function makeFeatureGraphics(browser) {
  const icon = await readFile(path.join(ROOT, 'assets', 'icon-only.png'));
  const iconB64 = icon.toString('base64');
  const dir = path.join(OUT, 'android');
  await mkdir(dir, { recursive: true });
  for (const lang of LANGS) {
    const shotPath = path.join(OUT, 'ios', 'screenshots', lang, '01-home.jpg');
    const shotB64 = (await readFile(shotPath)).toString('base64');
    const page = await browser.newPage({ viewport: { width: 1024, height: 500 }, deviceScaleFactor: 1 });
    await page.setContent(featureHtml(lang, shotB64, iconB64), { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(350);
    const raw = await page.screenshot({ type: 'png' });
    await page.close();
    const file = path.join(dir, `feature-graphic-${lang}.jpg`);
    const meta = await sharp(raw).flatten({ background: '#0a241d' }).jpeg({ quality: 92, mozjpeg: true }).toFile(file);
    console.log(`  ${path.relative(ROOT, file)}  ${meta.width}x${meta.height}  (JPEG, no alpha)`);
  }
  const def = path.join(dir, 'feature-graphic-1024x500.jpg');
  await copyFile(path.join(dir, 'feature-graphic-tr.jpg'), def);
  console.log(`  ${path.relative(ROOT, def)}  (default listing = TR)`);
}

async function makeIcon() {
  const src = path.join(ROOT, 'icon-512.png');
  const dstDir = path.join(OUT, 'android');
  await mkdir(dstDir, { recursive: true });
  const dst = path.join(dstDir, 'icon-512.png');
  const meta = await sharp(src).png().toFile(dst);
  console.log(`  ${path.relative(ROOT, dst)}  ${meta.width}x${meta.height}  ${meta.format}  alpha=${meta.hasAlpha}  ${meta.size} bytes`);
  if (meta.width !== 512 || meta.height !== 512 || !meta.hasAlpha || meta.format !== 'png') {
    throw new Error('Store icon must be 512x512 PNG with alpha (32-bit).');
  }
  if (meta.size > 1024 * 1024) throw new Error('Store icon must be <= 1 MB.');
}

async function main() {
  if (!(await serverUp())) {
    spawn(process.execPath, ['server.js'], { cwd: ROOT, stdio: 'ignore' });
    if (!(await waitForServer())) throw new Error('Local server did not start on port 4173.');
  }
  const browser = await chromium.launch();
  try {
    for (const [name, platform] of Object.entries(PLATFORMS)) {
      console.log(`\n${name.toUpperCase()} screenshots (${platform.size}):`);
      for (const lang of LANGS) {
        const ctx = await browser.newContext({
          viewport: platform.viewport,
          deviceScaleFactor: platform.deviceScaleFactor,
          isMobile: true,
          hasTouch: true,
          locale: lang === 'tr' ? 'tr-TR' : 'en-US'
        });
        const page = await ctx.newPage();
        await enterDemo(page, lang);
        const files = await captureViews(page, platform, lang);
        for (const f of files) {
          const want = platform.size.split('x').map(Number);
          if (f.width !== want[0] || f.height !== want[1]) throw new Error(`${f.file}: got ${f.width}x${f.height}, want ${platform.size}`);
        }
        await ctx.close();
      }
    }
    console.log('\nFeature graphics (1024x500):');
    await makeFeatureGraphics(browser);
    console.log('\nApp icon (512x512 PNG, alpha):');
    await makeIcon();
    console.log('\nDone. Captions: TR ' + CAPTIONS.tr.join(' / ') + ' | EN ' + CAPTIONS.en.join(' / '));
  } finally {
    await browser.close();
  }
}
main().catch(err => { console.error(err); process.exit(1); });
