# PADDOCK — Task Execution Workflow

This is the required lifecycle for every task. It is designed so a small coding agent can work safely without reconstructing the product vision.

---

## 1. Lifecycle

```
Receive task
   │
   ▼
1. Inspect repository + read context
   │
   ▼
2. Write plan (scope, files, risks, validation)
   │
   ▼
3. STOP — wait for explicit approval
   │
   ▼
4. Implement only approved scope
   │
   ▼
5. Validate (typecheck, lint, tests, build)
   │
   ▼
6. Self-review diff
   │
   ▼
7. Update task + handoff + decisions/limitations
   │
   ▼
8. Report and stop
```

No step may be skipped. Approval is per task, not per project.

## 2. Step 1 — Inspect

Required before planning:

- `git status` and recent diff;
- package manager and scripts;
- existing folder structure and conventions;
- the task entry in `TASKS/AGENT_TASKS.md`;
- current state in `HANDOFF/AGENT_HANDOFF.md`;
- relevant specification sections;
- current provider documentation if the task touches data.

Record the repository state in the plan. If there are uncommitted changes, state how you will preserve them.

## 3. Step 2 — Plan

Use this exact structure:

```md
## Task
F1-XXX — title

## Objective
One sentence describing the independently verifiable outcome.

## Current state
What exists, what is missing, relevant repository facts.

## Scope
### In
- ...
### Out
- ...

## Files
- create: ...
- modify: ...
- delete: none

## Data / API assumptions
- verified:
- unverified:
- fallback if unavailable:

## Dependencies
- task IDs, or "none"

## Implementation approach
Short, concrete sequence. No essay.

## Risks
- ...

## Validation
- command → expected result

## Open questions
- ...
```

Rules:

- One task, one outcome.
- If you cannot name the acceptance test, the task is not ready.
- If the plan requires more than ~8 files, propose a split.
- Do not include unrelated cleanup.
- Do not include "while I'm here" changes.

## 4. Step 3 — Approval gate

Stop after posting the plan. Do not begin implementation until the user says approve.

If the user changes scope, update the plan and re-confirm. Do not interpret silence as approval.

## 5. Step 4 — Implementation

- Follow the approved plan.
- Keep commits/changes focused (do not commit unless asked).
- Add tests alongside calculations, not at the end.
- Keep components small and composable.
- Preserve existing patterns.
- If you discover the plan is wrong, stop and explain. Do not improvise a different architecture.

### Implementation checklist

- [ ] Types are strict; no `any`.
- [ ] External input is validated.
- [ ] Missing values remain null.
- [ ] Provenance is preserved where required.
- [ ] No provider calls from UI.
- [ ] Loading, empty, partial and error states exist.
- [ ] Units are shown.
- [ ] Keyboard and focus work.
- [ ] Reduced motion respected.
- [ ] No secrets or environment values printed.
- [ ] No unapproved dependency added.
- [ ] Tests cover the new behaviour.

## 6. Step 5 — Validation

Run the repository's actual scripts. Typical:

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

Plus, where relevant:

```bash
npx playwright test
```

Report:

| Check | Command | Result |
|---|---|---|
| Typecheck | ... | pass/fail + summary |
| Lint | ... | pass/fail + summary |
| Unit tests | ... | X passed, Y failed, Z skipped |
| Build | ... | pass/fail |
| E2E | ... | pass/fail/skipped + reason |

Rules:

- Show actual output, not a claim.
- If a test is flaky, report it. Do not hide it.
- If a check is impossible in the environment, say why.
- Do not mark a task done with failing checks unless the task explicitly documents a known failure and the user accepts it.

## 7. Step 6 — Self-review

Review the diff as if it were someone else's:

1. **Scope** — does every changed line belong to the task?
2. **Data correctness** — null handling, units, provenance, no invention.
3. **Architecture** — boundaries respected, no provider leakage.
4. **Accessibility** — semantics, focus, keyboard, contrast, motion.
5. **Performance** — bundle impact, request count, unnecessary renders.
6. **Security** — input bounds, no secrets, safe errors.
7. **Tests** — do they test behaviour, not implementation trivia?
8. **Docs** — task and handoff updated.

If you find an out-of-scope problem, record it as a follow-up task suggestion. Do not fix it now.

## 8. Step 7 — Handoff update

Update:

1. `TASKS/AGENT_TASKS.md` — status and completion note.
2. `HANDOFF/AGENT_HANDOFF.md` — current state, completed work, validation, next task.
3. `HANDOFF/DECISIONS.md` — only if a decision changed.
4. `HANDOFF/KNOWN_LIMITATIONS.md` — only if a new limitation exists.
5. Relevant specification — only if the contract changed and was approved.

Do not rewrite the whole handoff document. Update the relevant sections.

## 9. Step 8 — Report

Use `HANDOFF_TEMPLATE.md`. Include:

- task ID and final status;
- summary;
- files changed;
- data/API behaviour;
- validation table;
- known limitations;
- manual verification steps;
- next recommended task.

Then stop. Do not continue into the next task.

## 10. Status definitions

| Status | Meaning |
|---|---|
| `NOT STARTED` | No work begun |
| `PLANNED` | Plan written, awaiting approval |
| `APPROVED` | Plan approved, implementation may begin |
| `IN PROGRESS` | Implementation underway |
| `BLOCKED` | Cannot proceed; blocker documented |
| `REVIEW` | Implementation complete, validation or review pending |
| `DONE` | Acceptance criteria met and validation reported |

`REVIEW` is not `DONE`. Do not use `DONE` for partially working code.

## 11. Handling blocked work

If blocked:

1. Stop implementation.
2. Document the exact blocker.
3. State what remains unchanged.
4. Propose the smallest unblocking decision.
5. Do not mark the task done.

## 12. Handling discovered provider changes

If a provider no longer matches the research document:

1. Do not guess a new shape.
2. Record the observed response (sanitised).
3. Update `ARCHITECTURE/DATA_PROVIDER_RESEARCH.md` only within the approved task, or raise a discovery task.
4. Treat it as a decision point if it changes product scope.

## 13. Example of a good task boundary

**Good:** "Implement the Jolpica races adapter plus Zod schema for the calendar endpoint, with tests for pagination and malformed payloads."

**Bad:** "Build the data layer and the overview page."

The second cannot be reviewed, tested or reverted safely as one unit.

## 14. Handoff quality bar

A new agent should be able to:

- understand what was built and what was not;
- reproduce the validation;
- find the next task;
- avoid redoing completed work;
- see every known limitation without reading the whole codebase.

If the handoff cannot achieve that, it is incomplete.
