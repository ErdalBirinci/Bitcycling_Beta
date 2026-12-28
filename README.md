# Bitcycling 🚴 — Pedal, earn BTCYC, redeem it for real products

A social app that encourages cycling for health and fitness. Under the **Ride/Earn** principle, every
**20 km** measured via GPS earns **1 BTCYC**; savings are redeemed in the marketplace for real products.

> This repository is a **light modern-themed**, mobile-first **PWA prototype** — no installation required,
> every flow works end to end, and data is kept in `localStorage`.

<p align="center">
  <img src="docs/screenshots/01-landing-hero.jpg" alt="Bitcycling landing page — hero with the 1:1 phone mockup" width="100%">
</p>

> 📸 Every screenshot in this README was captured from the running prototype and lives in
> [`docs/screenshots/`](docs/screenshots) — 25 shots covering the landing page, the read-only panel and all PWA screens.

---

## Running

```bash
node server.js
# → http://127.0.0.1:4173/            ← PWA (index.html)
# → http://127.0.0.1:4173/web.html    ← landing page & user dashboard
```

Opening `index.html` directly in a browser also works without the server (the service worker only kicks in over HTTP).

For a phone view: browser developer tools → responsive/modern device viewport.

### Tests and mobile builds

```bash
npm ci
npm test                  # pixel-film test + security/contract tests (starts and stops server.js)
npm run test:smoke        # headless Chromium: tabs, i18n, offline PWA, landing panel, privacy page
npm run android:apk       # → android/app/build/outputs/apk/debug/app-debug.apk
npm run ios:sync          # → updates ios/App/App.xcodeproj (build on macOS with Xcode)
```

#### Android & iOS apps

The project ships native wrappers around the PWA via **Capacitor 9**:

- **Android:** `android/` (Jetpack/AGP project, minSdk 26, targetSdk 37, Java 21). Default APK: **`releases/bitcycling-debug.apk`** (v1.0.0, debug-signed, install with `adb install -r releases/bitcycling-debug.apk`). It was **rebuilt with the v6 UI** (7,141,250 bytes, SHA-256 `679faf280f39010c05bfa3470795f5d1257fae41d2769c8b98021feedfdf8b06`). Rebuild with `npm run android:apk` after any web change and copy the new APK over `releases/bitcycling-debug.apk`.
- **iOS:** `ios/App/App.xcodeproj` (iOS 16+, Swift Package Manager, shared `App` scheme). Open in Xcode on macOS, pick a signing team and run/archive. A signed IPA cannot be produced on Linux — build the iOS Simulator target locally on macOS with Xcode to catch compile errors.
- Bundle ID / Application ID: `app.bitcycling.mobile` · version `1.0.0`.
- All runtime assets, fonts and libraries are bundled; only OpenStreetMap map tiles need the internet.
- Native permissions: location and camera for GPS rides / QR scan / selfies, notifications, and photo library on iOS. `native.js` adds device notifications and the native share sheet for the ride summary card.

Full build, signing, permission and asset details: **[docs/MOBILE.md](docs/MOBILE.md)**.

### Code files

| File | Purpose |
|---|---|
| `index.html` | All screens (auth + 5 tabs + modal infrastructure) |
| `styles.css` | Light modern theme: emerald accent, gold BTCYC, glass surfaces |
| `app.js` | State management, ride engine, marketplace, events, profile |
| `native.js` | Capacitor bridge for the Android/iOS apps (device notifications, share sheet); no-op on the web |
| `manifest.webmanifest` + `icon.svg` + `icon-*.png` + `sw.js` | PWA: install, PNG/maskable icons, offline shell |
| `web.html` + `web.css` + `web.js` | Landing page & read-only user dashboard (v4) |
| `three-scene.js` + `pixel-video.js` | Landing extras: WebGL backdrop and the pixel promo film (canvas, no media files) |
| `vendor/` | Self-hosted Leaflet, jsQR, Three.js and fonts (SIL OFL) — no CDN needed, works offline |
| `privacy.html` | Privacy policy page (linked from the landing footer) |
| `android/` + `ios/` + `capacitor.config.json` + `assets/` | Native Android (APK) and iOS (Xcode) projects — see [docs/MOBILE.md](docs/MOBILE.md) |
| `releases/bitcycling-debug.apk` | Prebuilt, debug-signed Android APK (v1.0.0) — **rebuilt with the v6 UI**; 7,141,250 bytes, SHA-256 `679faf28…8b06` |
| `scripts/` + `package.json` | Build scripts: stage `www/`, icons, vendor refresh, Android/iOS sync |
| `server.js` | Local preview server for development (4173) |

All checks run locally with the `npm` scripts above (there is no CI workflow in this repository).

---

## Publishing on GitHub Pages

The repository is **public** and Pages is intentionally **turned off** on this repository — the site was
cancelled on purpose. Everything (HTML/CSS/JS/manifest/service worker) already uses **relative paths**, so no
code changes are ever needed for the `/<repo>/` sub-path.

The project has **no GitHub Actions workflows**; all tests and builds run locally (see *Tests and mobile builds*).
If you decide to publish on Pages later:

1. Enable Pages from `main`, folder `/` (Settings → Pages → Deploy from a branch) and **wait for the first
   build to finish** — the API must report `status: "built"` before you do anything else.
2. Keep **`.nojekyll`** in the repo root (it is committed now and skips Jekyll processing).
3. To take it down, delete the Pages site only when no Pages build is in progress (`DELETE /repos/<owner>/<repo>/pages`).

## Public demo mirror (for investors)

This repository is public; a separate, deploy-only mirror carries the live demo:

- **Landing page (front door):** https://erdalbirinci.github.io/Bitcycling/
- **PWA:** https://erdalbirinci.github.io/Bitcycling/app.html
- `web.html` there is an instant redirect to the landing page, so already-shared links keep working.

The mirror ([github.com/ErdalBirinci/Bitcycling](https://github.com/ErdalBirinci/Bitcycling)) contains only the
deployable build (no `server.js`, no `docs/`, no history of this repo) and swaps the entry points so the
marketing page is what an investor sees first. Local demo checkout lives next to this repo in `bitcycling-demo/`.
After any change here, sync with one command:

```powershell
.\sync-demo.ps1                  # copy + patch + commit + push the demo mirror
.\sync-demo.ps1 -Message "..."   # custom commit message
.\sync-demo.ps1 -NoPush          # local commit only, push later
```

The script performs the entry-point swap (`web.html` → demo `index.html`, `index.html` → demo `app.html`,
redirect page, manifest `start_url`, service-worker cache/fallback) and leaves the demo's own README alone.
Pages rebuilds automatically on every push — the safe order above still applies: never delete or toggle the
Pages site while a `pages build and deployment` run is in flight.

Demo sign-in for the PWA: `alex@bitcycling.app` · 2FA code `240519`.

## Investor deck

`investor-deck.html` (repo root) is a self-contained, 18-slide investor presentation covering the full
story: problem → solution → earning engine → product tour → marketplace → engagement → trust & safety →
live demo → technology → business model → market & competition → roadmap → legal note → the ask.

- Open it in any browser; navigate with **← / →** (or click / swipe), press **P** to print.
- Export a PDF via **Ctrl/Cmd + P → Save as PDF** (A4 landscape, one slide per page).
- Key app screenshots are embedded from `docs/screenshots/` (relative paths).
- Fill the `[ placeholders ]` (ask amount, terms, team, contact) before presenting.

---

## Screens and flows

**1. Sign in / Sign up (4 steps)**
- Info: real first name, last name, email, phone (required, format-validated)
- Selfie: profile photo from the camera or the gallery
- 2FA: 6-digit code (demo code `240519`)
- Access: no payment — the demo is free and step 4 shows “Demo access — no payment”
- There is also an *Explore with demo data* quick sign-in and a regular (2FA-protected) sign-in.

| Welcome screen | Sign-up · 1 of 4 steps |
|---|---|
| <img src="docs/screenshots/23-app-auth.jpg" alt="Welcome screen" width="300"> | <img src="docs/screenshots/24-app-signup.jpg" alt="Sign-up — first of four steps" width="300"> |

**2. Home**
- BTCYC balance card + daily goal ring; the goal pill below shows the target and what is left (`Daily goal 25 km · 12.6 km left`, or `reached!`). Demo points have no cash value.
- Stats: today distance / BTCYC today / total distance / QR bonus (distance in km or mi per Settings)
- Ways to earn, recent activity, community leaderboard

<p align="center">
  <img src="docs/screenshots/15-app-home.jpg" alt="Home screen — balance card, ring and stats" width="300">
</p>

**3. Ride (the ride/earn core)**
- **Source selection:** *Simulation* (1× / 60× / 600× time acceleration) or *Real GPS* (`watchPosition` + haversine)
- Start / Finish buttons sit directly under the metrics, above the compact speed card; the map is 196 px high and the gauge is centred at ≤208 px
- Live: distance, duration, **speedometer** (0–50 km/h needle gauge), eligible km, avg. speed, route animation
- **GPS auto-pause:** below 1.5 km/h (or when fixes stop) the status shows “Auto-paused · waiting for movement” and the clock stops; it resumes on movement
- **40 km/h limit:** a vibration + short tone warns above 36 km/h and marks the violation above 40 km/h; that segment does not count toward BTCYC and a violation is logged
- **Daily 100 km limit**, automatic credit of 1 BTCYC every 20 km (confetti + toast)
- Finish → ride summary modal (km, duration, avg. speed, eligible km, max speed) and a **Personal records** card (longest ride, fastest average, top speed)
- Ride detail shows the max speed; the share card PNG now draws the route preview

| Live ride · speedometer | Ride completed |
|---|---|
| <img src="docs/screenshots/21-app-ride.jpg" alt="Ride screen with map and speedometer" width="300"> | <img src="docs/screenshots/22-app-ride-summary.jpg" alt="Ride completed summary modal" width="300"> |

**4. Market**
- Category chips + search, 16 products, store tags, compact one-line demo notice
- Each card has one price button: `Buy · 14.00 BTCYC` (or `Details · 14.00 BTCYC` when the balance is too low)
- BTCYC redemption confirmation → balance drops, an order is created, redemption history
- If the balance is insufficient, a "Go ride" prompt appears
- Store rental pitch (B2B revenue model for brands)

<p align="center">
  <img src="docs/screenshots/17-app-market.jpg" alt="Market — categories, products and store rental" width="300">
</p>

**5. Events**
- City-based QR scanning → 1–5 BTCYC bonus (10 codes per day)
- Manual event-code entry (`Event code` + `Use code`) for when the camera is unavailable; “Codes today: X / 10 · Y left” counter and a **Scanned codes** history (code, city, time, bonus)
- Bitcycling Bike Fest (2× per year): tapping the card opens a detail modal (date, route, prize pool, riders) with the registration button
- 3 competitions: longest distance, most QR scans, social media share
- Monthly leaderboard (the user's row highlighted)

<p align="center">
  <img src="docs/screenshots/18-app-events.jpg" alt="Events — QR bonus scanning and Bike Fest" width="300">
</p>

**6. Wallet & transfers** (when tapping the balance chip)
- **Unique wallet address** (`BCYC-XXXX-XXXX`): generated for every user at sign-up, copyable.
- **Wallet-to-wallet transfer:** pick a recipient from contacts or paste a wallet code → amount (quick chips) → note → **2FA code** → send.
  - Security: sending to your own wallet, an unknown address, insufficient balance and a wrong 2FA code are all blocked.
  - On the success screen: **transaction no (TRX-xxxx)**, the amount sent and the remaining balance.
- **Get my address:** incoming transfers via your own wallet code + QR.
- Balance / earned / spent cards, one “demo points · no cash value” note, ride-km-QR summaries (no real-value cell)
- Filterable transaction ledger (earnings / spending / bonus / **transfer**); outgoing `↗` and incoming `↙` movements are shown separately

<p align="center">
  <img src="docs/screenshots/19-app-wallet.jpg" alt="Wallet — balance, address and transaction ledger" width="300">
</p>

**7. Profile & security**
- **Settings is the first section:** earning notifications, daily ride reminder, browser notifications, daily goal, language, theme (System / Light / Dark), text size (Standard / Large), high contrast, distance units (km / mi), privacy policy, reset, log out
- Verification badges, 2FA on/off, speed violation history, selfie update and **Devices and sessions** are grouped under **Demo details** at the bottom
- Stats, access, data-sharing consent and daily transfer limit follow under *Access*

<p align="center">
  <img src="docs/screenshots/20-app-profile.jpg" alt="Profile — verification, security and devices" width="300">
</p>

---

## v2 — Visual polish, map, social & security pack

**Theme and micro-animations**
- **Dark theme:** toggle with the moon/sun button in the top bar or via Profile → Settings → *Theme*; the preference is persistent.
  Tiles are darkened with a CSS filter in dark mode, and the `theme-color` meta tag stays in sync.

<p align="center">
  <img src="docs/screenshots/16-app-dark.jpg" alt="Home screen in dark theme" width="300">
</p>

- **In-page counter animation:** balance and km values tick up with a smooth counter, plus a balance pulse on change.
- **Staggered view entrance:** cards appear one after another as tabs open; bar charts grow, lines draw.
- **Empty-state illustrations** and **keyboard focus rings** (`:focus-visible`).

**Real map + route history (Leaflet · OpenStreetMap)**
- A real map on the ride screen; in the simulation the route is generated around the city, in GPS mode on the real plane the
  **route polyline** is drawn live (sampled every 60 m, at most 300 points per ride).
- **Ride history:** every finished ride lands in the list → tapping a row opens the **route map** (start/finish
  markers, fitted to the bounds) + the summary grid. If offline or the map tiles are unavailable, an explanatory status is shown.

**Social pack & gamification**
- **Friends:** add a friend from the list; **invite code** (your own code is copied) — the `PEDAL5`, `BIKE26`,
  `CITY26` codes grant a **+2 BTCYC** invite bonus (once per person).
- **Badges (11):** first pedal, 50/250/1,000 km, first/25 BTCYC, QR hunter, 7-day streak, Bike Fest, social, quester.
- **Quests & level:** the home screen has a **quest card** — daily (ride 10 km / scan 1 QR)
  and weekly (50 km / 3 rides) quests, a progress bar and an instant BTCYC reward via **"Claim"**
  (keyed by period: daily `dayKey`, weekly Monday key → automatic refresh).
  **XP/8 levels** (Rookie → Bitcycling Ambassador): XP is derived (km + QR + ride + badge + quest),
  the level card progress bar matches the `★ Lv.x` badge in the profile; 5 quests earns the *Quester* badge.
  New badge → confetti + toast + notification.
- **Streaks and goals:** a flame-icon streak chip on the home screen, plus a 7-day streak strip + weekly 100 km goal bar in the profile.
- **Notification center:** bell button → list with unread badges (transfer, credit, violation, badge, security).

**Real QR camera scanning (jsQR)**
- Events → *Scan with camera*: opens the front/rear camera, a scanning frame and an animated scan line,
  real QR decoding via jsQR → instant bonus. If permission is missing/unavailable, a card explaining the error and a
  *simulate* button (demo) appear. The camera image never leaves the device.

**Security measures**
- **Suspension flow:** on the 3rd speed violation the ride stops and a full-screen **"Account suspended"** screen opens
  (violation record list, **Appeal** → 48-hour review record, demo reactivation).
- **Device/session list** and remote sign-out; **daily 100 BTCYC transfer limit** (remaining quota shown in the modal +
  blocking on send).

**Statistics charts**
- Profile → *Charts*: **last-7-days distance bar chart** (day labels, animated) and a
  **last-30-days BTCYC earnings line/area chart** (gradient fill, draw animation), with their totals.

---

## v3 — Visual improvements (6 packages)

**1. SVG icon set (emoji → Lucide-style inline SVG)**
- In `app.js`, an `ICONS` map + `ico(name, cls)` generator: 24×24, `stroke-width:2`, `currentColor`
  inherits the color of the surface it sits on; thanks to `.ico { width:1em; height:1em }` it scales with the container's
  `font-size` (helmet 40 px, badge 24 px, product image 2.5 rem, detail hero 62 px).
- The `data-ico="name"` slots in static HTML are filled once by `hydrateIcons()`; dynamic lists
  emit `ico()` calls directly (quest, badge, notification, ledger, ranking, session, empty states).
- **Backward compatibility:** notification/order data stored in `localStorage` as old emoji is
  converted to SVG via the `EMOJI_ICONS` map; unknown values are shown as-is (no crash).
  User-provided strings are not passed through the icon engine.

**2. Speedometer while riding (SVG gauge)**
- `0–50 km/h` arc: green `0–32`, gold `32–40`, red `40–50`; the **40 km/h limit marker** sits outside the
  arc as a thick tick. `buildGauge()` generates a tick + label every 10 km/h.
- The needle (`#gaugeNeedle`) rotates with `rotate(v/50·180°)` (`transform-box: view-box`, smooth transition),
  anchored to the central hub; on a limit breach the needle, the big readout and the flag turn red.
- The large central readout (`0 km/h`) does not overlap the arc; the "Current speed" box was replaced by
  the **"Eligible km"** metric (`r.eligible`) — so it stays visible that over-limit segments never turn into earnings.

**3. Button & card hierarchy (market)**
- `.p-btn` = **solid emerald** on redeemable products ("Redeem"), **ghost** (`.alt`, "Details") on the rest,
  **dashed border** in the insufficient/ghost state (disabled).
- Product images were unified into one format: a neutral gradient + `data-cat` radial category highlight
  (the per-product random `grad` inline style was removed), store tag on top, gold price below.

**4. QR viewfinder card**
- A frame with four corner brackets (`<i>` brackets), a dashed emerald border and an up-down scan line
  (`qScan`); while "scanning", the line speeds up with `.is-spin` and the card pulses.

**5. Glass top bar + transitions**
- A glass surface in the top bar (`rgba(255,255,255,.62)` + `blur(20px) saturate(1.6)`); when `#views` is
  scrolled, `.is-scrolled` makes it more opaque, bordered and shadowed (a dark-glass equivalent in dark mode).
- View transition via `viewIn` + 40 ms staggered card entrance; the theme button is a moon/sun SVG icon.

**6. Dark mode depth polish**
- Surfaces use a **tinted gradient** instead of flat dark (with `rgba(255,255,255,.043)` on top), double-layer
  shadows on cards; a **subtle emerald glow** on hero/wallet/price/fest cards.
- Dark glass top bar & tab bar, dark QR viewfinder, dark product image/button variants, hub-marker
  colors and the gold price highlight are collected in a separate CSS block.

> All six packages were verified with DOM assertions (icon count, 6 ticks/labels, needle rotation,
> 4 QR corners, 10 solid / 6 ghost buttons, glass top bar class, dark surface values);
> all five tabs were navigated and the **console was error-free**.

---

## v4 — Landing page & user dashboard (`web.html`)

A **single-file web page** running on the same origin without touching the PWA: sections introducing the
app up top, a sign-in card at the bottom — once you sign in, the page turns into a **read-only user dashboard**
(`#landing` ↔ `#panel`). The same `web.css`/`web.js` drive both regions.

**Landing sections**
- Hero: slogan + **a phone mockup that is a full-scale (1:1) copy of the app's home screen**: glass top bar
  (logo, ₿ balance chip, theme + bell buttons), greeting + streak badge + avatar, ₿ balance card and the daily
  100 km **ring** (offset 251.3·(1−prog), same as the PWA), "Start ride"/"Scan QR", 4 stat cards,
  "Ways to earn" cards and 5-tab bottom navigation — the mockup values are read **live** from `localStorage` state;
  sign-up/CTA buttons and the 20 km / 100 km / 0.80 € fact chips stand beside it.
- **4 steps** (sign up → pedal → bonus → redeem), an **8-module feature grid**, a marketplace preview
  (6 products, BTCYC + € price) and a **6-question FAQ** (`<details>` accordion, no JS).
- **Pixel promo film:** an 8-scene **`<canvas>` explainer** (384×216 upscaled with `image-rendering:pixelated`)
  that plays silently for ~41 s — a 5×7 bitmap font, procedurally drawn sprites (bike, phone route, speedometer,
  helmet, QR, trophy, city skyline) and bayer-dither scene transitions, so it ships as **one JS file with no video
  or image assets**. Play/pause, replay, a progress bar and 8 chapter chips; it autoplays through an
  `IntersectionObserver` (freezing off-screen and resuming on return) and renders a **static first frame under
  `prefers-reduced-motion`**, where play becomes a manual choice.
- **Interactive earnings calculator:** weekly km (number field + synced slider, 0–700) → weekly/monthly
  BTCYC, € equivalent and daily average; above 700 km (the 100 km/day limit) a **red warning** explains the excess
  km, and with the monthly earnings the **redeemable products** turn into a white chip (a 14-product list);
  4 rule cards (20 km = 1 BTCYC, 100 km/day, 40 km/h, 1 BTCYC = 0.80 €) stand beside it.

| Pixel promo film — "Fair play" scene |
|---|
| <img src="docs/screenshots/25-landing-film.jpg" alt="Pixel promo film playing the Fair play scene (45 km/h vs the 40 km/h safe limit), with play/pause, progress bar and 8 chapter chips" width="100%"> |

| How the app works · 4 steps | 8-module feature grid |
|---|---|
| <img src="docs/screenshots/03-landing-how.jpg" alt="How the app works — 4 steps" width="100%"> | <img src="docs/screenshots/05-landing-features.jpg" alt="Feature grid — 8 modules" width="100%"> |

| Marketplace preview | Interactive earnings calculator |
|---|---|
| <img src="docs/screenshots/07-landing-market.jpg" alt="Marketplace preview — 6 products" width="100%"> | <img src="docs/screenshots/04-landing-calculator.jpg" alt="Earnings calculator with rule cards" width="100%"> |

**Visual enrichment (landing)**
- **Hero decorations:** an **animated dashed route SVG** behind the phone mockup (animated dash + two pins),
  two blurred color orbs, three **floating notification chips** (+1 BTCYC · 20 km completed / 17.2 km/h · within the limit /
  QR +2 BTCYC · city bonus) and a **social proof row** (avatar stack + a 4.8/5-star SVG).
- **Numbers band:** 4 **counter animations** on a dark gradient background (12,400+ cyclists, 1,860,000 km,
  93,000 BTCYC, 16 products) — `IntersectionObserver` + rAF, en-US formatted, jumping straight to the final value under
  `prefers-reduced-motion`; below it a **marquee strip** (7 rules, two copies in a seamless `translateX(-50%)` loop).
- **In-section motion:** **dashed connecting lines** between steps + a top line/icon gradient that fills on hover,
  **colored corner blobs** that grow on hover in feature cards, per-product colored gradient scenes in
  market cards and a lifting icon.
- **Bike Fest band** (`#events`): date/prize-pool cards + a **live leaderboard mock** (medal rows,
  the "You" row highlighted) and a scrolling gold "Join +2 BTCYC" badge.
- **Pixel promo film** (`#film`): a CRT-styled `<canvas>` player — 384×216 drawn at 1× and upscaled with
  `image-rendering:pixelated`, so pixels stay square instead of blurring. Everything on screen is procedural:
  a 5×7 bitmap font, sprites (bike, phone route, speedometer, helmet, QR, trophy, skyline) and bayer-dither
  scene transitions. The player only reschedules its rAF **while playing**, so pausing, reaching the end or
  scrolling away genuinely stops the work; `updateUI()` writes the DOM only when a value changes (no per-frame
  `innerHTML`), and the space shortcut yields to a focused chapter chip or button.
- **Community comments** (`#comments`): 3 quote cards (stars, gradient avatar, km/streak/badge metric chip).
- **Closing CTA band:** the "Ride. Earn. Repeat." punchline, floating ₿ coins, two action buttons; the sign-in section
  gets a gradient background; before the footer a **slogan strip** (Pedal, earn. · Ride. Earn. Repeat. …).
- Responsiveness: at ≤360 px the top bar + fact cards compact, **at ≤340 px the phone mockup scales with `zoom:.86`**
  (no clipping/overflow); `prefers-reduced-motion` stops the strip/badge/orb animations.

| Numbers band + marquee strip | Bike Fest band with live leaderboard |
|---|---|
| <img src="docs/screenshots/02-landing-numbers.jpg" alt="Numbers band with animated counters" width="100%"> | <img src="docs/screenshots/06-landing-bikefest.jpg" alt="Bike Fest band — dates, prize pool, leaderboard" width="100%"> |

| Community comments | FAQ + closing CTA |
|---|---|
| <img src="docs/screenshots/08-landing-comments.jpg" alt="Community comments — three quote cards" width="100%"> | <img src="docs/screenshots/09-landing-faq.jpg" alt="Frequently asked questions and the closing CTA" width="100%"> |

**Sign-in & session**
- Registered **email + 6-digit 2FA** (`240519`); invalid email format, no account, email mismatch
  (the registered address is hinted), wrong code — all four error paths were tested individually.
- A successful sign-in survives a page reload via `sessionStorage`; **sign out** returns to the landing page.
- If there are no records at all, **"explore the dashboard with demo data"** generates demo data and opens the dashboard
  (the generated data is fully compatible with the PWA).

<p align="center">
  <img src="docs/screenshots/10-landing-login.jpg" alt="Sign-in section — email and 2FA code" width="100%">
</p>

**Dashboard cards** (all read-only from `localStorage["bitcycling.v1"]`)
- 6 KPIs (balance + €, total earnings, today km/limit, total km, rides + pedaling time, badges/level),
  a **level & XP** bar (same `LEVELS` + XP formula as the PWA), a **daily goal** (100 km limit,
  remaining km → BTCYC), a **last-7-days bar chart** and a **30-day earnings area chart** (same `last7`/ledger logic).
- Recent activity ledger, rides (km/min/avg. speed + the ride's BTCYC equivalent), 5 quests (progress +
  Claimed/Ready status), 11 badges, orders, notifications, **profile & membership** (wallet ID, invite code,
  2FA/phone/payment tags) and a **security card** (sessions + speed violation record).
- The icon set also works here with `ICONS` + `EMOJI_ICONS` back-compat; the layout uses the same
  PWA tokens (emerald, gold, `#F2F6F4`, Manrope + Space Grotesk), a glass sticky top bar, a `.reveal` staggered entrance
  (respecting `prefers-reduced-motion`), responsive breakpoints at 1080/900/640 px.

| Dashboard header + 6 KPIs, level & daily goal | 7-day distance + 30-day earnings charts |
|---|---|
| <img src="docs/screenshots/11-panel-dashboard.jpg" alt="Dashboard — KPIs, level and daily goal" width="100%"> | <img src="docs/screenshots/12-panel-charts.jpg" alt="Dashboard — distance and earnings charts" width="100%"> |

| Activity ledger + my rides | Quests & badges |
|---|---|
| <img src="docs/screenshots/13-panel-ledger.jpg" alt="Dashboard — recent activity and rides" width="100%"> | <img src="docs/screenshots/14-panel-quests.jpg" alt="Dashboard — quests, badges, orders, notifications" width="100%"> |

> Test: calculator scenarios (0/150/300/700/800 km), sign-in error paths + successful sign-in, session
> restore and sign-out, and the dashboard KPI/badge/quest/list/chart counts were verified with DOM assertions;
> the PWA `index.html` opened with demo data ran **error-free in the console**, and the `web.html` console showed
> **0 warnings / 0 errors**. Screenshots: dashboard, hero, calculator, sign-in card.
>
> **Landing enrichment tests:** 12 sections in place, 77/77 icons hydrated (0 unresolved `data-ico`,
> verified by resolving every slot against `ICONS`/`EMOJI_ICONS`),
> counters at their target values (12,400+ / 1,860,000 km / 93,000 BTCYC / 16), 2 copies each in the ticker &
> slogan strip, mockup/route/chip/comment/CTA assets complete; existing counts preserved (4 steps, 8 features, 6 products,
> 6 FAQ, 14 chips, calculator 7.50). Measured with hidden iframes at **320/340/341/360 px**: 0 horizontal overflow,
> the mockup is not clipped; on desktop `scrollWidth − clientWidth = 0`. Demo seed → sign out → sign in with email+2FA →
> 6 KPI → sign-out regression, console error-free.
>
> The phone mockup was also compared **1:1 against the real PWA home screen**: balance 13.75, ring offset
> 220.139, greeting/streak/avatar, 4 stats (12.4 / 1 / 62.4 / 7), "Ways to earn" cards, 5-tab
> navigation and the theme icon (moon in light mode) all match; the mockup values are read live from state, with no
> overflow at 340/320/300 px widths.

---

## v5 — Social feed removed (product decision)

- The **social feed** on the Home screen (like / comment / share posts) was removed: it duplicated the
  community leaderboard and the social-media contest without strengthening the ride → earn → redeem loop.
- Removed together with it: the `FEED` dataset, the like/comment state and seed data, the comment modal,
  the feed render block and the **"Interact in the feed"** daily quest (the quest badge now shows `/4`).
- The read-only panel in `web.html` was updated to match (same 4 quests, no `todaySocial` counter).
- Unchanged: friends, invite codes, badges, notifications, streaks, the social-media contest and Bike Fest.

---

## v6 — UI refresh & flow improvements

**Visual**
- **Bottom content no longer hides under the tab bar:** the scroll area gets extra bottom space (`126 px + safe area`).
- **Top bar fits small phones:** at ≤430 px the balance chip drops its unit, icon buttons shrink to 36 px and the subtitle hides; a permanent **DEMO** chip sits next to the logo. At ≤380 px the title, chip and buttons shrink further so “Bitcycling” is not truncated.
- **Home:** daily-goal pill under the balance (`Daily goal 25 km · 12.6 km left` / `reached!`); stat labels are now “today distance” / “total distance”.
- **Ride:** Start / Finish sit right under the metrics; map 196 px, gauge ≤208 px, so controls and gauge fit the first screen.
- **Market:** compact demo strip, larger rounded icon tiles, one price button per card (`Buy · 14.00 BTCYC` / `Details · 14.00 BTCYC`).
- **Wallet:** “Real value” cell removed; one “demo points · no cash value” note; compact address card.
- **Profile:** Settings first; security, avatar and devices under *Demo details* at the bottom.
- **Events:** QR counter, manual code entry, and a scanned-codes list under the QR panel.

**New / changed behaviour**
- **Onboarding:** first step states “This is a demo — no real payments, products or rewards”; the last step says camera, location and notifications are asked only when used.
- **GPS auto-pause:** below 1.5 km/h (or when fixes stop) the ride shows “Auto-paused · waiting for movement”, the clock stops and resumes on movement.
- **Speed alerts:** above 36 km/h a vibration + short tone warns once (`Approaching the speed limit`); above 40 km/h a second cue marks the violation. Audio follows device volume / silent mode.
- **Ride records:** *Personal records* card (longest ride, fastest average, top speed); `maxSpeed` is saved per ride and shown in the ride detail. Older seed rides show “Not recorded yet”.
- **Share card:** route preview drawn in the top-right corner of the summary PNG.
- **QR events:** manual event-code entry, “Codes today: X / 10 · Y left” counter, *Scanned codes* history (last 30: code, city, time, bonus).
- **Bike Fest detail:** tapping the Fest card opens a modal with date, route, prize pool and riders plus the registration button.
- **Badges:** locked badges show progress (`62/250`, `6/10`).
- **Settings:**
  - *Daily ride reminder* — local notification when the app opens if today’s goal is still open (one per day).
  - *Earning notifications* now really gate earning/bonus notifications.
  - *Theme* — System / Light / Dark; “System” follows the device setting.
  - *Text size* — Standard / Large (`html[data-textsize]`).
  - *High contrast* — stronger borders and text (`html[data-contrast]`).
  - *Distance units* — km or mi for distances (goal, home stats, ride, history, records); speed and reward rules stay in km.
- **Empty states:** records and QR history have their own guidance.

**Verification**
- `npm test` → 98 PASS / 0 FAIL, static i18n 8 PASS / 0 FAIL; `node test-i18n.js` → 33 PASS / 0 FAIL (0 missing translations); `node test-smoke.js` → 34 PASS / 0 FAIL; `npm run check:release` → 42 PASS / 0 FAIL / 6 PENDING (legal placeholders).
- The new flows (goal pill, mile units, manual QR + history, Fest modal, badge progress, settings toggles, reminder) were exercised in Chromium; console was error-free.
- Store screenshots (`npm run store:assets`) were **regenerated** with the new UI (24 screenshots, 3 feature graphics, icon).
- `releases/bitcycling-debug.apk` was **rebuilt with the v6 UI** (`npm run android:apk`): the new `index.html`/`app.js` are inside the APK (checked: `heroGoal`, `demo-chip`, `qrManual`, `rideRecords`, `maxSpeed`, `applyDisplaySettings`); 7,141,250 bytes, SHA-256 `679faf280f39010c05bfa3470795f5d1257fae41d2769c8b98021feedfdf8b06`. The APK was not installed on a phone or emulator in this session.
- Not verified: real phone (camera, GPS auto-pause, vibration/audio), release signing, iOS build.

---

## Business rules (exact match with the project file)

| Rule | Implementation |
|---|---|
| 20 km = 1 BTCYC | Cumulative credit inside `accumulate()` |
| Daily max 100 km | Credit capped with `min(todayEligibleKm, 100)` |
| 40 km/h speed limit | Over-limit segment does not count as `eligible` + violation log |
| Repeated violation → suspension | Ride stops on the 3rd violation + full-screen suspension, appeal flow |
| Real info + selfie + 2FA | Mandatory step in the sign-up flow |
| Free demo access | 4th sign-up step shows “Demo access — no payment” (no card, no fee) |
| QR events (city/country) | 1–5 BTCYC, 10 codes per day; real camera scanning |
| Bike Fest (2× per year) | Event card + registration |
| Competition prizes | Distance / QR / social prizes |
| Store rental (brands) | B2B pitch in the Market section |
| BTCYC → Euro value | `BTCYC_EUR = 0.8` (long-term goal: exchange listing) |
| Wallet-to-wallet transfer | Unique `BCYC-` address, mandatory 2FA, `send/receive` in the ledger with a transaction no |

---

## Technical notes

- **Theme:** default **light** — `--primary #059669` (emerald), gold BTCYC badge, light `#F2F6F4` background,
  18–26 px corner radius, `Manrope` + `Space Grotesk`, phone frame (≥820 px). `data-theme="dark"`
  selects the dark variant (`#0B1412` background, semi-transparent surfaces); all colors are derived from CSS variables.
- **Map:** Leaflet 1.9.4 + OpenStreetMap tiles (keyless); if the CDN cannot be loaded, the SVG route
  animation on the ride screen stays active. If the jsQR 1.4.0 library is defined, camera scanning kicks in.
- **State:** a single object `localStorage["bitcycling.v1"]`; daily counters reset when the day changes
  (including the transfer limit); badges, friends, notifications, streaks and the session list live here too.
- **PWA:** `manifest` (SVG + 192/512 PNG + maskable icon) + service worker (`bitcycling-v9`, network-first, precaches the PWA, landing page, vendor libraries and fonts for offline use).
- **Self-hosted runtime:** Leaflet 1.9.4, jsQR 1.4.0, Three.js 0.160.0 and the Manrope / Space Grotesk fonts live in `vendor/` (licences included), so the app has no third-party CDN dependency. The only external requests are OpenStreetMap map tiles.
- **Ride engine:** per-second tick; speed is a random walk (11–37 km/h) with a 3.5% chance of a short over-limit spike
  (limit +2…+9 km/h);
  in the simulation time is accelerated by `mult`; a route point is generated on every tick (`simPoint`).
- **Tested flows:** start ride → credit → finish summary → route map, QR bonus (camera + sim),
  marketplace redemption, transfer (limit + 2FA), invite code, friends/session, badge/streak, suspension + appeal,
  theme switch (including the tile filter), sign-out/reset, **visual packs** (icon set, speedometer,
  button/card hierarchy, QR viewfinder, glass top bar, dark depth) — **console error-free**.
- **Web page tests (`web.html`):** calculator (0/150/300/700/800 km scenarios + product chips),
  sign-in error paths (invalid email, no account, wrong email, wrong 2FA), successful sign-in +
  session restore + sign-out, all dashboard cards (KPI, level, daily goal, 2 charts, ledger,
  rides, quest, badge, order, notification, profile, security), data compatibility with the PWA and the
  **1:1 match between the phone mockup and the PWA home screen** (balance, ring offset, stats, tab names, live updates,
  no overflow at 300–340 px) — **0 warnings / 0 errors**.

---

## Security notes

- **XSS discipline:** the UI is built with `innerHTML`, so every value that can reach a
  template from outside (form fields, server state, localStorage) must go through
  `esc()`; attribute sinks use `escAttr()`, and image URLs use `safeUrl()`
  (data:image only). Never interpolate a raw value into a template.
- **Strict CSP:** `script-src 'self'` only - no `'unsafe-inline'` and no remote CDN origins;
  there are no inline `<script>` blocks and no inline event handlers anywhere. An injected
  `<script>` or `on*=` markup is blocked by the policy even if an HTML-injection bug slipped in.
  The CSP lives in HTML `<meta>` tags (and the same policy as a header in `server.js`).
- **GitHub Pages limitation:** Pages sends **no custom headers** and ignores `_headers`,
  so on the Pages deployment only the meta CSP is enforced (no X-Frame-Options,
  nosniff or Referrer-Policy headers). `_headers` is kept for Netlify/Cloudflare where
  it is honoured; if header-level control is needed, put the demo behind one of those.
- **API endpoint guard:** `API.setEndpoint()` and `base()` accept only plain
  `http(s)://host[:port]` origins, so a poisoned `localStorage["bitcycling.api"]`
  can never steer the Bearer token at a `javascript:`/`data:` URL.
- **Regression tests:** `node sec-test.js` (with `node server.js` running) attacks the
  dev server (traversal, leakage, methods, headers) and re-checks the XSS/CSP
  invariants above. It must stay at 0 FAIL before any deploy.
  `node test-pixel-video.js` needs no server: it runs `pixel-video.js` against a
  stub DOM and asserts that all 8 scenes draw, the rAF loop **stops** at the end of
  the film (no idle 60 fps churn), that space replays and that space is not stolen
  from a focused chapter chip.
