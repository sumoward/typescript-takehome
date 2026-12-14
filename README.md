# Ethyca Technical Challenge — Interactive Data Map (TypeScript)

[![CI](https://github.com/sumoward/typescript-takehome/actions/workflows/ci.yml/badge.svg)](https://github.com/sumoward/typescript-takehome/actions/workflows/ci.yml) [![TypeScript](https://img.shields.io/badge/TypeScript-React%2019-3178c6.svg)](package.json)

An interactive, browser-based GDPR Article 30 **Data Map Visualizer** built with React 19, TypeScript, and Vite.

> **Wiki & Reflections:** See [`wiki/Home.md`](wiki/Home.md) and [`wiki/Lessons-Learned.md`](wiki/Lessons-Learned.md) for architecture notes and lessons learned on AI, TypeScript, and Ethyca's take-home challenges.

## Features

- **Dynamic Grid Layout**: Groups systems automatically into columns by **System Type** (`Application`, `Service`, `Database`, `Integration`) or by **Data Use** (`advertising.first_party`, `advertising.third_party`, `improve.system`, `provide.system`, etc., plus `No Declared Data Use` for systems without declarations). Adding or removing systems dynamically re-layouts the grid.
- **Legible Deduplicated Data Categories**: Deduplicates categories across multiple `privacy_declarations` per system and displays the most nested Fideslang subcategory (e.g., `location` for `user.derived.identifiable.location`), with the full Fideslang key available on hover and inside the detail drawer.
- **Interactive Filtering & Search**:
  - Filter by **Data Use** (dropdown)
  - Filter by multiple **Data Categories** (toggle chips with AND semantics)
  - Full-text **Search** across names, keys, descriptions, types, uses, and categories
- **Dependency Graph Overlay**: Renders curved SVG arrows showing `system_dependencies` across the grid, with hover/selection highlighting of connected upstream and downstream systems.
- **Expandable System Details Drawer**: Click any system card to inspect its description, `fides_key`, full Fideslang data categories, privacy declarations, upstream dependencies, and downstream callers ("Used By"), with one-click navigation between connected systems.
- **Dynamic Add / Remove Systems**: Add new systems with custom types, categories, and dependencies or remove existing ones to observe live relayout and edge recalculation.

## How to Run

### Prerequisites
- Node.js 20+ and npm

### Install & Start Dev Server
```bash
npm install
npm run dev
```
Then open the local URL printed by Vite (default `http://localhost:5173`).

### Typecheck, Test, and Production Build
```bash
npm run typecheck
npm test
npm run build
```

## Time Spent
Approximately 2.5 hours total (data modeling & normalization, UI layout & SVG dependency overlay, interactive filters/drawer/modal, unit tests, and documentation).

## Assumptions Made
- **Duplicate `orders_service` in `sample_data.json`**: `sample_data.json` contains two identical entries with `fides_key: "orders_service"`. The normalizer deduplicates systems by `fides_key` and displays a non-intrusive status banner noting the deduplication rather than rendering a duplicate card.
- **Systems without `privacy_declarations`**: Systems like `search_database` have `privacy_declarations: []`. They are displayed with a "No personal data" pill and placed into a `No Declared Data Use` group when grouping by Data Use.
- **Multi-category filter semantics**: Selecting multiple data category chips uses AND logic (showing systems that process all selected categories), which is most useful for narrowing down high-risk systems (e.g., systems handling both `financial` and `email`).
- **Dependency arrows in Data Use mode**: Because a single system can belong to multiple Data Use groups simultaneously, dependency arrows are rendered in System Type mode where each system has a single canonical node position.

## Trade-offs Made
- **Custom DOM-measured SVG overlay vs. heavy graph library**: Used a lightweight `ResizeObserver`-backed SVG overlay (`DependencyOverlay.tsx`) instead of pulling in React Flow or Cytoscape. This keeps the bundle tiny and preserves clean CSS Grid columns, at the cost of not performing full orthogonal edge routing around cards.
- **In-memory state**: Added/removed systems live in React state with a one-click Reset button rather than persisting to `localStorage` or a backend.
- **Zero-dependency styling**: Plain modern CSS with CSS variables instead of a component library to keep the codebase concise and easy to audit.

## Special / Unique Features
- **Bidirectional dependency inspection**: Hovering or selecting a card dims unrelated systems and highlights both upstream dependencies and downstream callers.
- **Interactive Add/Remove System flow**: Directly exercises the dynamic relayout requirement in the browser without editing source files.
- **Unit-tested data layer**: Pure normalization, filtering, grouping, and edge-computation utilities covered by Vitest (`src/utils/dataMap.test.ts`).

## Feedback on This Challenge
This is a well-scoped, domain-relevant challenge! Including realistic quirks in `sample_data.json` (like the duplicate `orders_service` and empty `privacy_declarations` on `search_database`) is a great touch that rewards careful data inspection.

## Documentation

- [Project wiki](https://github.com/sumoward/typescript-takehome/wiki)
- [Contributing](CONTRIBUTING.md)
- [Security policy](SECURITY.md)
- [Code of conduct](CODE_OF_CONDUCT.md)

## Licence

MIT — see [LICENSE](LICENSE).
