# Feature: Local feature shipping workflow

Feature ID: shipping-tooling
Origin: New
Status: Agreed
Developer acceptance: Accepted

## Player or developer outcome

Agents work from an agreed feature file, and a feature reaches `main` only after the developer accepts its behavior and documentation. This implements the shipping workflow requested alongside the agreed Verdant plan.

## Business rules and scope

- Keep game direction in `GAME_PLAN.md` and feature behavior in `docs/features/<id>.md`.
- A feature starts as `Draft`; the developer reviews its contents before it becomes `Agreed` and code work begins.
- Claude, Codex, and Kilo check the active feature before mutating tools run. A shared validator implements the policy.
- Git commit and push hooks check the same files. A push requires `Developer acceptance: Accepted` in the committed feature file.
- The developer explicitly accepts the implemented result and accurate documentation before the acceptance field is updated.
- After acceptance, the agent stages, commits and ships the work itself with `git add`, `git commit` and `npm run feature:ship`, each as a single command. Chaining, pipes, redirects and options that skip Git hooks are refused, as are direct `git push`, file edits and all other changing commands. Pushing stays blocked before acceptance.
- New features require concrete implementation slices, affected paths, and acceptance criteria in the durable feature file before code work.
- Existing features require an agreed change file with current behavior, intended change, invariants, affected paths, regression checks, and acceptance criteria. An accepted feature cannot be resumed as new work.
- An existing feature with no durable spec first gets an `Existing baseline` file; that file may describe current behavior but cannot authorize implementation.
- Edits, commits, and pushes outside the agreed paths are rejected by the local gate where the path is observable.
- Work continues directly on `main`. No new CI, deployment, analytics provider, or third-party library is added by this feature.

## Implementation plan

1. Record the agreed Verdant direction and define a feature plan template with business rules, implementation slices, risks, and acceptance criteria.
2. Add a change-plan template for existing features that captures current behavior, intended change, invariants, regression checks, and acceptance criteria.
3. Make the shared validator require the appropriate agreed plan before code edits, require its staged form before commit, and require developer acceptance before push.
4. Connect Claude, Codex, Kilo, and Git to the shared validator; document the start, review, and shipping commands.

## Risks and dependencies

Local agent and Git hooks can be disabled or bypassed. They provide a strong local workflow, while remote enforcement would require a GitHub policy. Kilo is not installed in this environment, so its adapter can be checked against its documented plugin API but not exercised in the client.

## Affected paths

- GAME_PLAN.md
- AGENTS.md
- CLAUDE.md
- .gitignore
- package.json
- .claude/settings.json
- .codex/hooks.json
- .kilo/plugin/feature-gate.ts
- .githooks/pre-commit
- .githooks/pre-push
- docs/features/README.md
- docs/features/BASELINE_TEMPLATE.md
- docs/features/TEMPLATE.md
- docs/features/shipping-tooling.md
- docs/changes/TEMPLATE.md
- scripts/feature-policy.mjs
- scripts/feature-workflow.mjs
- scripts/gate-checks.mjs

## Acceptance criteria

- [x] A missing or unagreed game plan blocks feature work.
- [x] Missing, draft, or malformed feature files block feature code changes.
- [x] A new feature file can be drafted and activated without disabling the gate.
- [x] Commit and push checks reject an unapproved or unaccepted feature, respectively.
- [x] The shipping command targets `main` and runs existing local quality checks before a push.
- [x] The workflow is documented for all three agents and the developer.
- [x] New features require a concrete feature plan and acceptance criteria before implementation.
- [x] Changes to existing features require an agreed change plan with current behavior and regression criteria.
- [x] An accepted feature cannot be reopened as new work, and unplanned paths are rejected.
- [x] An existing-feature baseline cannot be used to bypass the change plan.

## Documentation and evidence

Verified locally on 2026-11-29: seven validator tests, 111 Vitest tests, type checking, production build, and an HTTP 200 response from the Vite dev server. A temporary Git repository passed the commit check, denied an unplanned path and a push with pending acceptance, then shipped an accepted change to a temporary local bare remote after the quality checks. New-feature creation, draft reactivation, and existing-baseline creation passed in temporary fixtures. Claude and Codex hook files are valid JSON. The Kilo plugin is present but could not be exercised in Kilo because its CLI is not installed here.

## Open questions

None for the local workflow. Server-side enforcement may be revisited if the project adopts protected branches or CI.
