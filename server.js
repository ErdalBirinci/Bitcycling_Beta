const http = require('http');
const fs = require('fs');
const path = require('path');

/* ---------- root ---------- */
// realpath resolves symlinks so the confinement check below cannot be bypassed
// by a symlinked parent directory. __dirname is where this script lives.
const root = fs.realpathSync(__dirname);
// startsWith(root) alone is a prefix-match, not a path match: root="C:\app\pwa"
// would also accept "C:\app\pwa-backup\x.js". Compare against root + separator.
const rootSep = root.endsWith(path.sep) ? root : root + path.sep;

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

/* ---------- never-serve list ---------- */
// A static file server hands back everything under root, which means the dev
// server itself, the demo sync script, git objects and any build output.
// Refuse these by basename plus extension.
const BLOCKED_EXT = ['.ps1', '.sh', '.cmd', '.bat', '.map', '.log', '.md', '.mjs', '.cjs', '.yml', '.yaml', '.env'];
const BLOCKED_BASE = ['server.js', 'package.json', 'package-lock.json', 'sync-demo.ps1', '.gitignore', '.git', 'node_modules', 'vercel.json', 'netlify.toml'];
const blocked = p => {
  const norm = p.replace(/\\/g, '/').split('/');
  const base = norm[norm.length - 1].toLowerCase();
  if (BLOCKED_BASE.includes(base)) return true;
  if (norm.some(seg => BLOCKED_BASE.includes(seg.toLowerCase()))) return true;
  return BLOCKED_EXT.includes(path.extname(base).toLowerCase());
};

/* ---------- security headers ---------- */
const csp = [
  "default-src 'self'",
  // app.js attaches inline onclick="" handlers in index.html -> 'unsafe-inline' required
  "script-src 'self' 'unsafe-inline' https://unpkg.com https://cdn.jsdelivr.net https://cdnjs.cloudflare.com https://apis.google.com",
  // Leaflet ships its own stylesheet from unpkg; jsdelivr also serves one.
  // Verified in the browser: without these, the map CSS is blocked and the
  // Ride view renders with no map.
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://unpkg.com https://cdn.jsdelivr.net",
  "font-src 'self' https://fonts.gstatic.com data:",
  // camera selfie is a data:image; map tiles come from the CDN
  "img-src 'self' data: blob: https:",
  "connect-src 'self'",
  "frame-src https://accounts.google.com",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'"
].join('; ');

const HEADERS = {
  'Content-Security-Policy': csp,
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Permissions-Policy': 'camera=(self), microphone=(), geolocation=(self)',
  'Cache-Control': 'no-store'
};

const isConfined = p => p === root || p.startsWith(rootSep);

http.createServer((req, res) => {
  // decodeURIComponent throws on malformed input like "%E0%A4%A"; an uncaught
  // throw here would take the whole server down.
  let raw;
  try { raw = decodeURIComponent(req.url.split('?')[0]); }
  catch { res.writeHead(400, HEADERS); return res.end('400 Bad Request'); }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { ...HEADERS, Allow: 'GET, HEAD' });
    return res.end('405 Method Not Allowed');
  }
  // a decoded NUL truncates the path at the FS layer -> reject outright
  if (raw.includes('\0')) { res.writeHead(400, HEADERS); return res.end('400 Bad Request'); }

  // NOTE: path.resolve (unlike path.join) treats "/index.html" as an absolute path and
  // resolves it against the DRIVE ROOT, not against `root`. Strip leading slashes/backslashes
  // first so every request is a relative segment confined to the web root.
  const rel = raw.replace(/^[/\\]+/, '');
  const file = path.resolve(root, rel || 'index.html');

  // normalise twice: path.resolve collapses "..", and encoding the result with
  // the trailing separator plugin check makes the prefix bypass impossible.
  if (!isConfined(file)) { res.writeHead(403, HEADERS); return res.end('403 Forbidden'); }
  if (blocked(file)) { res.writeHead(404, HEADERS); return res.end('404 Not Found'); }

  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404, { ...HEADERS, 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('404 Not Found'); }
    res.writeHead(200, {
      ...HEADERS,
      'Content-Type': types[path.extname(file).toLowerCase()] || 'application/octet-stream'
    });
    res.end(req.method === 'HEAD' ? undefined : buf);
  });
}).listen(4173, '127.0.0.1', () => console.log('Bitcycling preview: http://127.0.0.1:4173/'));
