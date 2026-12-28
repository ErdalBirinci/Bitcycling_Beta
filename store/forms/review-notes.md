# App Review / Play review notes and demo access (paste into consoles)

> Replace `YOUR-NAME`, `YOUR-EMAIL` and `YOUR-PHONE` before submitting. These notes describe the **current local-only demo build**. Do not paste them into a production submission without updating them; see `docs/STORE_RELEASE.md` for the publish decision.

## App Review Information (App Store Connect)

| Field | Value |
|---|---|
| Sign-in required? | No. Use "Explore with demo data". |
| Demo account (optional) | `alex@bitcycling.app` |
| Demo 2FA code | `240519` (also shown on the verification screen) |
| Contact first / last name | `YOUR-NAME` |
| Contact phone | `YOUR-PHONE` |
| Contact email | `YOUR-EMAIL` |
| Notes | See English text below. |
| Attachment | Optional 30-second screen recording of: demo login → Ride → simulator 60× → finish ride → Market → Wallet → Profile. |

### Notes (English)

```
Bitcycling 1.0.0 is a local-only DEMO build. It has no server, no real accounts, no real payments, no real product delivery and no cash payouts.

How to test:
1. On the welcome screen tap "Explore with demo data" (no sign-up needed). To test the demo login instead, use alex@bitcycling.app with the 6-digit demo code 240519 shown on screen.
2. Open "Ride", keep "Simulation" selected, choose 60× or 600×, tap "Start ride", wait a few seconds, then tap "Finish and claim earnings". In "Real GPS" mode the app asks for location permission; the simulator works without it.
3. Events → "Scan QR code and claim the bonus" shows the QR demo flow; camera scanning is optional.
4. Market and Wallet (tap the BTCYC balance chip) show simulated orders and transfers using virtual BTCYC only. BTCYC has no monetary value in this build.
5. Profile → "Privacy policy" opens the bundled privacy policy. Profile → "Reset demo data" erases all local data and progress. No account exists on a server, so there is nothing to delete server-side.

Permissions: location is used only for the on-device ride map in real GPS mode; camera/photos only for QR scanning and the optional demo avatar. Demo data is stored only on the device. Map tiles load from OpenStreetMap over HTTPS (© OpenStreetMap contributors). The app works offline without map tiles.

No real purchases: the app takes no payment and shows no payment screen or card fields. Market trades and wallet transfers are clearly labelled simulations with virtual BTCYC points. No ads, no analytics and no tracking SDKs are included.
```

### TestFlight beta app description (external testers)

```
Bitcycling demo — help us test the offline cycling experience. Ride in simulation or real GPS mode, earn virtual BTCYC, try the market, events and wallet simulations, and tell us what feels clear or confusing. This is a demo: there are no real payments, real products or payouts. Feedback: YOUR-EMAIL
```

### TestFlight "What to Test"

```
- Demo login (Explore with demo data) and language switch (Profile → Language)
- Ride → Simulation (60× / 600×) → Finish and claim earnings
- Ride → Real GPS permission flow and map
- QR bonus button, Market checkout simulation, Wallet transfer simulation
- Profile → Privacy policy, Reset demo data, dark mode
```

## Google Play — App access instructions

```
Demo, no real account required. Tap "Explore with demo data" on the welcome screen. Optional demo login: alex@bitcycling.app, 2FA demo code 240519 (shown on the verification screen). No payment is taken and no server account exists. All features work offline; the ride map loads OpenStreetMap tiles when online. Reset demo data in Profile clears local data.
```

## Google Play — closed testing notes (12+ testers, 14 days)

```
Bitcycling closed test: local-only demo. Please try demo login, ride simulation (60×/600×), real GPS ride, QR bonus, market checkout simulation, wallet transfer simulation, language switch and reset. Report bugs and confusing text to YOUR-EMAIL. No real payments, products or payouts.
```

## Reviewer FAQ (if asked)

- **Where is the server?** None in this build. All data is local.
- **Is BTCYC real money?** No. It is a virtual demo point with no cash value.
- **Can users buy products?** No. Market and wallet are simulations.
- **Account deletion?** No server account; "Reset demo data" deletes local data.
- **Why does the app ask for location/camera/photos?** Optional GPS ride map, QR camera scan, profile selfie; all processed on-device.
- **Maps attribution?** Map data © OpenStreetMap contributors, shown on the map.
