/* Bitcycling — i18n coverage test.
   Proves there is no missing Turkish translation in:
   - the landing page (web.html) and user panel (web.js),
   - the investor deck (investor-deck.html) and pixel film text (pixel-video.js),
   - the PWA shell (index.html) and its dynamic texts (app.js),
   - iOS permission prompts (Info.plist + tr.lproj/InfoPlist.strings).

   Static checks always run:  node test-i18n.js --static
   Full check (needs Playwright Chromium):  node test-i18n.js
   The browser part switches every page/view to Turkish and compares the
   rendered DOM with the English snapshot. Any string that stayed English
   and is not an allowed brand, unit, name, code or URL fails the test. */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { spawn } = require('child_process');

const ROOT = __dirname;
const BASE = 'http://127.0.0.1:4173';
const STATIC_ONLY = process.argv.includes('--static');

const results = [];
const ok = (name, pass, info = '') => {
  results.push({ name, pass, info });
  console.log(`  [${pass ? 'PASS' : 'FAIL'}] ${name}${info ? '  (' + info + ')' : ''}`);
};

/* ---------- shared helpers ---------- */
const norm = s => String(s == null ? '' : s).replace(/[\s\u00a0]+/g, ' ').trim();

/* Words that may stay identical in Turkish: brands, units, people, cities, stores. */
const ALLOW_WORDS = new Set([
  'Bitcycling', 'BTCYC', 'GPS', 'QR', '2FA', 'XP', 'km', 'km/h', 'SAFE', 'CEO', 'CTO', 'PWA', 'PDF', 'Lv',
  'Demo', 'Panel', 'Bonus', 'Transfer', 'Euro', 'PayPal', 'OpenStreetMap', 'Bitcycling_Beta',
  'Manrope', 'Space', 'Grotesk', 'Windows', 'Chrome', 'Android', 'Safari', 'iPhone', 'Browser', 'Linux', 'Mac',
  'Istanbul', 'Ankara', 'Izmir', 'Berlin', 'Amsterdam', 'Riverside', 'Bosphorus', 'Vondelpark',
  'Tempelhof', 'Tempelhofer', 'Feld', 'Tanglers',
  'Alex', 'Morgan', 'Sara', 'Max', 'Reed', 'Ella', 'Kara', 'Demir', 'Nolan', 'West', 'Arda', 'Zoe', 'Chris',
  'Kevin', 'Grant', 'Deniz', 'Yılmaz', 'Weber', 'Jansen', 'Dijk', 'van', 'Stone', 'Bruno', 'Amy', 'Turan',
  'Dana', 'Cruz', 'Eva', 'Polat',
  'Vento', 'Helmets', 'PedalWear', 'LumenRide', 'TrailWorks', 'FuelLab', 'NovaCycle', 'LockForge', 'EN', 'TR',
  'BITCYCLING', 'KM', 'SA', 'H'
]);
const ALLOW_LOWER = new Set([...ALLOW_WORDS].map(w => w.toLowerCase()));
function isAllowed(s) {
  const v = norm(s);
  if (!/[A-Za-z]/.test(v)) return true;
  if (ALLOW_WORDS.has(v)) return true;
  if (/^https?:\/\/\S+$/i.test(v)) return true;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return true;
  if (/^BCYC-/i.test(v)) return true;                              // wallet code / placeholder
  if (/^@[\w.]+$/.test(v)) return true;                           // handles
  if (/^[@\w.-]+\s*·\s*BCYC-[0-9A-F-]+$/i.test(v)) return true;
  if (/^\S+\.(?:io|app|com|html|png|jpg)\S*$/i.test(v)) return true;
  if (/^[a-z0-9_-]+\.[a-z0-9_.-]+$/.test(v)) return true;          // e.g. bitcycling.v1
  if (/^[A-Z]{2}\d[A-Z0-9]{0,4}$/.test(v)) return true;           // invite / transaction codes (ALEX7)
  if (/^(?:[A-Z]{1,2}|[A-Z]\.?)$/.test(v)) return true;            // initials, EN/TR toggle
  const words = v.replace(/[’']s\b/g, '').match(/[A-Za-zÇĞİÖŞÜçğıöşü]+/g) || [];
  if (!words.length) return true;
  return words.every(w => w.length === 1 || ALLOW_LOWER.has(w.toLowerCase()));
}

function loadEngine() {
  const sandbox = {
    window: null,
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    location: { search: '' },
    document: {
      readyState: 'complete', documentElement: {}, addEventListener() {},
      querySelectorAll: () => [], getElementById: () => null
    },
    URLSearchParams, console, WeakMap, CustomEvent: function () {}
  };
  sandbox.window = sandbox;
  sandbox.window.addEventListener = () => {};
  sandbox.window.dispatchEvent = () => {};
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'i18n.js'), 'utf8'), sandbox);
  sandbox.setLang('tr');
  return sandbox;
}

function decodeEntities(s) {
  return String(s)
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&rarr;/g, '→')
    .replace(/&times;/g, '×').replace(/&hellip;/g, '…')
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)));
}

/* Every visible source string of an HTML file: text nodes + translatable attributes. */
function htmlStrings(file) {
  let s = fs.readFileSync(path.join(ROOT, file), 'utf8');
  s = s.replace(/<!--[\s\S]*?-->/g, ' ').replace(/<script\b[\s\S]*?<\/script>/gi, ' ').replace(/<style\b[\s\S]*?<\/style>/gi, ' ');
  const out = [];
  for (const part of s.split(/<[^>]*>/)) {
    const v = norm(decodeEntities(part));
    if (/[A-Za-z]/.test(v)) out.push(v);
  }
  const attr = /\b(?:placeholder|title|aria-label|alt)\s*=\s*"([^"]*)"/gi;
  let m;
  while ((m = attr.exec(s))) {
    const v = norm(decodeEntities(m[1]));
    if (/[A-Za-z]/.test(v)) out.push(v);
  }
  return [...new Set(out)];
}

/* ---------- static checks ---------- */
function runStatic() {
  console.log('\nStatic dictionary & source coverage');
  const sandbox = loadEngine();
  const dict = sandbox.I18N.tr;
  const pats = sandbox.I18N_PATTERNS.tr;
  const tr = s => sandbox.translateUI(norm(s));

  const badEntries = Object.entries(dict).filter(([k, v]) => typeof v !== 'string' || !v.trim() || norm(k) === '' || v === k);
  ok('i18n.js: sözlük girdileri geçerli (boş/aynı çeviri yok)', badEntries.length === 0,
    `${Object.keys(dict).length} girdi, ${pats.length} desen` + (badEntries.length ? ' · ' + JSON.stringify(badEntries.slice(0, 3)) : ''));

  const missing = [];
  for (const file of ['web.html', 'investor-deck.html', 'index.html']) {
    for (const src of htmlStrings(file)) {
      if (tr(src) === src && !isAllowed(src)) missing.push(file + ': ' + src);
    }
  }
  ok('HTML: landing, sunum ve uygulama kabuğunda eksik çeviri yok', missing.length === 0,
    missing.length ? missing.length + ' eksik: ' + missing.slice(0, 4).map(x => JSON.stringify(x)).join(', ') : '3 sayfa');

  /* literal UI calls in app.js / web.js */
  const jsMissing = [];
  const jsChecked = { count: 0 };
  const checkLiteral = (file, where, raw) => {
    const txt = norm(String(raw).replace(/\\'/g, "'").replace(/\\"/g, '"').replace(/\\n/g, ' '));
    if (!/[A-Za-z]{2,}/.test(txt)) return;
    jsChecked.count++;
    if (tr(txt) === txt && !isAllowed(txt)) jsMissing.push(`${file} ${where}: ${JSON.stringify(txt)}`);
  };
  for (const file of ['app.js', 'web.js']) {
    const s = fs.readFileSync(path.join(ROOT, file), 'utf8');
    for (const m of s.matchAll(/\b(toast|notify|msg)\(\s*(['"])((?:\\.|(?!\2)[^\\])*?)\2\s*([,)])/g)) checkLiteral(file, m[1], m[3]);
    for (const m of s.matchAll(/emptyIll\(\s*(['"])(?:\\.|(?!\1)[^\\])*?\1\s*,\s*(['"])((?:\\.|(?!\2)[^\\])*?)\2\s*,\s*(['"])((?:\\.|(?!\3)[^\\])*?)\3/g)) {
      checkLiteral(file, 'emptyIll', m[3]); checkLiteral(file, 'emptyIll', m[5]);
    }
    for (const m of s.matchAll(/document\.title\s*=\s*(['"])((?:\\.|(?!\1)[^\\])*?)\1/g)) checkLiteral(file, 'title', m[2]);
    for (const m of s.matchAll(/setAttribute\(\s*['"]aria-label['"]\s*,\s*(['"])((?:\\.|(?!\1)[^\\])*?)\1/g)) checkLiteral(file, 'aria-label', m[2]);
  }
  ok('JS: toast/notify/modal/başlık sabit metinleri çevrili', jsMissing.length === 0,
    `${jsChecked.count} metin` + (jsMissing.length ? ' · ' + jsMissing.slice(0, 4).join(' | ') : ''));

  /* pixel film canvas text */
  const filmMissing = [];
  let filmCount = 0;
  const pv = fs.readFileSync(path.join(ROOT, 'pixel-video.js'), 'utf8');
  for (const m of pv.matchAll(/\b(?:drawText|typeText|caption|hudTag)\(\s*(['"])((?:\\.|(?!\1)[^\\])*?)\1/g)) {
    const txt = norm(m[2]);
    if (!/[A-Za-z]{2,}/.test(txt)) continue;
    filmCount++;
    if (tr(txt) === txt && !isAllowed(txt)) filmMissing.push(txt);
  }
  ok('pixel-video.js: film yazıları çevrili', filmMissing.length === 0,
    `${filmCount} metin` + (filmMissing.length ? ' · ' + filmMissing.slice(0, 5).join(' | ') : ''));

  /* dynamic pattern smoke: representative interpolated outputs */
  const dynamic = [
    'Ride completed · 21.2 km · 1 hr 14 min',
    'Ride completed · 21.2 km · 5 min',
    'Quest reward: Pedal 10 km · +0.50 BTCYC',
    '+2.00 BTCYC · Ride credit · 20 km',
    'Quest complete! +0.50 BTCYC · +30 XP',
    'You joined Bosphorus Breakaways — your km now count toward the weekly board.',
    'Monthly goal 300 km · you: 62.4 km · rank: 3.',
    '★ Lv.3 City Rider',
    'Average 114.3 km a day — you\'re above the 100 km daily cap. 100 km a week won\'t turn into credit; drop to 700 km a week and you\'ll earn the same.',
    'Limit 40 km/h',
    'Transfer → Sara Demir',
    'Mar 12, 26'
  ];
  const dynMissing = dynamic.filter(s => tr(s) === s && !isAllowed(s));
  ok('Dinamik metin desenleri örnekleri çevriliyor', dynMissing.length === 0,
    `${dynamic.length} örnek` + (dynMissing.length ? ' · ' + dynMissing.slice(0, 3).join(' | ') : ''));

  /* page wiring */
  const web = fs.readFileSync(path.join(ROOT, 'web.html'), 'utf8');
  const deck = fs.readFileSync(path.join(ROOT, 'investor-deck.html'), 'utf8');
  const idx = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const wired =
    /<script src="i18n\.js"><\/script>\s*<script src="web\.js"><\/script>/.test(web) && /data-lang-toggle/.test(web) &&
    /<script src="i18n\.js"><\/script>\s*<script src="deck\.js"><\/script>/.test(deck) && /data-lang-toggle/.test(deck) &&
    /<script src="i18n\.js"><\/script>\s*<script src="app\.js"><\/script>/.test(idx);
  ok('Sayfalar i18n.js ve dil değiştiriciye bağlı', wired);

  /* iOS permission prompts */
  console.log('\niOS izin metinleri');
  const plist = fs.readFileSync(path.join(ROOT, 'ios/App/App/Info.plist'), 'utf8');
  const stringsPath = path.join(ROOT, 'ios/App/App/tr.lproj/InfoPlist.strings');
  const strings = fs.existsSync(stringsPath) ? fs.readFileSync(stringsPath, 'utf8') : '';
  const plistKeys = ['NSLocationWhenInUseUsageDescription', 'NSCameraUsageDescription', 'NSPhotoLibraryUsageDescription'];
  const en = {};
  for (const k of plistKeys) {
    const m = new RegExp('<key>' + k + '</key>\\s*<string>([\\s\\S]*?)</string>').exec(plist);
    en[k] = m ? m[1].trim() : '';
  }
  const trStrings = {};
  for (const m of strings.matchAll(/"([^"]+)"\s*=\s*"((?:\\.|[^"])*)";/g)) trStrings[m[1]] = m[2];
  const permOk = plistKeys.every(k => en[k] && trStrings[k] && trStrings[k] !== en[k] && /[çğıİöşüÇĞÖŞÜ]/.test(trStrings[k]));
  const extraKeys = Object.keys(trStrings).filter(k => !plistKeys.includes(k));
  ok('InfoPlist.strings: 3 izin metninin Türkçesi var', permOk && extraKeys.length === 0,
    Object.keys(trStrings).join(', ') || 'dosya yok');
  const pbx = fs.readFileSync(path.join(ROOT, 'ios/App/App.xcodeproj/project.pbxproj'), 'utf8');
  const pbxOk = /tr\.lproj\/InfoPlist\.strings/.test(pbx) && /InfoPlist\.strings in Resources/.test(pbx) &&
    /knownRegions = \([^)]*\btr\b/s.test(pbx);
  ok('Xcode projesi InfoPlist.strings (tr) kaynağını içeriyor', pbxOk);
}

/* ---------- browser checks ---------- */
const snapFn = () => {
  const out = [];
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
  while (w.nextNode()) {
    const n = w.currentNode, p = n.parentElement;
    if (!p || /^(SCRIPT|STYLE|NOSCRIPT)$/.test(p.tagName)) continue;
    const t = n.nodeValue.replace(/[\s\u00a0]+/g, ' ').trim();
    if (t && /[A-Za-z]/.test(t)) out.push(t);
  }
  document.querySelectorAll('[placeholder],[title],[aria-label],[alt]').forEach(el => {
    for (const a of ['placeholder', 'title', 'aria-label', 'alt']) {
      const v = el.getAttribute(a);
      if (v && /[A-Za-z]/.test(v)) out.push(v.replace(/[\s\u00a0]+/g, ' ').trim());
    }
  });
  return [...new Set(out)];
};

let missingTotal = [];
async function compareState(page, label, switchLang = 'fn') {
  const before = await page.evaluate(snapFn);
  if (switchLang === 'click') await page.click('[data-lang-toggle]');
  else await page.evaluate(() => window.setLang('tr'));
  await page.waitForTimeout(360);
  const after = await page.evaluate(snapFn);
  const afterSet = new Set(after);
  const missing = before.filter(s => afterSet.has(s) && !isAllowed(s));
  ok(`TR: ${label}`, missing.length === 0, missing.length ? missing.slice(0, 4).map(x => JSON.stringify(x)).join(', ') : `${before.length} metin`);
  missing.forEach(s => missingTotal.push(label + ': ' + s));
  if (switchLang === 'click') await page.click('[data-lang-toggle]');
  else await page.evaluate(() => window.setLang('en'));
  await page.waitForTimeout(160);
}

async function runBrowser() {
  const { chromium } = require('playwright');
  const server = spawn(process.execPath, ['server.js'], { cwd: ROOT, stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 900));
  const browser = await chromium.launch();
  const errors = [];
  const watch = page => page.on('pageerror', e => errors.push(e.message));
  try {
    /* 1. landing + panel */
    console.log('\nLanding page & user panel (web.html)');
    let ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    let page = await ctx.newPage(); watch(page);
    await page.goto(`${BASE}/web.html`, { waitUntil: 'load' });
    await page.waitForTimeout(550);
    ok('landing: varsayılan dil İngilizce', await page.evaluate(() => window.getLang() === 'en' && document.documentElement.lang === 'en'));
    await compareState(page, 'landing sayfası', 'click');
    ok('landing: dil düğmesi TR yazıyor ve geri dönüş çalışıyor',
      await page.evaluate(() => window.getLang() === 'en' && document.querySelector('[data-lang-toggle]').textContent.trim() === 'TR'));
    await page.click('[data-lang-toggle]');
    await page.waitForTimeout(300);
    await page.locator('#calcKm').fill('800'); await page.locator('#calcKm').dispatchEvent('input'); await page.waitForTimeout(250);
    const noteOver = await page.textContent('#calcNoteTxt');
    await page.locator('#calcKm').fill('300'); await page.locator('#calcKm').dispatchEvent('input'); await page.waitForTimeout(250);
    const noteOk = await page.textContent('#calcNoteTxt');
    ok('landing: hesaplayıcı uyarı ve normal notu Türkçe',
      /sınırının üstündesin/.test(noteOver) && /Her şey yolunda/.test(noteOk) && !/Average|You're in the clear/.test(noteOver + noteOk),
      noteOk.slice(0, 48));
    const chips = await page.evaluate(() => [...document.querySelectorAll('#filmChapters .film-chip')].map(b => b.textContent.trim()));
    ok('landing: film bölüm adları Türkçe', chips.length === 8 && !chips.some(c => /Intro|The city|Earning|Fair play|Together|Join/.test(c)), chips.slice(0, 3).join(' | '));
    await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(500);
    const persisted = await page.evaluate(() => window.getLang() === 'tr' && /Pedalla kazan/.test(document.querySelector('.hero h1').textContent));
    ok('landing: dil seçimi sayfa yenilemede korunuyor', persisted);
    await page.click('[data-lang-toggle]'); await page.waitForTimeout(250);
    await page.click('#demoBtn'); await page.waitForSelector('#panel:not([hidden])'); await page.waitForTimeout(550);
    await compareState(page, 'kullanıcı paneli');
    ok('landing/panel: JS hatası yok', errors.length === 0, errors.slice(0, 2).join(' | '));
    await ctx.close();
    errors.length = 0;

    /* 2. investor deck */
    console.log('\nInvestor deck (investor-deck.html)');
    ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    page = await ctx.newPage(); watch(page);
    await page.goto(`${BASE}/investor-deck.html`, { waitUntil: 'load' }); await page.waitForTimeout(400);
    await page.click('[data-lang-toggle]'); await page.waitForTimeout(350);
    ok('deck: sekme başlığı ve ipucu Türkçe',
      await page.evaluate(() => document.title === 'Bitcycling — Yatırımcı Sunumu' && /gezin/.test(document.querySelector('.hint').textContent)));
    await page.click('[data-lang-toggle]'); await page.waitForTimeout(250);
    await compareState(page, 'yatırımcı sunumu (18 slayt)', 'click');
    ok('deck: JS hatası yok', errors.length === 0, errors.slice(0, 2).join(' | '));
    await ctx.close();
    errors.length = 0;

    /* 3. PWA app */
    console.log('\nPWA app (index.html + app.js)');
    ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    page = await ctx.newPage(); watch(page);
    await page.goto(`${BASE}/index.html`, { waitUntil: 'load' }); await page.waitForTimeout(450);
    await page.click('[data-auth-go="demo"]');
    await page.waitForSelector('#appScreen:not([hidden])');
    await page.waitForTimeout(950);
    if (await page.isVisible('#onboarding')) {
      await compareState(page, 'ilk açılış tanıtımı');
      await page.click('#obSkip'); await page.waitForTimeout(300);
    }
    for (const [label, sel] of [
      ['ana sayfa', '.tab[data-nav="home"]'], ['sürüş', '.tab[data-nav="ride"]'], ['pazar', '.tab[data-nav="market"]'],
      ['etkinlikler', '.tab[data-nav="events"]'], ['cüzdan', '.balance-chip'], ['profil', '.tab[data-nav="profile"]']
    ]) {
      await page.evaluate(() => window.setLang('en')); await page.waitForTimeout(120);
      await page.click(sel); await page.waitForTimeout(420);
      await compareState(page, 'uygulama: ' + label);
    }
    /* modals are rendered dynamically: verify them too */
    await page.evaluate(() => window.setLang('en')); await page.waitForTimeout(150);
    await page.click('#notifBtn'); await page.waitForTimeout(300);
    await compareState(page, 'modal: bildirimler');
    await page.keyboard.press('Escape'); await page.waitForTimeout(150);
    await page.evaluate(() => window.setLang('en')); await page.click('.tab[data-nav="market"]'); await page.waitForTimeout(350);
    await page.locator('#productGrid > *').first().click(); await page.waitForTimeout(350);
    await compareState(page, 'modal: ürün');
    await page.keyboard.press('Escape'); await page.waitForTimeout(150);
    await page.evaluate(() => window.setLang('en')); await page.click('.balance-chip'); await page.waitForTimeout(300);
    await page.click('#sendBtn'); await page.waitForTimeout(350);
    await compareState(page, 'modal: transfer');
    await page.keyboard.press('Escape'); await page.waitForTimeout(150);
    /* toast + QR scan in Turkish */
    await page.evaluate(() => window.setLang('tr')); await page.waitForTimeout(250);
    await page.click('.balance-chip'); await page.waitForTimeout(250);
    await page.click('#copyAddr'); await page.waitForTimeout(120);
    const toastCopy = await page.textContent('#toastRoot');
    ok('uygulama: toast metni Türkçe', /kopyalandı/.test(toastCopy) && !/copied/.test(toastCopy), toastCopy.trim().slice(-40));
    await page.evaluate(() => window.setLang('en')); await page.click('.tab[data-nav="events"]'); await page.waitForTimeout(300);
    await page.evaluate(() => { window.setLang('tr'); document.getElementById('toastRoot').innerHTML = ''; }); await page.waitForTimeout(200);
    await page.click('#qrScanBtn'); await page.waitForTimeout(800); // QR scan animation delays grantQr by 480 ms
    const toastQr = await page.evaluate(() => { const t = document.querySelector('#toastRoot > *:last-child'); return t ? t.textContent.trim() : ''; });
    ok('uygulama: QR tarama toast\'ı Türkçe', /QR kodu tarandı/.test(toastQr) && !/scanned|QR bonus/i.test(toastQr.replace(/BTCYC/g, '')), toastQr.slice(0, 60));
    ok('uygulama: JS hatası yok', errors.length === 0, errors.slice(0, 2).join(' | '));
    await ctx.close();

    ok('tarayıcı: toplam eksik çeviri yok', missingTotal.length === 0, `${missingTotal.length} eksik`);
  } finally {
    await browser.close();
    server.kill();
  }
}

(async () => {
  runStatic();
  if (!STATIC_ONLY) await runBrowser();
  const pass = results.filter(r => r.pass).length, fail = results.filter(r => !r.pass).length;
  console.log(`\n${pass} PASS / ${fail} FAIL` + (STATIC_ONLY ? ' (static)' : ''));
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
