# Google Play — Data Safety form (demo build 1.0.0)

Package: `app.bitcycling.mobile` · Version: 1.0.0 (versionCode 1) · Build type: local-only demo

> Fill the Play Console form with the answers below only for the **current demo build**. When a backend, real accounts, analytics or real payments are enabled, use the "When the backend goes live" section instead.

## 1. Data collection and security

| Play Console question | Answer | Why |
|---|---|---|
| Does your app collect or share any of the required user data types? | **No** | No developer server, no analytics, no ads SDK. Profile, selfie, ride routes, wallet and orders stay in local storage (Capacitor Preferences / `localStorage`). Camera, photo and location data are used on-device only and are not sent to the developer. |
| Is all of the user data collected by your app encrypted in transit? | **Yes** (only network traffic is HTTPS map-tile requests) | `tile.openstreetmap.org` is fetched over HTTPS. There is no developer API traffic unless an operator configures `bitcycling.api` (not configured in the demo build). |
| Do you provide a way for users to request that their data be deleted? | **Not applicable / data is not collected** | No server-side account exists. "Reset demo data" in Profile deletes local data; uninstalling also removes it. Mention this in the deletion note. |

## 2. Data types

**None.** Do not tick any data type when the answer above is "No".

### OpenStreetMap caveat (read before submitting)

The ride map loads raster tiles directly from `tile.openstreetmap.org`. Those requests expose the device IP address and the requested tile coordinates to the OpenStreetMap Foundation for a short time. The app does not store or receive this data, and there is no map SDK.

- This form treats that request as **not collected** (no storage by the developer, no analytics, no identifier, ephemeral request only).
- If your compliance reviewer wants to treat tile coordinates as shared approximate location, switch the demo to a contracted tile provider with a data-processing agreement (or ship without online tiles) **before** release, or declare **Location → Approximate location → Shared → App functionality → Not linked to the user**.
- Do not use the public OSM tile servers for a production app with significant traffic; their tile usage policy forbids it. Pick a commercial provider before the public launch.

## 3. Other Play Console sections

| Section | Answer |
|---|---|
| Ads | **No ads** (no ad SDK). |
| App access | Demo is open without a real account: tap **"Explore with demo data"**. Optional demo login: `alex@bitcycling.app`, 2FA code `240519` (shown on screen). Add this to "App access → Instructions". |
| Target audience | **16+** (select 16–17 and 18+). The app is not designed for children; privacy policy says under 16 should not create an account. |
| Content rating | Complete the IARC questionnaire using `store/forms/content-rating.md`. |
| Financial features | None. No real payments, lending, crypto exchange or money transfer. BTCYC is a virtual demo point. |
| Health apps | Not a medical device, no diagnosis/treatment; health & fitness category only. |
| Government / news / social | Not applicable. No real user-to-user communication (leaderboards, clubs and transfers are simulated locally). |
| Data safety privacy policy URL | `https://YOUR-DOMAIN/privacy-tr.html` (TR) / `https://YOUR-DOMAIN/privacy.html` (EN). Must be a public HTTPS page before submission. |

## 4. When the backend goes live (replace the answers above)

| Data type | Collected | Shared | Purposes | Linked | Optional |
|---|---|---|---|---|---|
| Name | Yes | No (unless disclosed) | Account management, app functionality | Yes | No |
| Email address | Yes | No | Account management, authentication, service email | Yes | No |
| Phone number (if SMS 2FA) | Yes | SMS provider | Account management, authentication | Yes | No |
| User ID | Yes | No | App functionality, fraud prevention | Yes | No |
| Approximate / Precise location | Yes (ride start, end, route) | No | App functionality (ride tracking, fraud checks) | Yes | No (GPS ride); simulation optional |
| Photos or videos (selfie) | Yes | No | Identity/account verification | Yes | No |
| Other user content (market orders, transfers, QR scans) | Yes | No | App functionality, fraud prevention | Yes | No |
| App interactions (ride events, ledger) | Yes | No | App functionality, analytics (if added) | Yes | No |
| Crash logs / diagnostics (if Crashlytics/Sentry added) | Yes | Processor | Diagnostics | No | Yes |
| Purchase history (only if real payments added) | Yes (store/processor) | Payment processor | Payments, fraud prevention, legal | Yes | No |

Also update: encrypted in transit (HTTPS mandatory), data deletion request path (in-app account deletion + email), retention periods, and the privacy policy URL to the final policy. Keep this file in sync with Play Console and `docs/STORE_RELEASE.md`.

## 5. Security practices checklist for the real backend

- TLS everywhere; HSTS; no plain HTTP endpoints.
- Passwords hashed with a modern KDF; no demo codes in production builds.
- Encrypt or tokenise sensitive fields (selfie, phone) at rest; short retention.
- Real account deletion that removes server data (Apple 5.1.1(v) and Play data deletion policy).
- Signed store billing only; verify receipts server-side.
- No data sale; list every processor (hosting, email/SMS, map tiles, payments) in the privacy policy and Data Safety form.
