# PADDOCK — Agent Handoff Template

Copy this into the completion report after an approved task. Replace every placeholder. Do not leave sections blank — write "none" when there is nothing to report.

---

```md
# Task Completion Report

## Task
F1-XXX — <title>

## Status
DONE | REVIEW | BLOCKED

## Summary
<2–4 sentences: what was built, and what was deliberately not built.>

## Files changed
| File | Change |
|---|---|
| `path/to/file` | created / modified / deleted — one-line reason |

## Data / API behaviour
- Provider(s) touched:
- Endpoints used:
- Verification status: verified / documented / unverified
- Cache behaviour:
- Error handling:
- Provenance added:
- Known field limitations:

## Validation
| Check | Command | Result |
|---|---|---|
| Typecheck | `npm run typecheck` | pass/fail — summary |
| Lint | `npm run lint` | pass/fail — summary |
| Unit tests | `npm test` | X passed / Y failed / Z skipped |
| Build | `npm run build` | pass/fail |
| E2E | `npx playwright test` | pass/fail/skipped — reason |

Commands that could not be run and why:
<...>

## Accessibility check
- Keyboard:
- Focus:
- Semantics / landmarks:
- Contrast:
- Reduced motion:
- Chart alternative:
- Known gaps:

## Decisions made
<Only decisions that affect future work. Link to DECISIONS.md if recorded.>

## Known limitations
<New limitations introduced or discovered. Link to KNOWN_LIMITATIONS.md where relevant.>

## Manual verification steps
1. <exact step>
2. <exact step>
Expected: <observable result>

## Out-of-scope findings
<Problems found but not fixed, with a suggested task ID or "new task needed".>

## Next recommended task
F1-XXX — <title> — <one sentence why it is next>

## Handoff documents updated
- [ ] `TASKS/AGENT_TASKS.md`
- [ ] `HANDOFF/AGENT_HANDOFF.md`
- [ ] `HANDOFF/DECISIONS.md` (if needed)
- [ ] `HANDOFF/KNOWN_LIMITATIONS.md` (if needed)
```

---

## Rules

- "Done" means acceptance criteria are met and validation was run.
- Never write "tests pass" without the command output.
- Never hide a skipped test.
- Never describe a simulation as a prediction.
- Never describe the design prototype as production software.
- If the task changed a contract, the specification must be updated in the same approved task.
