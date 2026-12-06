# Feature: worker hiring

Feature ID: worker-hiring
Origin: Existing baseline
Status: Agreed
Developer acceptance: Pending

## Player or developer outcome

The player spends credits to add Planters, Lumberjacks and Carriers to Verdant, merges them into stronger level 2 workers, and sees each new worker appear on the planet and join the forestry loop.

## Business rules and scope

Buying:

- Each role has a hire card showing the worker count at each level, the next price, and a `BUY` button that hires one level 1 worker. The button is disabled when the player cannot afford it.
- The price is `base × 1.15^purchased`. Base prices are 10 (Planter), 12 (Lumberjack) and 30 (Carrier). `purchased` is the per-role counter in `state.upgrades` and counts paid hires only.
- Blessings add 25 free level 1 workers of one role. Dev spawns are also free. Free workers do not raise the price.

Merging:

- Workers have 5 levels. Merging replaces 3 workers of one level with 1 worker of the next level. It is free and does not change the price counter. Level 5 cannot be merged.
- Merging a level is locked until the player owns 45 workers of that role at that level. Once reached, the unlock is kept even if the count later drops.
- Each hire card has a merge button that opens a panel with one row per level: owned count, value multiplier (x1, x3.2, x10.2, x32.8, x104.9) and a `MERGE 3` button. A locked row shows its progress toward 45. The card button shows the lowest mergeable level, or the first locked level's progress when nothing is mergeable. It is always clickable, so the panel can be opened to see progress.
- A merge takes idle and waiting workers first. Logs carried by a merged worker are sold.

Levels:

- `Worker.level` and `Plot.level` store 0 for level 1 and 1 for level 2. A save without them loads as level 1.
- A level 2 Planter plants level 2 trees at normal speed. A level 2 tree leaves 9 logs worth 6 credits each before Wood Value and blessing multipliers; a level 1 tree leaves 3 logs worth 2 credits each.
- Lumberjacks and Carriers handle only trees and logs of their own level. Player taps collect either, at that tree level's price.
- A level 1 Carrier takes up to 3 logs per trip and a level 2 Carrier up to 9, at the same loading time per log.
- A Lumberjack hauls a single log at a time only when there is no Carrier of the same level.
- In the Income figure a level 2 worker counts as 9 level 1 workers.
- Level 2 workers have a red hat and are drawn at scale 1.17 instead of 1.12. Level 2 trees have a red-tinted crown. Log piles look the same and show at most 3 logs.
- Level values are first estimates to be playtested. They live in `src/core/config/levels.ts`.

Saving:

- The worker roster is saved with progression. Positions and plots are saved in the local world snapshot. Workers restart idle after a reload.

Partial or failing behaviour found during inspection:

- Chop Speed has no effect on chop duration: the chop timer is set to the unmodified 4 seconds when the Lumberjack arrives.
- The Income value is a formula based on worker count and does not measure actual sales.
- The `2X SPEED` and `AUTO BUY` buttons only change their own appearance.
- The hire cost fields in `src/core/config/upgrades.ts` are unused; hiring uses `src/core/config/workers.ts`.

## Implementation plan

1. Inspect the existing code, data, UI, and save behavior relevant to this feature.
2. Reproduce the current player flow and verify the baseline with meaningful checks.

## Risks and dependencies

Merging lowers output until the player has bought level 1 workers again. The partial behaviour listed above comes from code reading and has not been reproduced in the running game.

## Affected paths

- docs/features/worker-hiring.md

This baseline permits documentation only. A change plan must list implementation paths.

## Acceptance criteria

- [ ] The documented behavior matches the current code and a manual check.
- [ ] Existing failures or partial behavior are recorded accurately.

## Documentation and evidence

Inspected on 2026-11-29: `src/core/workers.ts`, `src/core/config/workers.ts`, `src/core/config/worker.ts`, `src/core/config/upgrades.ts`, `src/core/config/world.ts`, `src/core/economy.ts`, `src/core/ai/planter.ts`, `src/core/ai/lumberjack.ts`, `src/core/ai/carrier.ts`, `src/core/blessings.ts`, `src/core/progression.ts`, `src/core/save.ts`, `src/app/progression.ts`, `src/app/workerVisuals.ts`, `src/app/uiSetup.ts` and `src/ui/ui.ts`. No manual run or tests were performed for the baseline. Merging and levels are covered by `tests/merge.test.ts` and `tests/treePools.test.ts`; see `docs/changes/worker-merge.md`.

## Open questions

None.
