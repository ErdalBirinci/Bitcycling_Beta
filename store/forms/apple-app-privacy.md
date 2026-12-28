# Apple App Store Connect — App Privacy answers (demo build 1.0.0)

Bundle: `app.bitcycling.mobile` · Version 1.0.0 (build 1) · iPhone only (`TARGETED_DEVICE_FAMILY = 1`)

> Use these answers only for the **current local-only demo build**. Update them before enabling a backend, analytics, crash reporting or real purchases.

## 1. App Privacy summary

| App Store Connect question | Answer |
|---|---|
| Do you or your third-party partners collect data from this app? | **No** |
| Data types to select | **None** → summary shows **"Data Not Collected"** |
| Tracking | **No**. The app does not track users across apps/websites, so no App Tracking Transparency prompt is needed. |
| Third-party SDKs | None (no ads, analytics, attribution, crash or social SDKs). |
| Third-party network requests | Map tiles from `tile.openstreetmap.org` (HTTPS). No SDK, no account, not stored by the developer; treated as not collected. See the Google form caveat — the same rule applies here. |

Keep the existing `ios/App/App/PrivacyInfo.xcprivacy` manifest consistent: no collected data types, no tracking domains. If a backend or SDK is added, update both the manifest and App Store Connect.

## 2. Permissions and on-device use (for App Review notes)

| Permission / data | Where it is used | Leaves the device? |
|---|---|---|
| Location (when in use) | Real GPS ride mode, map centring | No. Simulation mode works without it. |
| Camera | QR scan, profile selfie | No; the photo stays in local storage. |
| Photo library | Choosing a profile selfie | No. |
| Local notifications | Ride/earning reminders (optional) | No. |
| Local storage | Profile, rides, wallet, orders, settings | No. |

The app has **no server account**. Demo login is `alex@bitcycling.app` with demo code `240519` (printed on screen); "Explore with demo data" works without login. Profile → **Privacy policy** opens the bundled policy page.

## 3. Age rating answers (App Store Connect)

Answer the content questionnaire with **"No / None"** for violence, profanity, horror, medical/treatment information, gambling, contests, unrestricted web access, user-generated content, messaging/chat, advertising and in-app purchases. Expected result: the lowest age tier shown in App Store Connect (4+ under current tiers) — confirm the labels in the console.

Notes:
- **In-App Purchases = No**: the demo takes no payment. The fake "€1 payment" screen in the demo can make a reviewer think real IAP is missing. Remove that screen (or gate it out of the demo build) before submitting to App Review.
- **Contests = No**: leaderboards, Bike Fest and prizes are simulated with virtual points and no real prize.
- If real payments or real prizes are added, the answers and the rating must change.

## 4. When the backend goes live (replace "Data Not Collected")

| Apple data type | Collected | Linked to user | Tracking | Purposes |
|---|---|---|---|---|
| Contact Info → Name | Yes | Yes | No | App Functionality |
| Contact Info → Email Address | Yes | Yes | No | App Functionality |
| Contact Info → Phone Number (if SMS 2FA) | Yes | Yes | No | App Functionality |
| User Content → Photos or Videos (selfie) | Yes | Yes | No | App Functionality |
| User Content → Other User Content (routes, orders, transfers) | Yes | Yes | No | App Functionality |
| Location → Precise Location (ride GPS) | Yes | Yes | No | App Functionality |
| Identifiers → User ID | Yes | Yes | No | App Functionality |
| Usage Data → Product Interaction | Yes (if analytics added) | Yes/No | No | Analytics, App Functionality |
| Diagnostics → Crash Data | Yes (if crash SDK added) | No | No | App Functionality |
| Purchases → Purchase History (if real IAP) | Yes | Yes | No | App Functionality |

Also add: data retention/deletion (in-app account deletion + request URL), "Data is encrypted in transit" (yes), and the privacy policy URL.

## 5. App Review information (paste into App Store Connect)

See `store/forms/review-notes.md`. Required before submission: contact name/phone/email (replace placeholders), demo access steps, and the privacy policy URL `https://YOUR-DOMAIN/privacy.html` (EN) / `https://YOUR-DOMAIN/privacy-tr.html` (TR).

## 6. Hard blockers for the public App Store (summary)

1. Apple Guideline **2.2**: demos, betas and trial versions do not belong on the App Store; use TestFlight. A permanent "demo" listing is at high rejection risk even with perfect forms.
2. Simulated payment (€1), simulated identity verification and real-product/payout claims can be treated as misleading (Guidelines 2.1, 2.3.1, 3.1.1).
3. No server account, no real product delivery → the core "earn and redeem" promise is not delivered.
4. Real-money access fee later must use Apple In-App Purchase (Guideline 3.1.1); external payment links need a specific exception (e.g. reader apps) that does not fit this app.
5. Real accounts later require in-app account deletion (Guideline 5.1.1(v)).
