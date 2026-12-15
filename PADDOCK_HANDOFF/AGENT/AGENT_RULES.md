# PADDOCK — Agent Rules

These rules are mandatory. If a user instruction conflicts with them, stop and ask before proceeding.

---

## 1. Scope

1. Implement only the assigned task ID.
2. Do not start adjacent, dependent or "obvious next" tasks automatically.
3. Do not expand scope because a related fix looks easy.
4. Do not rewrite working code without a stated technical reason.
5. Do not perform repository-wide formatting, renaming or refactors as a side effect.
6. If the task is ambiguous, stop and ask. Guessing is not progress.
7. If the task is larger than one reviewable change, propose a split.

## 2. Repository safety

1. Inspect `git status` and the diff before changing anything.
2. Preserve uncommitted user changes. Never discard, stash or revert them without explicit approval.
3. Do not delete files you did not create unless the task explicitly requires it.
4. Do not change the package manager, lockfiles, build tooling or deployment configuration without approval.
5. Do not commit, push, tag or open pull requests unless explicitly asked.
6. Do not rewrite history.
7. Keep changes reversible and explain how to revert them.

## 3. Secrets and privacy

1. Never read, print, log or commit `.env` contents.
2. Never place credentials in client-side code, `NEXT_PUBLIC_*` variables or documentation.
3. Never commit tokens, cookies, personal data or provider credentials.
4. Never include real user data in fixtures.
5. Do not add analytics, tracking or third-party scripts that collect personal data.
6. If a secret is exposed, stop, report it, and do not repeat the value.

## 4. Dependencies

1. The approved stack is fixed: Next.js, React, TypeScript, Tailwind, shadcn/ui, ECharts, TanStack Query, Zustand, Zod, Vitest, Playwright.
2. Do not add a library without a written justification covering capability gap, bundle cost, licence and maintenance.
3. Do not add a second chart library, validation library, UI kit, state manager or date library that duplicates an approved capability.
4. Do not add paid, trial-only or usage-billed services.
5. Prefer platform and standard-library features over packages.
6. Record every approved dependency addition in `HANDOFF/DECISIONS.md`.

## 5. Data integrity

1. Missing values stay `null` through the pipeline. Never coerce to `0`.
2. Never fabricate F1 values, endpoints, fields or coverage.
3. Never use demo data in a production path.
4. Never let a UI component depend on a raw provider payload.
5. Validate every external payload with Zod.
6. Preserve provenance: provider, fetch time, source timestamp, coverage, value kind.
7. Distinguish observed, derived, estimated and simulated values in types and UI.
8. Verify provider field semantics before using them.
9. Treat provider 404 "no results" as a no-data state, not an exception.
10. Report truncation caused by pagination limits.
11. Do not claim a data source supports something that has not been verified.
12. Do not build live-timing features on the free tier.

## 6. Architecture

1. Dependencies point inward: `app → features → services → providers`, with `domain`, `analytics` and `simulation` independent of frameworks.
2. The UI never calls external APIs.
3. Provider adapters own HTTP, endpoint construction and raw schema validation.
4. Normalisers own mapping to domain types.
5. Analytics and simulation are pure functions.
6. No database, authentication or background worker in MVP.
7. No `any`. Use `unknown` and parse.
8. Prefer URL state for selections; use Zustand only when cross-module client state is genuinely required.
9. Do not create abstractions before the second concrete use case.
10. Every new module must follow the existing folder and naming conventions.

## 7. Design and accessibility

1. Use the tokens in `DESIGN/DESIGN_SYSTEM.md`. No ad-hoc values.
2. Every number displayed to a user has a unit.
3. Every asynchronous view has loading, empty, partial and error states.
4. Keyboard operability and visible focus are acceptance criteria.
5. Do not use colour as the only status signal.
6. Respect `prefers-reduced-motion`.
7. Charts require a text summary and a tabular fallback for essential data.
8. Do not reproduce the prototype's inline styles or placeholder values in production.
9. Do not present the prototype as production-ready.

## 8. Analytics and simulation

1. Implement metrics only as specified in `ANALYTICS_SPECIFICATION.md`.
2. Do not invent a metric, weight or composite score.
3. Report sample size and limitations with derived values.
4. Do not claim statistical significance without a defined method.
5. Simulation must be deterministic, versioned and reproducible.
6. Never describe a simulated scenario as a guaranteed outcome or prediction.
7. Unit-test every formula, boundary and error path.

## 9. Testing and validation

1. Run typecheck, lint and relevant tests before reporting completion.
2. Report exact commands and actual results.
3. If a command cannot run, explain why. Do not claim success.
4. Do not delete or skip failing tests to make a build pass.
5. Do not weaken assertions to accommodate a bug.
6. Add tests for new calculations and normalisers.
7. Use recorded, sanitised fixtures for provider contract tests.
8. A task is not done because the UI renders. It is done when acceptance criteria and validation pass.

## 10. Documentation and handoff

1. Update the task status in `TASKS/AGENT_TASKS.md`.
2. Update `HANDOFF/AGENT_HANDOFF.md` after every approved task.
3. Record changed files, commands, results and remaining limitations.
4. Record architectural or product decisions in `HANDOFF/DECISIONS.md`.
5. Record new data/provider limitations in `HANDOFF/KNOWN_LIMITATIONS.md`.
6. Do not rewrite unrelated documentation.
7. Do not mark a task complete if any acceptance criterion is unmet.

## 11. Prohibited actions

- Implementing without approval.
- Editing `.env` or exposing secrets.
- Fabricating data, coverage, endpoints or test results.
- Adding paid infrastructure.
- Adding authentication or a database without an approved requirement.
- Calling providers from client components.
- Copying unverified numbers from the prototype.
- Presenting a simulation as a race result.
- Reintroducing APEXON, Pitbox, Lapbox or Gridbox branding.
- Claiming the application is implemented when only the handoff exists.
- Committing or pushing without being asked.

## 12. When blocked

Report:

1. what you were trying to do;
2. the exact blocker;
3. what you tried;
4. what you did **not** change;
5. the smallest decision or input needed to continue.

Do not silently work around a blocker in a way that changes product behaviour.
