# Tiny Worlds Game Plan

Status: Agreed

## Core idea and player fantasy

Tiny Worlds is an idle game about growing a visibly living miniature planet. On Verdant, the player builds a forestry operation by choosing workers and upgrades while watching trees grow, wood move to the trade post, and credits arrive. The 3D world should visibly reflect the player's progress. Whether the tiny scale becomes a gameplay mechanic remains open.

## Player loops

- **Short session:** Watch production, identify whether planting, chopping, or carrying limits output, then spend credits on a worker or upgrade and see the result on the planet.
- **Returning session:** Resume the locally saved world, inspect its current state, and make the next worker or upgrade decision. Offline rewards are outside this MVP.

## MVP progression and major unlocks

Start with the current setup and timings. Hire Planters and Lumberjacks to establish the first sale. Add Carriers and buy the available speed and wood-value upgrades to improve throughput. Merge 15 level 1 workers of a role into one level 2 worker. Level 2 workers plant, harvest and carry level 2 trees, which yield more wood and credits. Workers and upgrades become available when affordable; this MVP does not require a new milestone gate, an in-game ending, or a second-planet unlock. Do not change pacing merely to match the older master plan; use playtest analytics before tuning it.

## Role of each MVP system

- **Core simulation:** Run tree growth, worker behavior, wood delivery, and credit generation.
- **3D planet:** Show production changes through trees and workers, with the existing rotate and zoom controls.
- **Economy and upgrades:** Give the player meaningful choices about production bottlenecks.
- **Local persistence:** Preserve the world and progression between sessions.
- **Playtest analytics:** Record inspectable events for first hires, planting, chopping, sales, purchases, session starts, and returns so actual pacing can be evaluated. The destination and implementation are feature-level decisions; adding a library requires developer approval.

## MVP boundary

**Included:** A reliable Verdant forestry loop, its existing worker roles and available upgrades, clear feedback for purchases and production, local save and reload, inspectable playtest analytics, and working core controls on phone and desktop. Level 1 balance and timing remain unchanged until measured; level 2 values are first estimates to be playtested.

**Excluded until after the MVP:** Tutorial prompts, quests, rotating alien demand, offline rewards, random events, daily rewards, boosts, cosmetics, sound, playable later planets, prestige, cloud saves, ads, purchases, and mobile packaging. These are candidates for later Verdant work or subsequent phases, not promises for this MVP.

## Roadmap

1. Complete and validate the Verdant MVP loop, persistence, feedback, and playtest analytics.
2. Use playtest evidence to decide whether to adjust timing and which optional Verdant systems to add.
3. Define Verdant's eventual end goal and the criteria for unlocking another planet before building Rocky.
4. Consider later planets, prestige, and other systems only after their progression roles and acceptance criteria are agreed.

## Observable MVP completion criteria

- From a fresh save, a player can hire workers, grow and harvest trees, deliver wood, earn and spend credits, and sustain the production loop.
- Reloading preserves the player's world and progression.
- The core controls work on phone and desktop; visible controls do not promise unavailable features.
- Playtest events can be inspected to evaluate how long key steps take and where players stop.
- Relevant tests, type checking, and a production build pass.

## Open questions that do not block the MVP

- What eventual goal completes Verdant for the player?
- When and how should Rocky unlock?
- Should the tiny scale affect gameplay or remain primarily visual?
- Which optional Verdant systems should follow the MVP, and in what order?
- Where should playtest analytics be stored or aggregated?
- What balance changes, if any, do playtest results support?
