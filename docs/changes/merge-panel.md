# Change: merge panel

Change ID: merge-panel
Feature ID: worker-hiring
Status: Agreed
Developer acceptance: Pending

## Current behavior

Commit `5cf80e1` moved merging to 5 worker levels (3 into 1, unlock at 45 owned). The card merge button picked its level with `lowestLevel()` in `src/ui/mergeButton.ts`, which skipped any level that already had 3 or more workers. With 47 Planters and 58 Lumberjacks the button reported the empty level 2 (`Need 45 to unlock 0/45`) and was disabled, so merging was impossible from the card. `openMergePanel` existed but nothing called it, and its rows used inline styles with no column alignment.

## Intended change

- The card merge button reports the lowest mergeable level, or the first locked level when nothing is mergeable. It stays clickable and opens the merge panel.
- The merge panel is reachable from each card, shows one aligned row per level (round level badge, owned count, multiplier, action), and merges through `Progression` so saves and the sync queue are updated.
- Panel numbers come from `src/core/config/levels.ts` (`MERGE_COUNT`, `UNLOCK_COUNT`, `levelMultiplier`) instead of being hardcoded.
- Non-goals: balance changes, new levels, merge animations, enforcing a level 2 Planter before Lumberjack or Carrier merges.

## Impact and invariants

- Merge rules in core are unchanged: 3 into 1, unlock at 45 owned, free, idle and waiting workers consumed first, carried logs sold.
- Saves are unchanged.
- `Progression.merge` gains an optional level argument. Without it, it merges the lowest mergeable level, as before.
- Core stays free of DOM and Three.js APIs.

## Implementation plan

1. Add `mergeTargetLevel` and `levelMultiplier` to core and use them in the card button and `Progression.merge`, with tests.
2. Rebuild the merge panel with CSS classes, connect it to the card button through `uiSetup`, and update the feature file's merge rules.

## Affected paths

- src/core/merge.ts
- src/core/config/levels.ts
- src/app/progression.ts
- src/app/uiSetup.ts
- src/app/workerVisuals.ts
- src/ui/mergeButton.ts
- src/ui/mergePanel.ts
- src/ui/style.css
- tests/mergeUnlock.test.ts
- docs/features/worker-hiring.md
- docs/changes/merge-panel.md

## Acceptance criteria

- [x] With 47 Planters and 58 Lumberjacks the card buttons read `MERGE 3 → 1` and are not locked.
- [x] Clicking a card merge button opens the panel with five aligned level rows.
- [x] Merging from the panel takes 3 workers of that level and adds one of the next level, and the card counts update.
- [ ] Developer checks the panel layout on a phone and confirms it.

## Regression checks

- Type check, 182 Vitest tests and the production build.
- Browser check at 390×844: panel with no workers, then with 47 planters and 58 lumberjacks, then two merges from the panel (47 → 41 level 1, 2 at level 2).

## Documentation and evidence

Verified on 2026-12-06: type check and 182 Vitest tests (3 new for `mergeTargetLevel`). Browser check on a local dev server at 390×844 as described above. Production build and a real-phone check are still to do. `docs/features/worker-hiring.md` merge rules updated to 5 levels, 3 into 1 and unlock at 45. Its Levels section still describes only levels 1 and 2 and is not yet updated.

## Open questions

The Levels section of `docs/features/worker-hiring.md` (tree yields, carry capacity, income weight, visuals for levels 3 to 5) needs a pass to match the code. This does not block this change.
