# Bitcycling — API contract (v1)

The PWA runs fully client-side (localStorage) by default. Point it at a backend with:

```js
localStorage.setItem('bitcycling.api', 'https://api.example.com');
localStorage.setItem('bitcycling.token', '<jwt>');   // optional in dev
```

All endpoints are JSON. Auth, when required: `Authorization: Bearer <jwt>`.
Errors: non-2xx status + `{ "error": "code", "message": "..." }`.

## Endpoints

| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | Liveness probe (no auth) |
| GET | `/me/state` | Full client state snapshot (read-through cache) |
| PUT | `/me/state` | Write-through state snapshot; server is the ledger of record |
| POST | `/auth/register` | `{ name, email, phone, password }` → `{ token, user }` |
| POST | `/auth/login` | `{ email, password }` → `{ token, user, requires2fa: true }` |
| POST | `/auth/2fa` | `{ email, code }` → `{ token, user }` |
| POST | `/events` | Domain event (client-side analytics/ledger feed): `{ name, payload, ts }` |
| POST | `/rides` | Completed ride: `{ km, eligibleKm, seconds, violations, source, points[] }` → `{ creditedKm, btcyc }` |
| POST | `/transfers` | Wallet transfer: `{ toEmail, amount, code }` (2FA) → `{ ok, txId }` |
| POST | `/payouts` | BTCYC → EUR: `{ amount, code }` → `{ ok, eur, fee, txId }` |
| GET | `/leaderboard` | Monthly community board |

## Domain event names (POST /events)

`ride_start`, `ride_pause`, `ride_finish`, `qr_scan`, `fest_join`, `quest_claim`,
`badge_earn`, `market_redeem`, `transfer_send`, `payout_request`, `signup`, `login`.

## Server responsibilities (when implemented)

- Ledger of record for BTCYC (the client mirrors, never decides);
- Enforce the same business rules server-side: 20 km = 1 BTCYC, 100 km/day cap,
  40 km/h speed cap (3 violations = suspension), 2FA on transfers/payouts;
- Idempotency keys on `/rides`, `/transfers`, `/payouts` (client sends `ts` + local `rev`);
- Rate limiting per user/device; tamper checks on ride payloads.

## Client behaviour

- Writes are queued offline and replayed **in order** on `online`;
- Repeated state writes collapse to the newest snapshot;
- Demo identity (`alex@bitcycling.app`) is stripped before any server write;
- `API.sync(state)` is debounced (2.5 s) and called from `save()`.
