# TalkBack and VoiceOver validation checklist

This checklist prepares manually device-tested validation. No Android TalkBack or iOS VoiceOver run has been performed in this repository, so every device row remains **NOT VERIFIED** until a tester records an actual result. Automated and component-tested evidence is summarised in `correction-verification-report.md`; it does not replace these rows.

## Setup

Android:

1. Open **Settings → Accessibility → TalkBack** and enable it.
2. Practise swipe-right/swipe-left navigation and double-tap activation.
3. Open the installed AccessFlow build; do not use Expo Speech as a substitute for TalkBack.

iOS:

1. Open **Settings → Accessibility → VoiceOver** and enable it.
2. Practise swipe-right/swipe-left navigation and double-tap activation.
3. Open the installed AccessFlow build; do not use Expo Speech as a substitute for VoiceOver.

App speech should remain available only when a native screen reader is not active. Confirm that enabling TalkBack/VoiceOver does not create duplicate announcements.

## Checklist

| # | Flow | Action | Expected result | Android | iOS |
| --- | --- | --- | --- | --- | --- |
| 1 | Launch/login | Focus email, password and sign-in | Each control announces its label; errors announce once with high priority | NOT VERIFIED | NOT VERIFIED |
| 2 | Navigation | Move through tab bar | Screen name, purpose and primary action are announced; hidden Research tab is not focusable for non-admin users | NOT VERIFIED | NOT VERIFIED |
| 3 | Home | Focus balance and privacy reveal | Balance is masked until deliberate Reveal; reveal/hide state is announced | NOT VERIFIED | NOT VERIFIED |
| 4 | Accessibility Centre | Toggle each preference | Switch state, label and description are announced; save confirmation follows | NOT VERIFIED | NOT VERIFIED |
| 5 | Speech preview | Run voice and vibration previews | Voice preview uses exactly one channel (native announcement or app speech, never both); haptic preview is felt where supported | NOT VERIFIED | NOT VERIFIED |
| 6 | Transfer step 1 | Enter recipient account number | Step purpose, lookup progress, recipient name/bank/account and bank confirmation prompt are announced | NOT VERIFIED | NOT VERIFIED |
| 7 | Transfer error | Use unknown recipient number | Error plus `Check number` and `Clear and try another` actions are reachable | NOT VERIFIED | NOT VERIFIED |
| 8 | Transfer step 2 | Enter amount by keyboard and keypad | Amount is announced in naira; keypad keys have labels; available balance respects privacy mode | NOT VERIFIED | NOT VERIFIED |
| 9 | Transfer step 3 | Focus fee, total and read-back controls | Fee and total are announced; Replay, Stop and Pause/Resume are reachable and labelled; Android shows Stop/Replay alternative text instead of promising pause/resume | NOT VERIFIED | NOT VERIFIED |
| 10 | Transfer step 3 | Run full read-back | Recipient, bank, account, amount, narration, fee, total and reference are read when revealed; when hidden, all sensitive values including reference are replaced by privacy-safe text | NOT VERIFIED | NOT VERIFIED |
| 11 | Transfer confirmation | Double-tap Confirm only after review | Processing notice, success/failure result and updated balance are announced; speech replay never confirms | NOT VERIFIED | NOT VERIFIED |
| 12 | Transactions | Open list and detail | Amounts, dates, status and privacy controls are announced; retry/empty/error states are reachable | NOT VERIFIED | NOT VERIFIED |
| 13 | Research Console | Sign in as admin and open console | Admin-only entry is announced; non-admin route redirects away and announces nothing sensitive | NOT VERIFIED | NOT VERIFIED |
| 14 | MAS scoring | Score one criterion and save | Score/evidence fields are labelled; anchor text and validation errors are announced | NOT VERIFIED | NOT VERIFIED |
| 15 | SUS | Answer one question and submit | Question text and 1–5 options are announced; duplicate-session error is announced | NOT VERIFIED | NOT VERIFIED |
| 16 | Export | Prepare CSV/JSON | Export progress, share action and failure states are announced | NOT VERIFIED | NOT VERIFIED |
| 17 | Touch tolerance | Set Low, Medium and High, then operate controls | Larger targets reduce mis-taps; all controls remain operable at every setting | NOT VERIFIED | NOT VERIFIED |
| 18 | Text scale | Set 2x and revisit key screens | No clipped primary controls; scrollable content remains reachable; labels do not overwrite each other | NOT VERIFIED | NOT VERIFIED |
| 19 | High contrast | Enable and revisit balance, buttons and cards | Text/background contrast is visibly stronger; no white-on-light-primary regression | NOT VERIFIED | NOT VERIFIED |
| 20 | Pause/resume | Pause and resume speech | Android reports pause/resume as unsupported; iOS can pause/resume where Expo Speech supports it | NOT VERIFIED | NOT VERIFIED |

## Recording results

Replace `NOT VERIFIED` only with an explicit observed result, for example `PASS`, `FAIL — issue #`, or `PARTIAL — note`. Include:

- device model and OS version
- screen-reader version
- app version and backend URL
- preference state used
- exact spoken output for any failure

Do not infer a pass from unit tests or web export. Automated tests cannot verify native screen-reader focus order, gesture handling or haptic strength.
