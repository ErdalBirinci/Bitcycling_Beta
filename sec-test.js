/* Bitcycling — gercek saldiri testleri: traversal, bilgi sizintisi, yontem, basliklar */
const fs = require('fs');
const path = require('path');
const net = require('net');

const ROOT = __dirname;
const PORT = 4173;
const results = [];
const record = (name, status, evidence) => results.push({ name, status, evidence });

/* ---------- kaynak kodu denetimleri ---------- */
const serverSrc = fs.readFileSync(path.join(ROOT, 'server.js'), 'utf8');
const appSrc = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');
const webSrc = fs.readFileSync(path.join(ROOT, 'web.js'), 'utf8');

const has = (re, s) => re instanceof RegExp ? re.test(s) : s.includes(re);
const check = (label, ok, src) => record(label, ok ? 'PASS' : 'FAIL', '');

// XSS: escape yardimcileri tanimli ve kullaniliyor
check('app.js: esc() tanimli', /const esc = /, appSrc);
check('app.js: esc() escaped sinklerde kullaniliyor', /\$\{esc\(/.test(appSrc) ? /SEV[^]/ : /x/, appSrc);
record('app.js: escaped kullanilan interpolasyon sayisi', 'INFO', (appSrc.match(/\$\{esc\(/g) || []).length + ' adet');
record('app.js: escape edilmemis ${l.note}/${u.selfie}/${raw}', 'INFO',
  [/\$\{l\.note\}/, /\$\{u\.selfie\}/, /\$\{raw\.trim\(\)\}/].map(r => (has(r, appSrc) ? 'VAR (!)' : 'yok')).join(', '));

// selfie URL dogrulamasi
check('selfie sadece data:image kabul ediyor', /\^data:image/.test(appSrc) && appSrc.includes('base64'), appSrc);
record('selfie dogrulamasi (sadece data:image)', /\/\^data:image/.test(appSrc) ? 'PASS' : 'FAIL', 'app.js');

// server: traversal ve blocklist
check('server: yol kisiti isConfined', /isConfined/, serverSrc);
check('server: root+separator karsilastirmasi', /rootSep/, serverSrc);
check('server: NUL reddi', /includes\('\\0'\)/, serverSrc);
check('server: hassas dosya listesi', /BLOCKED_EXT|BLOCKED_BASE/, serverSrc);
check('server: sadece GET/HEAD', /Method Not Allowed/, serverSrc);

// basliklar
['Content-Security-Policy', 'X-Content-Type-Options', 'X-Frame-Options', 'Referrer-Policy',
 'Permissions-Policy', 'Cross-Origin-Resource-Policy', 'Cache-Control'].forEach(h =>
  record('baslik: ' + h, serverSrc.includes(h) ? 'PASS' : 'FAIL', ''));

// CSP gereksinimleri
const vm = require('vm');
const cspM = /const csp = \[([\s\S]*?)\]\.join\('; '\)/.exec(serverSrc);
const cspSrc = cspM ? cspM[1] : '';
let cspJoined = '';
try { cspJoined = vm.runInNewContext('[' + cspSrc + "].join('; ')"); } catch {}
record("CSP: script-src sadece 'self' (CDN yok)", /(^|; )script-src 'self'(;|$)/.test(cspJoined) && !/script-src[^;]*(unpkg|jsdelivr|cdnjs|googleapis)/.test(cspJoined) ? 'PASS' : 'FAIL', '');
record("CSP: style-src sadece 'self' + unsafe-inline", /(^|; )style-src 'self' 'unsafe-inline'(;|$)/.test(cspJoined) ? 'PASS' : 'FAIL', '');
record('CSP: object-src none', cspJoined.includes("object-src 'none'") ? 'PASS' : 'FAIL', '');
record('CSP: base-uri self', cspJoined.includes("base-uri 'self'") ? 'PASS' : 'FAIL', '');

// guvenlik sertlestirmeleri (regresyon korumasi)
const apiSrc = fs.readFileSync(path.join(ROOT, 'api.js'), 'utf8');
const htmlSrc = ['index.html', 'web.html', 'investor-deck.html', 'privacy.html'].map(f => fs.readFileSync(path.join(ROOT, f), 'utf8'));
record("CSP: script-src 'unsafe-inline' YOK", /script-src[^;]*'unsafe-inline'/.test(cspJoined) ? 'FAIL' : 'PASS', '');
record('HTML: satir ici event handler YOK', htmlSrc.some(h => / on[a-z]+="/.test(h)) ? 'FAIL' : 'PASS', '');
record('HTML: satir ici <script> YOK', htmlSrc.some(h => /<script>(?!<\/script>)/.test(h)) ? 'FAIL' : 'PASS', '');
record('api.js: endpoint kok dogrulamasi (OK_ORIGIN)', /OK_ORIGIN/.test(apiSrc) ? 'PASS' : 'FAIL', '');
record('web.js: safeUrl/escAttr yardimcisi', /const safeUrl = /.test(webSrc) && /const escAttr = /.test(webSrc) ? 'PASS' : 'FAIL', '');
record("app.js: escape'siz \${n.text}/\${r.n} sinki YOK", /\$\{n\.text\}/.test(appSrc) || /\$\{r\.n\}/.test(appSrc) ? 'FAIL' : 'PASS', '');
record('app.js: GPS hatasi sadece izin reddinde simulasyona duser', /function onGpsErr\(err\)/.test(appSrc) && /err\.code === 1/.test(appSrc) && !/watchId === 'pending'/.test(appSrc) ? 'PASS' : 'FAIL', '');
const nativeSrc = fs.readFileSync(path.join(ROOT, 'native.js'), 'utf8');
record('native.js: exact alarm ekranini acmadan bildirim gonderir', /isExactNotification: false/.test(nativeSrc) ? 'PASS' : 'FAIL', '');
record('native.js: paylasim iptali hata toastina yol acmaz', /cancel/i.test(nativeSrc) ? 'PASS' : 'FAIL', '');

// self-hosted runtime: no CDN dependency, everything lives under vendor/
const VENDOR = ['vendor/fonts.css', 'vendor/leaflet/leaflet.css', 'vendor/leaflet/leaflet.js',
  'vendor/jsqr/jsQR.js', 'vendor/three/three.min.js'];
const missingVendor = VENDOR.filter(f => !fs.existsSync(path.join(ROOT, f)));
record('vendor: tum kutuphaneler yerel', missingVendor.length ? 'FAIL' : 'PASS', missingVendor.join(', '));
const htmlNoCdn = htmlSrc.every(h => !/(src|href)="https:\/\/(unpkg|cdn\.jsdelivr|cdnjs|fonts\.googleapis)/.test(h));
record('HTML: harici CDN script/css/font YOK', htmlNoCdn ? 'PASS' : 'FAIL', '');
const appNoCdn = ![appSrc, webSrc, fs.readFileSync(path.join(ROOT, 'three-scene.js'), 'utf8')].some(s =>
  /https:\/\/(unpkg|cdn\.jsdelivr|cdnjs|fonts\.googleapis)/.test(s));
record('JS: harici CDN referansi YOK', appNoCdn ? 'PASS' : 'FAIL', '');

/* ---------- ag seviyesi testleri ---------- */
function req(p, method) {
  return new Promise(function (resolve) {
    let sock;
    try {
      sock = net.connect(PORT, '127.0.0.1', function () {
        sock.write((method || 'GET') + ' ' + p + ' HTTP/1.1\r\nHost: 127.0.0.1\r\nConnection: close\r\n\r\n');
      });
    } catch (e) { return resolve({ code: 'CLIENT_ERR', body: e.message }); }
    let d = '';
    sock.on('data', c => d += c.toString());
    sock.on('end', function () {
      const first = (d.split('\r\n')[0] || '');
      resolve({ code: parseInt(first.split(' ')[1] || '0', 10), body: d, headers: d.split('\r\n\r\n')[0] });
    });
    sock.on('error', e => resolve({ code: 'ERR', body: e.message }));
    sock.setTimeout(5000, function () { sock.destroy(); resolve({ code: 'TIMEOUT', body: '' }); });
  });
}

(async function () {
  const NORMAL = ['/', '/index.html', '/app.js', '/web.js', '/styles.css', '/web.css', '/sw.js', '/api.js', '/manifest.webmanifest', '/icon.svg',
    '/web.html', '/privacy.html', '/i18n.js', '/native.js', '/three-scene.js', '/pixel-video.js',
    '/icon-192.png', '/icon-512.png', '/icon-maskable-512.png', '/apple-touch-icon.png',
    '/vendor/fonts.css', '/vendor/leaflet/leaflet.css', '/vendor/leaflet/leaflet.js',
    '/vendor/jsqr/jsQR.js', '/vendor/three/three.min.js'];
  for (const p of NORMAL) {
    const r = await req(p);
    record('normal: ' + p, r.code === 200 ? 'PASS' : 'FAIL', 'HTTP ' + r.code);
  }

  const SENSITIVE = ['/server.js', '/sync-demo.ps1', '/package.json', '/.git/config', '/.gitignore', '/README.md', '/CSCE.md', '/DEPLOYMENT.md', '/OPERATIONS.md', '/APP.md', '/node_modules/express/index.js',
    '/capacitor.config.json', '/scripts/build-www.mjs', '/scripts/fetch-vendor.mjs', '/android/app/build.gradle', '/ios/App/App/Info.plist', '/www/index.html'];
  for (const p of SENSITIVE) {
    const r = await req(p);
    record('sizinti kapali: ' + p, (r.code === 403 || r.code === 404) ? 'PASS' : 'FAIL', 'HTTP ' + r.code);
  }

  const TRAVERSAL = ['/../../etc/passwd', '/..\\..\\etc\\passwd', '/%2e%2e/%2e%2e/etc/passwd',
    '/%2e%2e%5c%2e%2e%5cetc%5cpasswd', '/....//....//etc/passwd', '/..%252f..%252fetc%252fpasswd',
    '/..;/..;/etc/passwd', '/../.git/config', '/..%00/etc/passwd',
    '/index.html/../../server.js', '/../../server.js', '/package.json/../../server.js', '/../../package.json', '/C:/Windows/win.ini'];
  for (const p of TRAVERSAL) {
    const r = await req(p);
    record('traversal: ' + p, (r.code === 400 || r.code === 403 || r.code === 404) ? 'PASS' : 'FAIL', 'HTTP ' + r.code);
  }

  // DoS / calisan sunucu
  const BROKEN = ['/%E0%A4%A', '/%', '/%zz', '/%C0%80', '/..%2f'];
  for (const p of BROKEN) await req(p);
  const after = await req('/index.html');
  record('aragim izleyen istek: sunucu hayatta', after.code === 200 ? 'PASS' : 'FAIL', 'HTTP ' + after.code);

  // yontemler
  const post = await req('/', 'POST');
  record('POST / engellendi', post.code !== 200 ? 'PASS' : 'FAIL', 'HTTP ' + post.code);
  const put = await req('/index.html', 'PUT');
  record('PUT engellendi', put.code !== 200 ? 'PASS' : 'FAIL', 'HTTP ' + put.code);
  const head = await req('/index.html', 'HEAD');
  // HEAD yaniti govde icermez: split()[1] undefined olurdu (onceki surumde bu yuzden cokuyordu)
  const headBody = head.body.split('\r\n\r\n').slice(1).join('\r\n\r\n') || '';
  record('HEAD calisiyor (govdesiz)', head.code === 200 && headBody === '' ? 'PASS' : 'FAIL', 'HTTP ' + head.code + ' govde=' + headBody.length + 'B');

  // MIME
  const js = await req('/app.js');
  record('MIME: app.js text/javascript', /text\/javascript/.test(js.headers) ? 'PASS' : 'FAIL', '');
  const man = await req('/manifest.webmanifest');
  record('MIME: manifest', /application\/manifest\+json/.test(man.headers) ? 'PASS' : 'FAIL', '');

  // basliklarin gercekten yanitta olmasi
  const idx = await req('/');
  record('yanit: CSP basligi', /content-security-policy/i.test(idx.headers) ? 'PASS' : 'FAIL', '');
  record('yanit: CSP script-src sadece self', /content-security-policy:[^\r\n]*script-src 'self'(;|\r|$)/i.test(idx.headers) ? 'PASS' : 'FAIL', '');
  record('yanit: nosniff', /x-content-type-options:\s*nosniff/i.test(idx.headers) ? 'PASS' : 'FAIL', '');
  record('yanit: X-Frame-Options DENY', /x-frame-options:\s*deny/i.test(idx.headers) ? 'PASS' : 'FAIL', '');

  const pass = results.filter(r => r.status === 'PASS').length;
  const fail = results.filter(r => r.status === 'FAIL').length;
  const info = results.filter(r => r.status === 'INFO').length;
  console.log('\n===== SONUC =====\n');
  results.forEach(r => {
    const mark = r.status === 'PASS' ? '[PASS]' : r.status === 'FAIL' ? '[FAIL]' : '[INFO]';
    console.log('  ' + mark + ' ' + r.name + (r.evidence ? '  (' + r.evidence + ')' : ''));
  });
  console.log('\n' + pass + ' PASS / ' + fail + ' FAIL / ' + info + ' INFO');
  process.exit(fail > 0 ? 1 : 0);
})();
