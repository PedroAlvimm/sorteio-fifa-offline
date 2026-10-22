# Offline Team Draw Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a complete local-first team draw that lets users manage players, enable and select predefined clubs and national teams, and reveal fair results through an interactive wheel.

**Architecture:** A buildless single-page application uses classic browser scripts so `index.html` works through `file://`. Pure UMD-style engines expose the same APIs through browser globals and CommonJS, allowing Node's built-in test runner to test selection, drawing, wheel sequencing, and persistence without runtime dependencies.

**Tech Stack:** HTML5, CSS3, vanilla JavaScript, SVG, Web Audio API, `localStorage`, Node.js built-in `node:test` and `assert`.

**Spec:** `docs/superpowers/specs/2026-10-22-sorteio-times-fifa-offline-design.md`

## Global Constraints

- The page must work by opening `index.html` locally without a server or build step.
- No CDN, API, remote font, remote image, network call, framework, or runtime dependency.
- Use original initials-and-colors badges; do not include official team logos or copied branding.
- Include predefined clubs and national teams only; users cannot create teams.
- Persist user data only in versioned `localStorage` keys and survive storage failures safely.
- Support keyboard operation, visible focus, screen-reader state, reduced motion, and mobile widths down to 320 px.
- All user-facing copy is Brazilian Portuguese.

## Review Focus

- Corrupted, missing, or inaccessible `localStorage` must fall back to defaults without losing the current in-memory session; Task 3 pins this behavior.
- A team that is selected and later disabled must never enter the eligible draw pool; Task 2 pins this behavior.
- Player names that differ only by whitespace or case must be rejected as duplicates while preserving accented names; Task 2 pins this behavior.
- A large pool must still render a legible wheel whose displayed segments include the predetermined winner; Task 4 pins this behavior.
- At 320 px, long player and team names must not create page-level horizontal scrolling or hide the primary action; Task 7 pins this behavior.

---

## File Map

- `index.html`: semantic application shell, quick-draw view, wheel dialog, results and history view.
- `styles.css`: visual tokens, responsive layout, controls, wheel, cards, navigation and accessibility states.
- `js/teams.js`: immutable predefined team catalog and catalog query helpers.
- `js/draw-engine.js`: player validation, eligibility, Fisher–Yates shuffle and round-robin allocation.
- `js/storage.js`: versioned settings/history persistence with safe fallbacks.
- `js/wheel.js`: wheel display-segment planning and asynchronous reveal controller.
- `js/app.js`: UI state, DOM rendering, events and integration.
- `tests/catalog.test.js`: catalog integrity.
- `tests/draw-engine.test.js`: validation and allocation rules.
- `tests/storage.test.js`: persistence and corruption recovery.
- `tests/wheel.test.js`: wheel presentation and sequence contract.
- `tests/offline.test.js`: static scan for remote dependencies and required files.
- `package.json`: dependency-free test command.

### Task 1: Offline shell and predefined catalog

**Files:**
- Create: `package.json`
- Create: `index.html`
- Create: `styles.css`
- Create: `js/teams.js`
- Create: `tests/catalog.test.js`
- Create: `tests/offline.test.js`

**Interfaces:**
- Consumes: none.
- Produces: `window.FifaTeams.TEAMS: ReadonlyArray<Team>` and `window.FifaTeams.getTeamById(id: string): Team | null`; CommonJS exports expose the same values. `Team` has `{id, name, category, country, tier, colors, initials}`.

- [ ] **Step 1: Write failing catalog and offline tests**

Assert that IDs are unique; both `clube` and `selecao` exist; every item has two valid hex colors and 1–3 initials; the catalog contains representative Brazilian clubs, international clubs, and national teams. Scan `index.html` and `styles.css` and assert that no `http:`, `https:`, protocol-relative URL, module script, or remote `@import` exists.

- [ ] **Step 2: Run the tests and verify the missing files/API fail**

Run: `node --test tests/catalog.test.js tests/offline.test.js`
Expected: FAIL because the catalog and page shell do not exist.

- [ ] **Step 3: Implement the minimum offline shell and catalog**

Create `package.json` with `"test": "node --test tests/*.test.js"`. Create a semantic `index.html` with local classic scripts in dependency order and a no-JavaScript notice. Implement at least 48 original catalog records split across the required categories, using factual names but no official marks or assets.

- [ ] **Step 4: Run the focused tests**

Run: `node --test --test-name-pattern="catalog|offline" tests/catalog.test.js tests/offline.test.js`
Expected: PASS with zero external-resource matches.

- [ ] **Step 5: Commit**

```bash
git add package.json index.html styles.css js/teams.js tests/catalog.test.js tests/offline.test.js
git commit -m "feat: add offline shell and team catalog"
```

### Task 2: Draw rules and player validation

**Files:**
- Create: `js/draw-engine.js`
- Create: `tests/draw-engine.test.js`

**Interfaces:**
- Consumes: `Team` records from Task 1.
- Produces: `normalizePlayerName(name)`, `validatePlayers(names)`, `getEligibleTeams(teams, enabledIds, selectedIds)`, `shuffle(items, rng)`, and `allocateTeams({players, teams, teamsPerPlayer, rng})`. `allocateTeams` returns `{assignments: Array<{player, teams}>, drawOrder: Array<{playerIndex, slotIndex, team}>}` or throws a typed `DrawValidationError` with `{code, details}`.

- [ ] **Step 1: Write failing validation and allocation tests**

Cover trimmed names, Unicode accents, case-insensitive duplicates, fewer than two players, disabled-but-selected exclusion, insufficient teams, deterministic injected RNG, one-to-three teams per player, round-based `drawOrder`, and no repeated team in one draw.

- [ ] **Step 2: Verify the suite fails for the missing engine**

Run: `node --test tests/draw-engine.test.js`
Expected: FAIL with module-not-found or missing-export errors.

- [ ] **Step 3: Implement the pure draw engine**

Use stable error codes `PLAYERS_MIN`, `PLAYER_EMPTY`, `PLAYER_DUPLICATE`, `TEAMS_PER_PLAYER`, and `TEAMS_INSUFFICIENT`. Implement Fisher–Yates with an injectable `rng`, validate before shuffling, and allocate by slot first then player so each round is fair.

- [ ] **Step 4: Run focused and full tests**

Run: `node --test tests/draw-engine.test.js && npm test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add js/draw-engine.js tests/draw-engine.test.js
git commit -m "feat: implement fair team draw engine"
```

### Task 3: Versioned local persistence

**Files:**
- Create: `js/storage.js`
- Create: `tests/storage.test.js`

**Interfaces:**
- Consumes: catalog IDs from Task 1.
- Produces: `createDefaultState(teamIds)`, `sanitizeState(candidate, teamIds)`, `loadState(storage, teamIds)`, `saveState(storage, state)`, `resetTeamState(state, teamIds)`, `appendQuickDrawHistory(state, result)`. Persist under `fifa-offline:v1`.

- [ ] **Step 1: Write failing persistence tests**

Assert valid round-trip; malformed JSON fallback; unknown version fallback; inaccessible storage whose `getItem` or `setItem` throws; removal of unknown team IDs; preservation of current in-memory state when saving fails; and team reset that does not erase players or history.

- [ ] **Step 2: Run tests and confirm failure**

Run: `node --test tests/storage.test.js`
Expected: FAIL because `js/storage.js` is missing.

- [ ] **Step 3: Implement defensive storage adapters**

Keep storage injection explicit for tests, clone returned defaults, cap quick-draw history at 50 entries, and return `{ok, state, warning}` from load/save operations instead of leaking storage exceptions.

- [ ] **Step 4: Run focused and full tests**

Run: `node --test tests/storage.test.js && npm test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add js/storage.js tests/storage.test.js
git commit -m "feat: persist offline draw settings safely"
```

### Task 4: Predetermined-result wheel controller

**Files:**
- Create: `js/wheel.js`
- Create: `tests/wheel.test.js`
- Modify: `index.html`
- Modify: `styles.css`

**Interfaces:**
- Consumes: `drawOrder` from Task 2 and catalog teams from Task 1.
- Produces: `buildWheelSegments(pool, winner, maxSegments = 16)`, `computeStopAngle(segments, winnerId, extraTurns)`, and `createWheelSequence({drawOrder, reducedMotion, onStep, onComplete})` returning `{start(), skip(), cancel(), getStatus()}`.

- [ ] **Step 1: Write failing wheel contract tests**

Assert segment lists are unique, never exceed 16, always include the predetermined winner for pools larger than 16, stop angles point to the winning segment, `skip()` preserves every result and order, reduced motion bypasses long waits, and `cancel()` prevents later callbacks.

- [ ] **Step 2: Run the wheel tests and verify failure**

Run: `node --test tests/wheel.test.js`
Expected: FAIL because the wheel API is missing.

- [ ] **Step 3: Implement the pure wheel plan and sequence controller**

Keep randomness out of this file. The controller receives already-decided results, uses injectable timing internally, and guarantees `onComplete(drawOrder)` exactly once.

- [ ] **Step 4: Add the accessible SVG wheel dialog**

Add a labelled dialog region, SVG wheel, pointer, current-player label, progress text, textual result, sound toggle and “Pular animação” button. Style rotation with a CSS custom property, and define a reduced-motion branch with no multi-turn animation.

- [ ] **Step 5: Run tests**

Run: `node --test tests/wheel.test.js && npm test`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add js/wheel.js tests/wheel.test.js index.html styles.css
git commit -m "feat: add accessible result wheel"
```

### Task 5: Player and team-selection interface

**Files:**
- Modify: `index.html`
- Modify: `styles.css`
- Create: `js/app.js`

**Interfaces:**
- Consumes: catalog API from Task 1 and state API from Task 3.
- Produces: DOM behavior for player editing, category/search/country/tier filters, per-team enabled and selected controls, visible-set bulk actions, count summary, teams-per-player control, and reset action.

- [ ] **Step 1: Add a static smoke assertion to `tests/offline.test.js`**

Assert `index.html` contains labelled regions for players, team filters, team grid, draw summary, validation messages and primary draw action; assert every local script path exists.

- [ ] **Step 2: Run the smoke test and verify it fails**

Run: `node --test tests/offline.test.js`
Expected: FAIL on the missing regions or script.

- [ ] **Step 3: Implement player controls and derived filter options**

Render player rows from state, keep stable player IDs, enforce a minimum of two rows in the UI, derive country choices from the current category, and persist debounced text changes.

- [ ] **Step 4: Implement distinct enabled and selected team controls**

Render original color-and-initial badges. A disable action must also remove the team from `selectedIds`; enabling leaves it unselected. Bulk actions operate only on filtered visible cards and update `aria-pressed`, status text and counts.

- [ ] **Step 5: Run automated checks**

Run: `npm test`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add index.html styles.css js/app.js tests/offline.test.js
git commit -m "feat: add player and team selection controls"
```

### Task 6: Integrate quick draw, wheel, results and local history

**Files:**
- Modify: `js/app.js`
- Modify: `index.html`
- Modify: `styles.css`
- Modify: `tests/offline.test.js`

**Interfaces:**
- Consumes: `allocateTeams` from Task 2, persistence from Task 3, and `createWheelSequence` from Task 4.
- Produces: complete quick-draw flow and rendered result cards/history; exposes no new cross-plan API.

- [ ] **Step 1: Extend smoke checks for result and history states**

Assert the HTML includes labelled empty, running and completed regions; the live region has `aria-live`; and the wheel skip button is reachable from the document.

- [ ] **Step 2: Run the smoke test and verify failure**

Run: `node --test tests/offline.test.js`
Expected: FAIL on the missing state regions.

- [ ] **Step 3: Wire validation and draw creation**

Map typed error codes to concise Portuguese messages, focus the first invalid control, compute a single immutable result, and pass its `drawOrder` to the wheel.

- [ ] **Step 4: Render completion and history**

Display one card per player with team name, category, country and tier; provide “Sortear novamente” and “Voltar à configuração”; store at most 50 quick draws and render newest first.

- [ ] **Step 5: Add optional locally generated sound**

Create the `AudioContext` only after the user enables sound. Generate short oscillator ticks during segment changes and a completion tone; fail silently when audio is unavailable.

- [ ] **Step 6: Run all automated tests**

Run: `npm test`
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add js/app.js index.html styles.css tests/offline.test.js
git commit -m "feat: complete offline quick draw flow"
```

### Task 7: Responsive, accessibility and offline acceptance

**Files:**
- Modify: `styles.css`
- Modify: `index.html`
- Create: `tests/manual-acceptance.md`

**Interfaces:**
- Consumes: completed quick-draw application.
- Produces: verified Phase 1 deliverable ready for the tournament plan.

- [ ] **Step 1: Add responsive and accessibility acceptance cases**

Document exact checks at 320×700, 390×844, 768×1024 and 1440×900; keyboard-only selection/draw/skip; 200% text zoom; reduced motion; offline `file://`; long names; empty filters; and network request count zero.

- [ ] **Step 2: Implement final responsive and focus styling**

Use a one-column mobile layout, 44 px minimum targets, two team columns only when at least 360 px fits, a safe-area-aware sticky primary action, no page-level horizontal overflow, visible `:focus-visible`, and non-color state indicators.

- [ ] **Step 3: Run automated verification**

Run: `npm test`
Expected: PASS.

- [ ] **Step 4: Run browser acceptance from the local file**

Open `index.html` through `file://`, execute every case in `tests/manual-acceptance.md`, inspect console errors, and verify DevTools records zero HTTP(S) requests. Capture desktop and mobile screenshots as evidence in `work/qa/` without adding them to the product.

- [ ] **Step 5: Commit**

```bash
git add index.html styles.css tests/manual-acceptance.md
git commit -m "test: verify responsive offline draw experience"
```
