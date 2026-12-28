#!/usr/bin/env node
/* Store release readiness check (no secrets are printed or created).
   Usage: npm run check:release
   Exit codes: 0 = ready, 2 = only owner actions pending (signing keys, team, AAB/IPA, URLs, legal placeholders), 1 = broken config/missing repo asset.
   Read-only: verifies signing wiring, versions/SDK, store graphics, listing limits, forms/legal drafts and secret hygiene. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const P = (...p) => path.join(ROOT, ...p);
const exists = p => fs.existsSync(P(p));
const read = p => fs.readFileSync(P(p), 'utf8');
const results = [];
const add = (status, area, msg) => { results.push({ status, area, msg }); };
const pass = (a, m) => add('PASS', a, m);
const fail = (a, m) => add('FAIL', a, m);
const pend = (a, m) => add('PENDING', a, m);
const git = (...args) => spawnSync('git', args, { cwd: ROOT, encoding: 'utf8' });

async function checkSize(file, w, h) {
  const m = await sharp(P(file)).metadata();
  return { ok: m.width === w && m.height === h, w: m.width, h: m.height, format: m.format, alpha: !!m.hasAlpha, size: fs.statSync(P(file)).size };
}

async function main() {
  /* ---------- 1. Android ---------- */
  const A = 'Android';
  try {
    const g = read('android/app/build.gradle');
    const hasSigning = /signingConfigs\s*\{[\s\S]*?release\s*\{[\s\S]*?storeFile/.test(g);
    const hasProps = /rootProject\.file\('key\.properties'\)/.test(g) && /keystoreProperties\.load/.test(g);
    const usesConfig = /signingConfig signingConfigs\.release/.test(g);
    const failFast = /wantsRelease/.test(g) && /GradleException/.test(g) && /bundleRelease/.test(g);
    (hasSigning && hasProps && usesConfig && failFast)
      ? pass(A, 'release signingConfigs key.properties üzerinden tanımlı; anahtar yoksa release derlemesi durur')
      : fail(A, 'build.gradle release imzalama yapılandırması eksik (signingConfigs/key.properties/signingConfig/fail-fast)');
    const gi = exists('.gitignore') ? read('.gitignore') : '';
    const ignored = ['key.properties', '*.keystore', '*.jks', '*.p12', '*.mobileprovision', '*.p8', '*.aab'].every(x => gi.includes(x));
    ignored ? pass(A, '.gitignore imzalama dosyalarını ve AAB çıktılarını kapsıyor') : fail(A, '.gitignore imzalama dosyaları için eksik desen içeriyor');
    if (exists('android/key.properties.example')) pass(A, 'android/key.properties.example şablonu var (gerçek değer içermez)');
    else fail(A, 'android/key.properties.example eksik');
    const tracked = (git('ls-files').stdout || '').split('\n').filter(f => /(^|\/)(key\.properties|.*\.(jks|keystore|p12|mobileprovision|p8|aab))$/.test(f));
    tracked.length === 0
      ? pass(A, 'git deposunda izlenen imzalama dosyası / AAB yok')
      : fail(A, `git tarafından izlenen imzalama dosyası / AAB var: ${tracked.join(', ')}`);
    const ign = git('check-ignore', '-q', '--no-index', 'android/key.properties');
    ign.status === 0 ? pass(A, 'android/key.properties git tarafından yok sayılıyor') : fail(A, 'android/key.properties .gitignore tarafından yok sayılmıyor');
    const hasKeyProps = exists('android/key.properties');
    if (!hasKeyProps) {
      pend(A, 'android/key.properties yok — yükleme anahtarı sahibi tarafından oluşturulacak (şablon: android/key.properties.example)');
    } else {
      const kp = Object.fromEntries(read('android/key.properties').split(/\r?\n/).filter(l => l.trim() && !l.trim().startsWith('#')).map(l => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; }));
      const vals = ['storeFile', 'storePassword', 'keyAlias', 'keyPassword'].every(k => kp[k] && kp[k] !== 'CHANGE_ME');
      vals ? pass(A, 'android/key.properties alanları dolu (değerler gizlilik için gösterilmedi)') : fail(A, 'android/key.properties alanları eksik veya CHANGE_ME');
      if (vals) {
        const sf = path.isAbsolute(kp.storeFile) ? kp.storeFile : P('android', kp.storeFile);
        fs.existsSync(sf) ? pass(A, `imzalama anahtarı dosyası bulundu: ${path.basename(sf)}`) : fail(A, `storeFile bulunamadı: ${path.basename(kp.storeFile)}`);
      }
    }
    const vc = Number((g.match(/versionCode\s+(\d+)/) || [])[1]);
    const vn = (g.match(/versionName\s+"([^"]+)"/) || [])[1];
    (vc >= 1 && /^\d+\.\d+\.\d+$/.test(vn || '')) ? pass(A, `sürüm: versionCode ${vc}, versionName ${vn}`) : fail(A, 'versionCode/versionName geçersiz');
    const vars = read('android/variables.gradle');
    const target = Number((vars.match(/targetSdkVersion\s*=\s*(\d+)/) || [])[1]);
    const minSdk = Number((vars.match(/minSdkVersion\s*=\s*(\d+)/) || [])[1]);
    target >= 36 ? pass(A, `targetSdkVersion ${target} (Play 2026 gereksinimi >= 36), minSdk ${minSdk}`) : fail(A, `targetSdkVersion ${target} Play gereksinimini karşılamıyor (>= 36)`);
    const aabPaths = ['android/app/build/outputs/bundle/release/app-release.aab', `releases/bitcycling-${vn}-release.aab`, 'releases/bitcycling-release.aab'];
    const aab = aabPaths.map(p => ({ p, full: P(p) })).find(x => fs.existsSync(x.full));
    if (aab) {
      const buf = fs.readFileSync(aab.full);
      const isZip = buf[0] === 0x50 && buf[1] === 0x4b;
      isZip ? pass(A, `release AAB bulundu: ${aab.p} (${(buf.length / 1048576).toFixed(2)} MB) — imzayı jarsigner/bundletool ile ayrıca doğrulayın`) : fail(A, `${aab.p} geçerli bir ZIP/AAB değil`);
    } else {
      pend(A, 'imzalı release AAB yok — anahtar hazır olunca: cd android && ./gradlew bundleRelease');
    }
  } catch (e) { fail(A, 'kontrol hatası: ' + e.message); }

  /* ---------- 2. iOS ---------- */
  const I = 'iOS';
  try {
    const pbx = read('ios/App/App.xcodeproj/project.pbxproj');
    const team = (pbx.match(/DEVELOPMENT_TEAM\s*=\s*"?([A-Z0-9]*)"?;/) || [])[1] || '';
    team ? pass(I, `DEVELOPMENT_TEAM tanımlı (${team})`) : pend(I, 'DEVELOPMENT_TEAM boş — Apple Developer hesabına bağlı ekip ID gerekiyor (Xcode → Signing & Capabilities)');
    /CODE_SIGN_STYLE = Automatic;/.test(pbx) ? pass(I, 'CODE_SIGN_STYLE = Automatic') : pend(I, 'CODE_SIGN_STYLE Automatic değil');
    const fams = [...pbx.matchAll(/TARGETED_DEVICE_FAMILY = ([^;]+);/g)].map(m => m[1].trim());
    fams.length && fams.every(f => f === '1')
      ? pass(I, 'TARGETED_DEVICE_FAMILY = 1 (yalnızca iPhone) — iPad ekran görüntüsü gerekmez')
      : fail(I, `TARGETED_DEVICE_FAMILY ${fams.join(' / ')} — iPad destekleniyorsa 13" iPad ekran görüntüsü gerekir`);
    const market = (pbx.match(/MARKETING_VERSION = ([^;]+);/) || [])[1];
    const build = (pbx.match(/CURRENT_PROJECT_VERSION = ([^;]+);/) || [])[1];
    (market && build) ? pass(I, `sürüm: MARKETING_VERSION ${market}, build ${build}`) : fail(I, 'iOS sürüm/build numarası okunamadı');
    exists('ios/App/App/PrivacyInfo.xcprivacy') ? pass(I, 'PrivacyInfo.xcprivacy mevcut') : fail(I, 'PrivacyInfo.xcprivacy eksik');
    exists('ios/App/App/tr.lproj/InfoPlist.strings') ? pass(I, 'Türkçe izin metinleri (tr.lproj/InfoPlist.strings) mevcut') : fail(I, 'tr.lproj/InfoPlist.strings eksik');
    if (exists('store/ios/bitcycling-1.0.0.ipa')) pass(I, 'IPA bulundu: store/ios/bitcycling-1.0.0.ipa');
    else pend(I, 'IPA/Archive yok — macOS + Xcode + Apple Developer ekibi gerekiyor (TestFlight veya App Store Connect yüklemesi)');
  } catch (e) { fail(I, 'kontrol hatası: ' + e.message); }

  /* ---------- 3. Store graphics ---------- */
  const G = 'Mağaza görselleri';
  try {
    const icon = 'store/android/icon-512.png';
    if (exists(icon)) {
      const m = await checkSize(icon, 512, 512);
      (m.format === 'png' && m.alpha && m.ok && m.size <= 1024 * 1024)
        ? pass(G, `Play ikonu 512x512 PNG, alfa kanallı, ${(m.size / 1024).toFixed(0)} KB (<= 1 MB)`)
        : fail(G, `Play ikonu uygun değil: ${m.w}x${m.h}, ${m.format}, alpha=${m.alpha}, ${m.size} B`);
    } else fail(G, 'store/android/icon-512.png eksik');
    const fg = 'store/android/feature-graphic-1024x500.jpg';
    if (exists(fg)) {
      const m = await checkSize(fg, 1024, 500);
      (m.ok && ['jpeg', 'png'].includes(m.format) && !m.alpha)
        ? pass(G, `Play öne çıkan görseli 1024x500 ${m.format.toUpperCase()}, alfasız (${(m.size / 1024).toFixed(0)} KB)`)
        : fail(G, `Öne çıkan görsel uygun değil: ${m.w}x${m.h}, ${m.format}, alpha=${m.alpha}`);
    } else fail(G, 'store/android/feature-graphic-1024x500.jpg eksik');
    ['tr', 'en'].forEach(l => exists(`store/android/feature-graphic-${l}.jpg`) ? pass(G, `Play öne çıkan görsel (${l}) var`) : fail(G, `feature-graphic-${l}.jpg eksik`));
    for (const [dir, w, h] of [['store/android/screenshots', 1080, 2400], ['store/ios/screenshots', 1320, 2868]]) {
      for (const lang of ['tr', 'en']) {
        const d = `${dir}/${lang}`;
        if (!exists(d)) { fail(G, `${d} klasörü yok`); continue; }
        const files = fs.readdirSync(P(d)).filter(f => /\.(jpg|jpeg|png)$/i.test(f)).sort();
        if (files.length < 2 || files.length > 8) fail(G, `${d}: ${files.length} görsel (2–8 gerekli)`);
        else {
          let bad = [];
          for (const f of files) {
            const m = await checkSize(`${d}/${f}`, w, h);
            if (!m.ok) bad.push(`${f} ${m.w}x${m.h}`);
          }
          bad.length ? fail(G, `${d}: beklenen ${w}x${h}, hatalı: ${bad.join(', ')}`) : pass(G, `${d}: ${files.length} görsel, tümü ${w}x${h}`);
        }
      }
    }
    exists('store/listing/tr.json') && exists('store/listing/en.json') ? pass(G, 'TR/EN mağaza açıklamaları (store/listing/*.json) mevcut') : fail(G, 'store/listing/tr.json veya en.json eksik');
  } catch (e) { fail(G, 'kontrol hatası: ' + e.message); }

  /* ---------- 4. Listing fields ---------- */
  const L = 'Mağaza metinleri';
  let placeholderPending = [];
  try {
    const limits = { appName: 30, appleSubtitle: 30, playShortDescription: 80, promoText: 170, keywords: 100, fullDescription: 4000, releaseNotes: 500 };
    for (const lang of ['tr', 'en']) {
      const f = `store/listing/${lang}.json`;
      if (!exists(f)) continue;
      const j = JSON.parse(read(f));
      for (const [k, max] of Object.entries(limits)) {
        const v = j[k] || '';
        if (!v) fail(L, `${lang}.${k} boş`);
        else if (v.length > max) fail(L, `${lang}.${k} ${v.length}/${max} karakter — sınır aşıldı`);
        else pass(L, `${lang}.${k}: ${v.length}/${max} karakter`);
      }
      for (const k of ['supportEmail', 'privacyUrl', 'termsUrl']) {
        if (String(j[k] || '').includes('YOUR-DOMAIN')) placeholderPending.push(`${lang}.${k}`);
      }
      if (/YOUR-DOMAIN/.test(j.fullDescription + j.supportUrl + j.marketingUrl)) placeholderPending.push(`${lang}.URL/iletişim`);
    }
    placeholderPending.length ? pend(L, 'yayın öncesi doldurulacak URL/e-posta yer tutucuları: ' + [...new Set(placeholderPending)].join(', '))
      : pass(L, 'URL ve e-posta alanları yer tutucu içermiyor');
  } catch (e) { fail(L, 'kontrol hatası: ' + e.message); }

  /* ---------- 5. Legal pages & forms ---------- */
  const H = 'Hukuki / formlar';
  try {
    const legal = ['privacy.html', 'privacy-tr.html', 'terms.html', 'kvkk.html'];
    for (const f of legal) {
      if (!exists(f)) { fail(H, `${f} eksik`); continue; }
      const s = read(f);
      const csp = /http-equiv="Content-Security-Policy"/.test(s);
      const noScript = !/<script\b/i.test(s);
      (csp && noScript) ? pass(H, `${f} mevcut, CSP meta var, script yok`) : fail(H, `${f}: CSP meta eksik veya script içeriyor`);
      if (f === 'privacy.html' && !/<h1>Privacy Policy<\/h1>/.test(s)) fail(H, 'privacy.html başlığı "Privacy Policy" değil');
    }
    const phRe = /\[(ŞİRKET[^\]]*|ADRES|E-POSTA|TELEFON|VERGİ[^\]]*|MERSİS[^\]]*|KEP ADRESİ|YETKİLİ MAHKEME|UYGULANACAK HUKUK|ŞİRKET MERKEZİ|GÜNCELLEME TARİHİ|COMPANY[^\]]*|ADDRESS|EMAIL|PHONE|TAX ID|JURISDICTION|EFFECTIVE DATE|COMPANY SEAT)\]/g;
    const ph = new Set();
    for (const f of legal) if (exists(f)) for (const m of read(f).matchAll(phRe)) ph.add(m[0]);
    ph.size ? pend(H, `hukuki sayfalarda doldurulacak ${ph.size} yer tutucu var: ${[...ph].slice(0, 8).join(', ')}${ph.size > 8 ? ' …' : ''} (TASLAK uyarılarını hukukçu incelemesinden sonra kaldırın)`)
      : pass(H, 'hukuki sayfalarda yer tutucu kalmadı');
    const forms = ['store/forms/google-data-safety.md', 'store/forms/apple-app-privacy.md', 'store/forms/content-rating.md', 'store/forms/review-notes.md'];
    forms.every(f => exists(f)) ? pass(H, 'Data Safety, App Privacy, içerik derecelendirme ve inceleme notları mevcut') : fail(H, 'store/forms/ dosyalarından biri eksik');
    const idx = read('index.html');
    /id="privacyLink"[^>]+href="privacy\.html"/.test(idx) ? pass(H, 'uygulama içi Profil → Gizlilik politikası bağlantısı var') : fail(H, 'uygulama içi gizlilik politikası bağlantısı eksik');
    exists('docs/STORE_RELEASE.md') ? pass(H, 'docs/STORE_RELEASE.md yayın kontrol listesi mevcut') : fail(H, 'docs/STORE_RELEASE.md eksik');
  } catch (e) { fail(H, 'kontrol hatası: ' + e.message); }

  /* ---------- Report ---------- */
  const areas = [...new Set(results.map(r => r.area))];
  for (const a of areas) {
    console.log(`\n${a}`);
    for (const r of results.filter(x => x.area === a)) console.log(`  [${r.status}] ${r.msg}`);
  }
  const c = s => results.filter(r => r.status === s).length;
  console.log(`\n${c('PASS')} PASS / ${c('FAIL')} FAIL / ${c('PENDING')} PENDING`);
  if (c('FAIL')) { console.log('Sonuç: yapılandırma veya depo eksiği var (çıkış kodu 1).'); process.exit(1); }
  if (c('PENDING')) { console.log('Sonuç: depo hazır; yalnızca sahip/hesap işlemleri bekliyor (çıkış kodu 2).'); process.exit(2); }
  console.log('Sonuç: yayın paketi hazır (çıkış kodu 0).');
}
main().catch(e => { console.error(e); process.exit(1); });
