# Change: worker merge

Change ID: worker-merge
Feature ID: worker-hiring
Status: Agreed
Developer acceptance: Accepted

## Current behavior

As recorded in `docs/features/worker-hiring.md`: each hire card has an `UPGRADE` button that hires one worker, every worker has saved `level` 0, and all trees give 3 logs sold at 2 credits each before multipliers.

## Intended change

- The hire button is labelled `BUY`. Speed and Wood Value cards keep `UPGRADE`.
- 15 level 1 workers of one role merge into one level 2 worker through a manual `MERGE n/15` button on that role's hire card. Merging is free, removes exactly 15 and does not change the hire counter, so the price keeps rising. Level 1 workers can still be bought afterwards.
- Merging Lumberjacks or Carriers is locked until the player has a level 2 Planter. A locked button says it needs a level 2 Planter.
- A merge takes idle and waiting workers first. Logs carried by a merged worker are sold.
- Each hire card shows the worker count at each level.
- A level 2 Planter plants level 2 trees at normal speed. A level 2 tree leaves 9 logs worth 6 credits each before Wood Value and blessing multipliers.
- Level 1 Lumberjacks and Carriers handle only level 1 trees and logs. Level 2 Lumberjacks and Carriers handle only level 2 trees and logs. Player taps collect either, at that tree level's price.
- A level 2 Carrier takes 9 logs in one trip, at the same loading time per log (4.5 seconds for 9 logs before blessings).
- A Lumberjack hauls a single log at a time only when there is no Carrier of the same level.
- Level 2 workers have a red hat and are drawn at scale 1.17 instead of 1.12.
- Level 2 trees have a red-tinted crown. Log piles look the same and show at most 3 logs.
- In the Income figure a level 2 worker counts as 9 level 1 workers.

Shipping workflow (added at developer request, shipped in the same push as a separate commit):

- After developer acceptance, the agent stages, commits and ships the accepted work itself, using `git add`, `git commit` and `npm run feature:ship`.
- Each of these must run as a single command. Chaining, pipes, redirects and options that skip Git hooks are refused.
- Pushing is allowed only through `npm run feature:ship`. A direct `git push` by the agent is refused, as is any other command that merely mentions shipping.
- File edits and all other changing commands stay blocked after acceptance. Pushing stays blocked before acceptance.

Non-goals: level 3, buying level 2 workers, changing level 1 balance, fixing Chop Speed, and making the `2X SPEED` or `AUTO BUY` buttons work.

## Impact and invariants

- Economy: merging lowers output at first. Level 2 values are first estimates.
- Saves: `Worker.level` 0 and 1 are shown as levels 1 and 2. Plots gain a tree level. Old saves load with everything at level 1.
- Level 1 timings, prices and yields stay the same. Blessings still add level 1 workers.
- Progression changes go through `Progression` so the local cache and remote sync queue are updated.
- Core logic stays free of Three.js and DOM APIs, and trees and workers stay instanced.

## Implementation plan

1. Level 2 trees: tree level on plots, planting, yield, sale price, income weight and save handling, with tests.
2. Merge command in core and `Progression.merge`, releasing reservations and saving the result, with tests.
3. Lumberjack and Carrier targeting, carrying capacity and self-haul by level, with tests.
4. `BUY` label, per-level counts and `MERGE` button on hire cards.
5. Red hat, larger scale and red-tinted crowns, then update the feature file.
6. Change the agent gate for accepted work, add gate tests, and update the workflow documents.

## Affected paths

- GAME_PLAN.md
- docs/features/worker-hiring.md
- src/core/state.ts
- src/core/config/**
- src/core/ai/**
- src/core/merge.ts
- src/core/workers.ts
- src/core/sim.ts
- src/core/wood.ts
- src/core/progressionCommands.ts
- src/core/game.ts
- src/core/save.ts
- src/core/economy.ts
- src/app/progression.ts
- src/app/uiSetup.ts
- src/app/workerVisuals.ts
- src/app/trees.ts
- src/app/treeUpdates.ts
- src/render/planet.ts
- src/render/workerModel.ts
- src/render/workerRenderer.ts
- src/render/workerResources.ts
- src/ui/ui.ts
- src/ui/mergeButton.ts
- src/ui/style.css
- tests/**
- scripts/feature-policy.mjs
- scripts/gate-checks.mjs
- docs/features/README.md
- docs/features/shipping-tooling.md
- AGENTS.md

## Acceptance criteria

- [x] Merge is available only with at least 15 level 1 workers of that role, and for Lumberjacks and Carriers only once a level 2 Planter exists.
- [x] A merge removes exactly 15 level 1 workers, adds one level 2 worker, charges nothing and leaves no plot reserved by a removed worker.
- [x] Level 2 trees give 9 logs at the level 2 price, and no worker handles the other level's trees.
- [x] Hire cards show `BUY`, the count at each level and the merge progress.
- [x] Level 2 workers have a red hat and larger size, and level 2 trees have a red-tinted crown.
- [x] Level 2 workers, trees and partly collected piles survive a reload, and old saves load as all level 1.
- [x] Level 1 behaviour is unchanged and blessings still add level 1 workers.
- [x] After acceptance the agent can stage, commit and run `npm run feature:ship`.
- [x] After acceptance the agent cannot edit files, push directly, skip Git hooks or chain other commands onto the allowed ones, and it cannot push before acceptance.

## Regression checks

- Vitest suite, type check, gate tests and production build.
- New Vitest coverage for merge rules, level 2 yield and price, AI level separation, self-haul, save round trip and the `Progression.merge` cache path.
- Manual browser check: buy, merge, watch a level 2 chain deliver, reload, and view the cards at phone width.
- Gate tests for the allowed and refused commands before and after acceptance. The existing commit and push hooks are unchanged.

## Documentation and evidence

Update `docs/features/worker-hiring.md` with the shipped rules. Show test output and browser screenshots before developer acceptance.

Verified on 2026-11-29: type check, 175 Vitest tests, 7 gate tests and the production build. In a browser on a separate local dev server: buying, the merge lock, merging all three roles with no charge, state kept after reload, a level 2 chain delivering at 6 credits a log while a level 1 Lumberjack ignored level 2 trees, and red hats and crowns. The card panel is capped at 39% of the screen height so the bottom navigation stays visible at 390×844; the last row of cards needs a scroll. Touch scrolling of the panel did not work (a rule on `#ui-overlay` overrode it) and was fixed; an emulated touch swipe at 390×844 and 375×667 reaches the last row, and a touch tap still buys a worker. Not tested on a physical phone. At 375×667 the bottom navigation is off screen, as it also is with the merge buttons and height cap removed.

Workflow change verified on 2026-11-29: 10 gate tests (3 new) cover the allowed and refused commands before and after acceptance. Type check, 175 Vitest tests and the production build pass. The post-acceptance commit and ship run for the first time when this change is shipped.

## Open questions

Level 2 values need playtesting. This does not block implementation.
