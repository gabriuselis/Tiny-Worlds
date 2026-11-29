# Feature planning and direct shipping

`GAME_PLAN.md` defines the agreed game direction. `docs/features/<id>.md` is the durable business specification for a feature. `docs/changes/<id>.md` describes one proposed change to an existing feature. Agent entry files point here instead of duplicating business rules. Use lowercase IDs separated by hyphens.

## New feature

1. Check `GAME_PLAN.md`. Run `npm run feature:new -- <feature-id>` to create and activate a draft feature plan.
2. Inspect relevant code and fill in the outcome, business rules, explicit exclusions, implementation slices, affected paths, risks, acceptance criteria, documentation, and evidence. For a large feature, slices must be independently reviewable; do not bury an entire system in one step.
3. Show this concrete plan to the developer. Set `Status: Agreed` only after the developer agrees to the behavior and acceptance criteria. Run `npm run feature:check` before code work.
4. Implement one slice at a time, keep the feature file current, and verify the specified acceptance criteria.

## Change to an existing feature

1. Read its `docs/features/<feature-id>.md` and inspect the current code and player behavior. If no durable feature file exists, run `npm run feature:baseline -- <feature-id>` to document the current behavior. Have the developer agree to that baseline first. A baseline file cannot authorize code work by itself.
2. Run `npm run feature:change -- <feature-id> <change-id>` to create a draft change plan. Record the current behavior, intended change, affected flows and invariants, implementation slices, affected paths, new acceptance criteria, regression checks, and documentation impact.
3. Show the change plan to the developer and set `Status: Agreed` only after agreement. Run `npm run feature:check`, then implement and verify the change. Update the durable feature file if its business rules changed.

Use `npm run feature:activate -- <feature-id>`, `npm run feature:resume-baseline -- <feature-id>`, or `npm run feature:resume-change -- <feature-id> <change-id>` when resuming the matching work. The ignored `.tiny-worlds-feature` file identifies the active plan while working directly on `main`.

If implementation reveals a new business rule, changed acceptance criterion, or path outside the agreed scope, return the active plan to `Draft`, revise it, and get the developer's agreement again before continuing.

## Acceptance and shipping

Show the working behavior, checks, and accurate documentation to the developer. Only after explicit acceptance, mark the active feature or change file `Developer acceptance: Accepted` and check its acceptance criteria. The agent then stages, commits and ships the final files itself with `git add`, `git commit` and `npm run feature:ship`. Once work is accepted, the gate refuses every other changing command and any file edit, so finish the files first. Each of the three commands must run on its own, without chaining, pipes, redirects or options that skip Git hooks; use repeated `-m` options for a longer commit message. The agent pushes only through `npm run feature:ship`. The checked-in Git pre-push hook runs type checking, tests, gate tests, and a build before pushing `main` to `origin/main`.

Run `npm run hooks:install` once per clone. Claude, Codex, and Kilo adapters call the same validator before mutating tools; Git hooks check staged and committed plans. Restart an agent session if it does not load a newly added hook file.

These are local guardrails. An agent can still disable hooks or use another clone, and no local file can prove that the developer truly approved a plan. GitHub-enforced protection would require a remote policy, which is outside the current prelaunch workflow. The existing GitHub Pages workflow runs on pushes to `main`.
