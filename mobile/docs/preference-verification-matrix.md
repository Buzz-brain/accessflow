# Accessibility preference verification matrix

This matrix records how each preference is expected to behave. Evidence categories are defined in `correction-verification-report.md`:

- **Automated** — verified by typecheck, lint, build or integration/unit tests in this repository.
- **Component-tested** — verified as pure helper/component logic by Node tests; not native UI proof.
- **Manually device-tested** — requires a real device or browser assistive-technology run.
- **NOT VERIFIED** — no accepted evidence is available.

| Preference | Location | Expected behaviour | Verification |
| --- | --- | --- | --- |
| Voice guidance | Accessibility Centre → Voice guidance | App speech enabled/disabled; native screen reader speech is never duplicated by app speech | Component-tested; manually device-tested NOT VERIFIED |
| Financial announcements | Accessibility Centre → Voice guidance | Balances, amounts, fees and debits are spoken only when enabled and not privacy-masked | Automated decision tests; manual transfer read-back NOT VERIFIED |
| Speech speed | Accessibility Centre → Voice guidance | Preview and app speech use the saved `0.5–2.0` rate | Automated clamp tests; audio NOT VERIFIED |
| Privacy mode | Accessibility Centre → Privacy and interaction | Sensitive values are masked in visible text, accessibility labels and speech until deliberate reveal | Automated privacy label tests; manual reveal/hide NOT VERIFIED |
| Simplified navigation | Accessibility Centre → Privacy and interaction | Transfer tips are hidden or shortened; screen guidance and prompts use shorter wording | Component-tested registry/decision tests; manual walkthrough NOT VERIFIED |
| Vibration cues | Accessibility Centre → Privacy and interaction | Enabled haptics fire on feedback; disabled haptics do not; preview button demonstrates current setting | NOT VERIFIED — requires device |
| Vibration strength | Accessibility Centre → Privacy and interaction | Saved `0–100` value is retained and mapped to light/medium/strong feedback where supported | NOT VERIFIED — device-dependent |
| Touch tolerance | Accessibility Centre → Privacy and interaction | `low` gives largest hit slop, `medium` default, `high` smallest; key Pressables apply it | Component-tested; motor-accessibility effect NOT VERIFIED |
| High contrast | Accessibility Centre → Visual comfort | Stronger borders/backgrounds and all semantic colour tokens defined | Automated token tests; visual readability NOT VERIFIED |
| Text size | Accessibility Centre → Visual comfort | `AppText`, key controls and spacing scale from `1x` to `2x` | Automated scale tests; visual layout NOT VERIFIED |
| Theme mode | Accessibility Centre → Visual comfort | Light/dark choice persists on the device independently from API preferences | NOT VERIFIED — requires reload/device check |
| Accessibility presets | Accessibility Centre → Accessibility profile | Balanced, Voice, Vibration, Contrast and Simple apply coherent patches and announce the result | Automated registry tests; manual spot-check NOT VERIFIED |
| Custom mode | Accessibility Centre → Accessibility profile | Fine-tuning a preset persists `preferredAccessibilityMode: 'custom'`; backend accepts it | Automated registry/API/type tests |
| Full reset | Accessibility Centre → Reset button | All API-backed preferences return to backend defaults; local theme mode remains a device choice | NOT VERIFIED — requires device/reload check |

## Automated checks

```bash
cd mobile
npm run typecheck
npm run lint
npm test
npm run build:web
```

Current automated coverage includes guidance decisions, speech queue dedupe/priority/replay, money-to-speech formatting, hidden read-back suppression, voice-preview single-channel decision, privacy masking, MAM registry mapping, criterion-to-screen mapping, profile patches, custom mode, SUS readiness, high-contrast tokens and layout scale.

## Manual status

| Area | Status |
| --- | --- |
| TalkBack on Android | NOT VERIFIED — no device available |
| VoiceOver on iOS | NOT VERIFIED — no device available |
| NVDA/Screen Reader on web | NOT VERIFIED — browser/device testing not performed |
| Haptic strength across devices | NOT VERIFIED — device-dependent |
| Layout at 2x text scale | NOT VERIFIED — requires visual inspection |
| High-contrast readability | NOT VERIFIED — requires visual inspection |
| Native focus order and gestures | NOT VERIFIED — requires device run |

Use `screen-reader-checklist.md` for the manual procedure and `correction-verification-report.md` for current automated results. Record results there only after testing on the target device.
