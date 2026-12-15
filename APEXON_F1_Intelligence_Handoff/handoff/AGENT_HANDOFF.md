# APEXON | Agent Handoff

## Project status
- Product: APEXON Motorsport Intelligence
- Current phase: Planning / repository discovery
- Current task: F1-000 (provider and repository discovery)
- Status: NOT STARTED
- Last updated: 2026-12-11
- Approved implementation tasks: None

## Product decisions
- Build historical analytics first; telemetry only where provider coverage exists.
- Primary sources: Jolpica for historical championship/results; OpenF1 for detailed session/telemetry data.
- FastF1 is optional offline analysis, not a required first-deployment service.
- Recommended stack: Next.js, TypeScript, Tailwind, shadcn/ui, ECharts, TanStack Query, Zustand, Zod, Vitest, Playwright.
- Deploy first to Vercel, after checking current free-plan constraints.
- No database/auth in MVP.
- Brand: APEXON. Descriptor: Motorsport Intelligence. Tagline: Beyond the limit.

## Current repository facts
Not yet inspected. Agent must inspect Git status and repository structure before proposing edits.

## Completed work
- Product concept and module map drafted.
- Architecture and data dictionary drafted.
- Design system drafted.
- OpenCode master prompt and task backlog drafted.
- Static interactive design prototype included as design.html.

## Open decisions
- Confirm exact provider endpoint coverage during F1-000.
- Decide which analytics modules fit MVP after provider audit.
- Confirm whether a database is needed after user workflow is defined.
- Verify domain/trademark availability before public branding.

## Next exact action
Run F1-000 in PLAN ONLY mode. Return:
1. Repository state and framework findings.
2. OpenF1/Jolpica endpoint and coverage matrix with links.
3. Rate-limit/cache plan based on current documentation.
4. Proposed MVP data contract.
5. Risks and unresolved questions.
Do not edit files until the user approves a task-specific implementation plan.

## Handoff rules
Update this file after every approved task. Include exact changed files, test commands/results, known limitations, and next task. Do not claim completion without validation.
