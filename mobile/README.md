# AccessFlow Mobile

Accessible fintech prototype built with Expo, React Native and TypeScript. The app uses the live AccessFlow backend only; it contains no simulated balances, transactions or transfer responses.

## Prerequisites

- Node.js 20 or newer
- Expo CLI (installed locally as `@expo/cli`)
- Running AccessFlow backend at `/api/v1`
- MongoDB replica set `rs0` for backend transaction support

## Setup

From `C:\Users\HOP\Desktop\accessflow\mobile`:

```bash
npm install
cp .env.example .env
```

Set `EXPO_PUBLIC_API_URL` in `.env`:

```env
EXPO_PUBLIC_API_URL=http://localhost:5000
```

Use `localhost` only for an Android emulator on Windows or when the backend and host resolve the same way. For a physical phone or iOS simulator, use the machine's LAN address:

```env
EXPO_PUBLIC_API_URL=http://192.168.1.10:5000
```

Ensure phone and computer are on the same Wi-Fi network and that Windows Firewall allows port `5000`.

## Backend preparation

From `C:\Users\HOP\Desktop\accessflow`:

```bash
npm run seed
npm run dev
```

Demo accounts:

```text
demo.user1@accessflow.local
demo.user2@accessflow.local
Password: Demo@12345
```

Researcher/admin account:

```text
admin@accessflow.local
Password: Demo@12345
```

The admin account can access **Profile → Research Console**. Banking users do not see that entry and are redirected away from `/research`.

## Run

```bash
npm start
```

Then open the app with Expo Go or an Android/iOS emulator. Platform scripts:

```bash
npm run android
npm run ios
```

## Features

- Secure token storage on native with optional "remember me"; browser fallback storage on web for demo use.
- Session expiry handling.
- Live account, balance, transaction list and transaction detail screens.
- Two-step transfer workflow: review, confirm and cancel using backend APIs with an idempotency key.
- Accessibility Centre backed by the API's preference endpoints.
- Voice guidance, haptics, native screen-reader labels, financial-announcement controls, privacy mode, high contrast, text scaling and light/dark themes.
- Step-by-step spoken transfer guidance with recipient lookup status, bank confirmation, amount entry, fee/total review, confirmation progress, success and failure states.
- User-facing MAM dimension information from the backend reference endpoint.
- Admin-only research console for sessions, MAS scoring, SUS responses, task evaluations and JSON/CSV export.
- Pseudonymous participant codes, mandatory MAS evidence and backend-authoritative score calculation.
- Loading, empty, error, offline and session-expired states.

Accessibility settings are API-backed except light/dark theme choice, which is stored on the device through Expo SecureStore/AsyncStorage. Profiles are Balanced, Voice, Vibration, Contrast, Simple and Custom; fine-tuning a preset persists `preferredAccessibilityMode: 'custom'`.

## Verification

```bash
npm run typecheck
npm run lint
npm test
npm run build:web
```

Documentation:

- `docs/mam-accessibility-mapping.md` — runtime MAM mapping
- `docs/mas-scoring-rubric.md` — MAS anchors, evidence and completion rules
- `docs/preference-verification-matrix.md` — expected preference behaviour
- `docs/screen-reader-checklist.md` — manual TalkBack/VoiceOver procedure
- `docs/correction-verification-report.md` — automated/component-tested/manually device-tested/NOT VERIFIED evidence and current results

Current automated results: typecheck passed, lint passed, 45/45 Node tests passed and web export passed. Native screen-reader results are **NOT VERIFIED** until the checklist is completed on a device. The short summary below is not a substitute for that record.

Device verification checklist (Android TalkBack and iOS VoiceOver):

| Step | Expected spoken guidance |
| --- | --- |
| Open app or sign in | Screen purpose and primary action; welcome and real balance after authentication |
| Enter recipient number | Step 1 of 4, lookup progress, recipient name/bank/number, bank confirmation prompt |
| Recipient not found | Helpful error plus `Check number` and `Clear and try another` actions |
| Enter amount | Step 2 of 4, real available balance, typed/keypad amount in naira |
| Review | Step 3 of 4, fee and total debit; no funds moved before explicit confirmation |
| Confirm | Processing notice, success/failure result, new balance on success |
| Navigate tabs | Screen title, purpose and primary action |

App speech, including the voice-preview control, is used only when no native screen reader is active, so TalkBack/VoiceOver users do not hear duplicate speech. Android uses Stop/Replay instead of promising unsupported pause/resume.

## Notes

- Password recovery is intentionally absent because the backend does not provide that endpoint.
- Amounts are stored as kobo in the backend; the app formats naira for display and sends reviewed transfer amounts as fixed two-decimal strings.
- Expo Speech supplements TalkBack/VoiceOver and is not a replacement for native screen readers.
- The repository contains no approved ethics/consent protocol, participant results or research findings; the research console only records assessor-entered data.
