# Content rating questionnaires — demo build

Use for the Play Console IARC questionnaire and the App Store Connect age rating. Answer for the **demo build only**; redo both when real payments, real prizes, user-to-user features or social feeds are added.

## Google Play — IARC questionnaire (expected: Everyone / PEGI 3 / ESRB E)

| Topic | Answer | Note |
|---|---|---|
| Violence (violence, blood, sexual violence, cruelty) | No | None. |
| Sexuality / nudity | No | None. |
| Language / profanity | No | None. |
| Controlled substances (drugs, alcohol, tobacco) | No | None. |
| Gambling (real-money gambling, simulated gambling with real prizes) | No | BTCYC is a free virtual demo point with no cash value and cannot be bought or wagered. QR bonus is a free random reward, not a wager. |
| User-generated content / user interaction | No | Leaderboards, clubs, transfers and Bike Fest are simulated with local demo data; no real users can interact. |
| Shares user location | No | GPS is used on-device for the ride map; it is not shared with other users or the developer. |
| Digital purchases | No | No real payment in the demo. If the fake €1 screen is kept, remove it before submission — reviewers may read it as an undeclared purchase. |
| Ads | No | No ad SDK or ad content. |
| Miscellaneous (unrestricted web access, personal info sharing) | No | Only bundled legal pages; no in-app browser. |

Resulting rating is assigned by IARC; the expected outcome is lowest tier (Everyone / PEGI 3 / ESRB E). Confirm the actual certificates in Play Console and save them under `store/forms/`.

## Apple — App Store Connect age rating (expected: lowest tier, 4+ under current tiers)

| Question | Answer |
|---|---|
| Cartoon or Fantasy Violence; Realistic Violence; Sexual Content or Nudity; Profanity or Crude Humor; Alcohol, Tobacco, or Drug Use; Mature or Suggestive Themes; Horror/Fear Themes | None / No |
| Medical or Treatment Information | No (fitness/activity tracking only, no diagnosis or treatment) |
| Gambling and Contests | No (virtual points, simulated events, no real prize) |
| Unrestricted Web Access | No |
| User-Generated Content | No |
| Messaging and Chat | No |
| Advertising | No |
| In-App Purchases | No (demo takes no payment; remove the simulated payment screen before submission) |

Expected outcome: lowest age tier offered by App Store Connect. Confirm the label in the console; do not claim a specific age tier in the listing until the console shows it.

## App content / audience notes

- **Not directed to children.** Privacy policy and terms say 16+; Play target audience: 16+.
- **No ads, no data sale, no real-money features.**
- **Health disclaimer** is in the listing description and terms: not a medical device; ride safely.
- **Notifications**: local/browser notifications only; no marketing pushes.
