/* Bitcycling — browser smoke test (Playwright + Chromium headless)
   Covers: self-hosted vendor libraries, demo sign-in, all 5 tabs, EN/TR toggle,
   PWA offline reload, landing calculator + user panel, privacy page, console errors.
   Run: node test-smoke.js   (needs `npx playwright install chromium` once) */
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');

const PORT = 4173;
const BASE = `http://127.0.0.1:${PORT}`;
const results = [];
const ok = (name, pass, info = '') => { results.push({ name, pass, info }); console.log(`  [${pass ? 'PASS' : 'FAIL'}] ${name}${info ? '  (' + info + ')' : ''}`); };

/* ignore console noise that only means "this network resource/tile could not load" */
const IGNORE = /Failed to load resource|net::ERR|ERR_INTERNET_DISCONNECTED|tile\.openstreetmap|WebGL|GPU stall|Autoplay/i;

function watch(page, bucket) {
  page.on('pageerror', e => bucket.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !IGNORE.test(m.text())) bucket.push('console: ' + m.text()); });
}

async function main() {
  const server = spawn(process.execPath, ['server.js'], { cwd: __dirname, stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 900));
  const browser = await chromium.launch();
  try {
    /* ---------- 1. PWA (index.html) ---------- */
    console.log('\nPWA');
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    const errs = [];
    watch(page, errs);
    await page.goto(`${BASE}/index.html`, { waitUntil: 'load' });
    await page.waitForTimeout(500);

    const libs = await page.evaluate(() => ({
      leaflet: typeof L !== 'undefined' && !!L.map,
      jsqr: typeof jsQR === 'function',
      three: typeof THREE !== 'undefined',
      nativeBridge: !!(window.BCNative && window.BCNative.isNative === false),
      manrope: document.fonts ? document.fonts.check('700 16px Manrope') : null
    }));
    ok('vendor: Leaflet yerel yuklendi', libs.leaflet);
    ok('vendor: jsQR yerel yuklendi', libs.jsqr);
    ok('vendor: Three.js yerel yuklendi', libs.three);
    ok('native.js web modunda no-op', libs.nativeBridge);
    ok('font: Manrope oz-yuklenen woff2', libs.manrope !== false, String(libs.manrope));

    await page.click('[data-auth-go="demo"]');
    await page.waitForSelector('#appScreen:not([hidden])', { timeout: 5000 });
    await page.waitForTimeout(900);
    if (await page.isVisible('#onboarding')) { await page.click('#obSkip'); await page.waitForTimeout(200); }
    const bal = (await page.textContent('#heroBalance')).trim();
    ok('demo giris: bakiye 13.75', bal === '13.75', bal);
    const avatar = await page.textContent('#homeAvatar');
    ok('home: avatar bas harfleri', avatar.trim().startsWith('A'), avatar.trim());

    for (const v of ['ride', 'market', 'events', 'profile', 'home']) {
      await page.click(`.tab[data-nav="${v}"]`);
      await page.waitForTimeout(180);
      const active = await page.locator(`.view.is-active[data-view="${v}"]`).count();
      ok(`tab: ${v} acildi`, active === 1);
    }
    await page.click('.balance-chip');
    await page.waitForTimeout(180);
    ok('cuzdan: bakiye cipinden acildi', await page.locator('.view.is-active[data-view="wallet"]').count() === 1);

    await page.click('.tab[data-nav="market"]');
    await page.waitForTimeout(150);
    const products = await page.locator('#productGrid > *').count();
    ok('market: urunler render edildi', products >= 16, String(products));
    await page.click('.tab[data-nav="events"]');
    await page.waitForTimeout(150);
    const clubs = await page.locator('#clubList [data-club]').count();
    ok('events: kulüpler render edildi', clubs === 3, String(clubs));
    await page.click('.balance-chip');
    await page.waitForTimeout(150);
    const wallet = (await page.textContent('#walletAddr')).trim();
    ok('wallet: BCYC adresi üretildi', /^BCYC-[0-9A-F]{4}-[0-9A-F]{4}$/.test(wallet), wallet);

    await page.click('.tab[data-nav="profile"]');
    await page.waitForTimeout(150);
    await page.click('#langRow');
    await page.waitForTimeout(200);
    const langVal = (await page.textContent('#langVal')).trim();
    const trOk = await page.evaluate(() => window.getLang() === 'tr' && window.t('Wallet') === 'Cüzdan');
    ok('i18n: EN → TR gecisi', langVal === 'TR' && trOk, langVal);
    await page.click('#langRow');
    await page.waitForTimeout(200);
    const enOk = await page.evaluate(() => window.getLang() === 'en' && window.t('Wallet') === 'Wallet');
    ok('i18n: TR → EN donusu', enOk);

    /* ride engine (simulation, 600× for a quick tick) */
    await page.click('.tab[data-nav="ride"]');
    await page.waitForTimeout(150);
    await page.click('#sourceSeg [data-source="sim"]');
    await page.click('#speedSeg [data-mult="600"]');
    await page.click('#rideToggle');
    await page.waitForTimeout(2300);
    const rideKm = parseFloat(await page.textContent('#rideKm'));
    ok('ride: simülasyon mesafe üretiyor', rideKm > 0, rideKm + ' km');
    await page.click('#rideToggle'); // pause
    await page.waitForTimeout(200);

    /* service worker + offline shell */
    const sw = await page.evaluate(async () => {
      if (!('serviceWorker' in navigator)) return { supported: false };
      try {
        const reg = await Promise.race([
          navigator.serviceWorker.ready,
          new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 8000))
        ]);
        return { supported: true, active: !!reg.active, cache: await caches.has('bitcycling-v10') };
      } catch (e) { return { supported: true, active: false, error: e.message }; }
    });
    ok('PWA: service worker aktif', sw.supported && sw.active, JSON.stringify(sw));
    await page.waitForTimeout(400);
    await ctx.setOffline(true);
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(600);
    const offline = await page.evaluate(() => ({
      app: !!window.BCNative && typeof L !== 'undefined' && typeof window.t === 'function',
      screen: !document.getElementById('appScreen').hidden,
      balance: (document.getElementById('heroBalance') || {}).textContent || ''
    }));
    ok('PWA: cevrimdisi yeniden yukleme calisiyor', offline.app && offline.screen, JSON.stringify(offline));
    await ctx.setOffline(false);
    ok('PWA: konsol/JS hatasi yok', errs.length === 0, errs.slice(0, 3).join(' | '));
    await ctx.close();

    /* ---------- 2. Landing + panel (web.html) ---------- */
    console.log('\nLanding + panel');
    const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const p2 = await ctx2.newPage();
    const errs2 = [];
    watch(p2, errs2);
    await p2.goto(`${BASE}/web.html`, { waitUntil: 'load' });
    await p2.waitForTimeout(500);
    const landing = await p2.evaluate(() => ({
      sections: document.querySelectorAll('#landing section').length,
      three: typeof THREE !== 'undefined',
      scene: !!(window.Bitcycling3D && !window.__threeFailed && document.getElementById('threeBgLanding')),
      products: document.querySelectorAll('#affordChips .afford-card').length,
      film: !!document.getElementById('filmCanvas')
    }));
    ok('landing: bolumler render edildi', landing.sections >= 10, String(landing.sections));
    ok('landing: Three.js yerel yuklendi', landing.three);
    ok('landing: 3D arka plan sahnesi baslatildi', landing.scene);
    ok('landing: hesaplayici 14 urun karti', landing.products === 14, String(landing.products));
    await p2.fill('#calcKm', '300');
    await p2.dispatchEvent('#calcKm', 'input');
    const calc = await p2.evaluate(() => ({
      week: document.getElementById('calcWeekBtc').textContent,
      month: document.getElementById('calcMonthBtc').textContent
    }));
    ok('landing: hesaplayici 300 km → 15.00 / 64.95 BTCYC', calc.week === '15.00' && calc.month === '64.95', JSON.stringify(calc));
    await p2.click('#demoBtn');
    await p2.waitForSelector('#panel:not([hidden])', { timeout: 5000 });
    await p2.waitForTimeout(300);
    const panel = await p2.evaluate(() => ({
      kpis: document.querySelectorAll('#kpis .kpi').length,
      badges: document.querySelectorAll('#pBadges .badge').length,
      quests: document.querySelectorAll('#pQuests .q-row').length,
      wallet: document.getElementById('pWallet').textContent
    }));
    ok('panel: 6 KPI', panel.kpis === 6, String(panel.kpis));
    ok('panel: 11 rozet', panel.badges === 11, String(panel.badges));
    ok('panel: 4 gorev', panel.quests === 4, String(panel.quests));
    ok('panel: cuzdan kimligi', /^BCYC-/.test(panel.wallet), panel.wallet);
    ok('landing/panel: konsol/JS hatasi yok', errs2.length === 0, errs2.slice(0, 3).join(' | '));
    await ctx2.close();

    /* ---------- 3. Privacy policy ---------- */
    console.log('\nPrivacy');
    const ctx3 = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const p3 = await ctx3.newPage();
    const errs3 = [];
    watch(p3, errs3);
    await p3.goto(`${BASE}/privacy.html`, { waitUntil: 'load' });
    const priv = await p3.evaluate(() => ({
      h1: document.querySelector('h1').textContent.trim(),
      tables: document.querySelectorAll('table').length
    }));
    ok('privacy: sayfa acildi', priv.h1 === 'Privacy Policy' && priv.tables >= 1, priv.h1);
    ok('privacy: konsol/JS hatasi yok', errs3.length === 0, errs3.slice(0, 3).join(' | '));
    await ctx3.close();
  } finally {
    await browser.close();
    server.kill();
  }

  const pass = results.filter(r => r.pass).length, fail = results.filter(r => !r.pass).length;
  console.log(`\n${pass} PASS / ${fail} FAIL`);
  process.exit(fail ? 1 : 0);
}

main().catch(e => { console.error(e); process.exit(1); });
