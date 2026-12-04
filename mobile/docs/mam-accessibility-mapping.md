# Mobile accessibility mapping

This document describes how the backend MAM (Mobile Accessibility Model) is connected to the AccessFlow mobile runtime. The MAM is a research model for describing and measuring accessibility support; it is not a scoring engine inside the app.

## Backend model

The backend defines five MAM dimensions and twenty-five criteria:

- `P` — Perceptual
- `O` — Operational
- `C` — Cognitive
- `S` — Security
- `A` — Assistive Technology Integration

Criteria use the codes `P01`–`P05`, `O01`–`O05`, `C01`–`C05`, `S01`–`S05` and `A01`–`A05`. MAS scoring uses the backend weights `P 0.20`, `O 0.20`, `C 0.20`, `S 0.25` and `A 0.15`, and MAS results are stored as backend snapshots. The mobile app does not calculate, store or fabricate MAS scores.

## Runtime registry

`src/features/accessibility/mam/mamAccessibilityRegistry.ts` maps each backend dimension and criterion to concrete runtime requirements, screens, components, services and preference keys. It also provides:

- `getMamDimension`, `getMamCriterion`, `getCriteriaForDimension`, `getCriteriaForScreen`
- `ACCESSIBILITY_PROFILES` and `profilePatchForMode`, including the `custom` mode
- `getTouchHitSlop`
- `isSimplifiedGuidance`, which honours an explicit `simplifiedNavigation: false` even when the mode is `simplified`

Manual fine-tuning in the Accessibility Centre sends `preferredAccessibilityMode: 'custom'` unless the user explicitly chooses another preset.

`src/features/accessibility/hooks/useAccessibilityLayer.ts` is the shared entry point for components that need preferences, feedback, MAM metadata, touch tolerance or simplified guidance.

## Privacy behaviour

Privacy mode is persisted through the backend accessibility preferences. While preferences are loading, the app treats sensitive information as protected.

Sensitive fields use masked placeholders in visible text and privacy-safe messages in accessibility labels and speech until the user deliberately chooses a reveal control:

- balances
- account numbers
- amounts
- recipients
- narrations
- general transaction details

`src/services/privacy/privacyLabels.ts` supplies privacy-safe labels, hidden-value messages and masked display values. `src/features/accessibility/hooks/useSensitiveReveal.ts` owns per-scope reveal state and announces reveal/hide actions. `PrivacyRevealButton` exposes the intentional reveal control. Reveal scopes are separated by record/screen where records differ, including per-transaction rows, transfer read-back and review details, so one deliberate reveal does not unlock unrelated records. The balance card and account-details list intentionally share the `account-overview` scope so one control reveals the same account consistently. When privacy mode is off, the balance-card eye still allows a temporary manual hide/reveal.

When privacy mode is enabled, reveal state is cleared. Signing out, resetting preferences or disabling privacy mode also clears or relaxes reveal state appropriately.

## Speech queue and read-back

`src/services/feedback/speechQueue.ts` queues announcements one at a time. It:

- drops duplicate text
- prevents standard speech from interrupting critical speech
- supports replay, stop, cancel, pause and resume integration
- keeps the last announcement available for replay

`FeedbackProvider` uses the queue for app speech and keeps native TalkBack/VoiceOver announcements independent. On Android, pause/resume is reported as unsupported. On web, speech starts only after a user gesture because browsers block autoplay.

`buildTransferReadback` in `src/services/feedback/spokenGuidance.ts` produces an ordered transfer read-back covering recipient, bank, account number, amount, narration, fee, total and reference. When privacy is active and not revealed, it substitutes privacy-safe messages for all sensitive values, including the reference. Voice preview uses one channel only: a native announcement when a screen reader is active, otherwise app speech. The review screen labels the read-back as critical and exposes Replay, Stop and Pause/Resume controls; Android shows Stop/Replay guidance because pause/resume is unsupported. Speech completion never confirms the transfer; confirmation remains a separate deliberate button.

## Accessibility Centre

The Accessibility Centre exposes:

- voice guidance
- financial announcements
- speech speed
- privacy mode
- simplified navigation
- vibration cues
- vibration strength
- touch tolerance
- high contrast
- text size
- theme mode
- accessibility profiles: Balanced, Voice, Vibration, Contrast, Simple and Custom

All accessibility preferences except local theme mode are persisted through `/api/v1/accessibility/preferences`. Voice, vibration, touch-tolerance, high-contrast and text-size changes are accompanied by previewable or immediately visible effects; the full expected behaviour is recorded in `preference-verification-matrix.md`. High-contrast light/dark themes define every semantic colour token, and `layoutScale` grows button, keypad, switch, segmented-control and row geometry as text size increases.

## Research console

Admin users can open the Research Console from the profile screen. The tab is hidden from the main navigation and the route redirects non-admin users to `/home`.

The console provides:

- session start and completion with pseudonymous participant codes
- MAS draft scoring with documented anchors and mandatory evidence
- SUS questionnaire loading from backend question definitions
- task start, completion and abandonment recording
- aggregated report and JSON/CSV export

The mobile app submits data only; MAS, SUS and task metrics are calculated by the backend. See `mas-scoring-rubric.md` for the scoring standard and `screen-reader-checklist.md` for manual validation steps.

## Verification

Mobile verification commands:

```sh
npm run typecheck
npm run lint
npm test
npm run build:web
```

Research evaluation screens are implemented and covered by type checking, linting and backend integration tests. Current automated results and the distinction between automated, component-tested, manually device-tested and NOT VERIFIED evidence are recorded in `correction-verification-report.md`. Native device testing with TalkBack/VoiceOver/NVDA remains manual and is not verified here.

## Known limitations

- Native assistive-technology verification requires real devices and cannot be completed by automated tests alone.
- Web speech depends on browser speech-synthesis support and a user gesture.
- Android pause/resume is not reliable in `expo-speech`; the provider reports `false` on Android.
- MAS/SUS/evaluation reporting is backend-authoritative; the mobile console presents researcher-entered data and reports but does not calculate scores locally.
- No approved ethics/consent protocol or participant findings are included in this repository.
