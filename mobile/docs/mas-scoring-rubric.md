# MAS scoring rubric

This document defines the scoring anchors used by the AccessFlow MAS research console. It is an implementation aid for consistent admin scoring; it is not an ethics approval, participant protocol, or set of research findings.

## Score scale

Every MAM criterion is scored from `0` to `100`. The mobile console shows these anchors while scoring:

| Score | Meaning |
| --- | --- |
| `0` | No evidence, or the criterion is not met |
| `25` | Severe gaps; substantial support required |
| `50` | Partial implementation; some gaps remain |
| `75` | Mostly implemented; minor gaps remain |
| `100` | Fully implemented with clear evidence |

A score between anchors is allowed only when the assessor records evidence that explains the intermediate value. The score and evidence are saved together to the backend. Missing criteria are never converted to zero and never silently skipped.

## Dimension guidance

Use the criterion's declared assessment method from the backend as the primary evidence source. The dimension guidance below only helps interpret the common 0–100 scale.

| Dimension | Code | Scoring focus |
| --- | --- | --- |
| Perceptual | `P` | Visible text, contrast, text scaling, readable labels and non-colour-only cues |
| Operational | `O` | Task flow length, error recovery, keypad/control operation, confirmation steps |
| Cognitive | `C` | Clear instructions, simplified guidance, progress feedback, predictable wording |
| Security | `S` | Privacy masking, deliberate reveal, explicit transfer confirmation, read-back |
| Assistive Technology Integration | `A` | Screen-reader labels, focus order, announcement handling, replay/stop controls |

## Evidence standard

Each saved criterion score must include evidence such as:

- the screen or component inspected
- the preference state used during inspection
- the native screen reader or speech mode used, where applicable
- the observed behaviour or failure
- why the chosen anchor or intermediate score fits

Security and transfer criteria must reference the backend-enforced review/confirm flow; speech completion alone is never evidence of confirmation.

## Calculation

The backend remains authoritative. For each dimension:

```text
P = mean(P01–P05), O = mean(O01–O05), C = mean(C01–C05),
S = mean(S01–S05), A = mean(A01–A05)
```

Overall MAS:

```text
MAS = (0.20*P + 0.20*O + 0.20*C + 0.25*S + 0.15*A) / 1.00
```

Initial weights are `P 0.20`, `O 0.20`, `C 0.20`, `S 0.25`, `A 0.15`. Historical assessments preserve immutable criteria, dimension and weight snapshots; later admin edits do not change old results.

## Completion rule

An assessment can be completed only when all 25 criteria in its saved snapshot have:

1. a numeric score within `0–100`, and
2. non-empty evidence text.

If any criterion is missing either field, the API returns `ASSESSMENT_INCOMPLETE` with `details.missingCriteria`, and no overall MAS is produced. The mobile console disables completion and lists the missing codes before submission.

When an assessment is linked to an evaluation session, the backend verifies that the researcher owns the session, the session is completed, the participant is valid/active, the participant code matches and no other MAS is already linked. Stored criteria, dimensions and weights are snapshots and are not rewritten by later edits.

## Workflow

1. Admin signs in and opens **Research Console → MAS**.
2. Create a draft with an assessment name, assessed app version and optional pseudonymous participant code/session.
3. Score each criterion using the anchors above and record evidence.
4. Save repeatedly; drafts are server-backed.
5. Complete only after the console reports all criteria valid.
6. Review the finalized MAS and dimension breakdown in the assessment detail screen or the research dashboard.

Do not enter real participant identifiers. Use a pseudonymous participant code and record consent separately according to the approved study protocol, which is not included in this repository.
