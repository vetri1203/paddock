# Task Template

Copy this file for a task that needs a full working brief. Keep the task ID and status in sync with `AGENT_TASKS.md`.

---

# F1-XXX — <Task title>

- **Status:** NOT STARTED
- **Depends on:** <task IDs or "none">
- **Blocks:** <task IDs or "none">
- **Owner / model:** <agent or person>
- **Approval:** <name / date, or "pending">
- **Phase:** <0–7>

## Objective

One sentence describing a single, independently testable outcome.

## Context

- Relevant specification sections:
- Relevant provider endpoints:
- Current behaviour:
- Why this task exists:
- Explicit non-goals:

## Scope

### In scope
- ...

### Out of scope
- ...

## Files

| File | Action | Reason |
|---|---|---|
| `path` | create / modify / delete | ... |

If this list exceeds ~8 files, split the task.

## Data and API notes

- Provider(s):
- Endpoints:
- Verification status: verified / documented / unverified
- Required fields:
- Null/missing behaviour:
- Units:
- Pagination:
- Rate limits:
- Caching:
- Provenance:
- Error mapping:
- Licence considerations:

## Implementation notes

- Patterns to follow:
- Patterns to avoid:
- New dependencies: none / <justification>
- Feature flags: none / <...>
- Migration required: no / <...>

## Acceptance criteria

- [ ] ...
- [ ] ...
- [ ] ...
- [ ] Loading, empty, partial and error states handled.
- [ ] Keyboard and focus behaviour verified.
- [ ] No fabricated or zero-substituted data.
- [ ] Documentation updated where required.

## Validation

| Check | Command | Expected |
|---|---|---|
| Typecheck | `npm run typecheck` | No errors |
| Lint | `npm run lint` | No errors |
| Unit tests | `npm test` | All pass |
| Build | `npm run build` | Success |
| E2E | `npx playwright test` | Relevant specs pass |

Manual checks:

1. ...
2. ...

## Risks and assumptions

| Risk | Impact | Mitigation |
|---|---|---|
| ... | ... | ... |

Assumptions:

- ...

## Rollback

How to revert this change safely:

- ...

## Definition of done

- [ ] Acceptance criteria met.
- [ ] Validation commands run and actual results recorded.
- [ ] Diff reviewed for scope and data correctness.
- [ ] `AGENT_TASKS.md` status updated.
- [ ] `HANDOFF/AGENT_HANDOFF.md` updated.
- [ ] Decisions and limitations recorded if changed.
- [ ] Next task identified.

## Completion report

Use `AGENT/HANDOFF_TEMPLATE.md`. Do not write "done" until the definition of done is satisfied.
