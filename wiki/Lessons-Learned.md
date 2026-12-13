---
title: "Lessons Learned — Ethyca TypeScript Take-Home (Interactive Data Map)"
company: ethyca
repo: sumoward/typescript-takehome
upstream: ethyca/typescript-takehome
role: "Open Source Engineer (TypeScript)"
languages:
  - TypeScript
  - CSS
stack:
  - React 19
  - Vite 6
  - Vitest 3
challenge_type: frontend-visualization
updated: 2026-12-13
tags:
  - coding-test
  - lessons-learned
  - ai
  - ethyca
---

# Lessons Learned — Interactive Data Map (`typescript-takehome`)

## What We Learned About AI

- **AI shines when data transformations are separated from rendering.** Designing `src/utils/dataMap.ts` as pure, side-effect-free functions (normalization, leaf category extraction, filtering, grouping, edge extraction) let AI generate both the implementation and 11 focused Vitest unit tests cleanly on the first pass.
- **Always read the raw fixture data before letting AI code.** Reading `sample_data.json` line by line caught two real quirks that an AI skimming only the README would miss: `orders_service` is duplicated verbatim in the JSON array, and `search_database` has `privacy_declarations: []`. Handling both explicitly turned potential UI bugs (duplicate React keys, broken Data Use grouping) into deliberate features.
- **Watch build artifacts left by toolchains.** `tsc -b` generated `tsconfig.tsbuildinfo`, which `git add -A` initially picked up until we explicitly ignored `*.tsbuildinfo`. AI-assisted workflows still need a quick `git status` / diff sanity check before publishing.
- **Simpler architecture beats heavy libraries under time pressure.** Steering AI away from heavy graph frameworks (React Flow, Cytoscape) toward CSS Grid + a lightweight `ResizeObserver`-backed SVG overlay (`DependencyOverlay.tsx`) produced cleaner, more auditable code with zero dependency friction.

## What We Learned About the Languages & Stack

- **Strict TypeScript (`strict`, `noUnusedLocals`, `noUnusedParameters`) pays for itself immediately.** Modeling `RawSystem` vs. `NormalizedSystem` and `GroupByMode = 'system_type' | 'data_use'` as discriminated/explicit types prevented accidental mutation of raw fixture data and made relayout logic self-documenting.
- **ESM + Vite 6 + Vitest 3 + React 19 is an ultra-low-friction stack.** Defining `vite.config.ts` with `vitest/config` keeps build and test configuration in a single 10-line file, and `resolveJsonModule: true` lets TypeScript import `sample_data.json` directly with zero loader glue.
- **DOM-measured SVG overlays need careful lifecycle handling.** Measuring `[data-system-key]` bounding boxes relative to a positioned container works well in `system_type` mode (where every system has one canonical card), but breaks conceptually in `data_use` mode because a system with multiple privacy declarations appears in multiple columns. Restricting arrows to `system_type` mode was the right geometric trade-off.

## The Nature of These Coding Tests

- **Domain literacy is being tested alongside UI skill.** Ethyca's prompt introduces GDPR Article 30 and Fideslang dot-delimited hierarchies (`user.derived.identifiable.location` -> `location`). Candidates who understand *why* deduplicating categories across declarations matters for compliance reports make much better UX decisions (e.g., showing leaf labels on cards while preserving full Fideslang keys in tooltips and the detail drawer).
- **"Deliberately vague" means judgment is the rubric.** The prompt leaves filter semantics (AND vs. OR for multi-category chips), grouping of undeclared systems, and dynamic add/remove flows open-ended. Documenting those assumptions in `README.md` is half the evaluation, because Ethyca uses the debrief interview to probe trade-offs.
- **Real-world data messiness is planted on purpose.** Duplicate `orders_service` and empty `privacy_declarations` are classic take-home litmus tests separating engineers who inspect inputs from those who code only for the happy path.

## Key Takeaways for Future Challenges

1. Inspect 100% of provided JSON/CSV fixtures before writing types.
2. Keep pure domain logic in a standalone module with unit tests (`vitest`) independent of the DOM.
3. Explicitly document every assumption, trade-off, and edge case discovered in the data.
