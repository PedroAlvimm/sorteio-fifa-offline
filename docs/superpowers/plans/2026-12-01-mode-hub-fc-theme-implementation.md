# Mode Hub and FC-Inspired Theme Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the generic Home card grid with an interactive seven-mode selector and direct, safe tournament presets in an original football-game visual language.

**Architecture:** Keep the single-page `file://` shell. Add a small pure mode-hub controller for selection/activation and let `app.js` translate tournament-mode activation into existing navigation and form presets. Styling remains dependency-free CSS and tournament data is never replaced silently.

**Tech Stack:** HTML5, CSS, classic JavaScript UMD/CommonJS modules, Node built-in test runner, localStorage.

**Spec:** `docs/superpowers/specs/2026-12-01-game-modes-fc-theme-design.md`

## Global Constraints

- The application must run directly through `file://` with no remote resources, fonts, libraries, or build step.
- Use original Arena Draft identity; do not copy FIFA/EA screens or add EA/FIFA logos.
- Home order is Kick-Off, Sorteio Rápido, Pontos Corridos, Mata-mata, Grupos + Mata-mata, Melhor de 3, Rei da Mesa.
- A new load selects Kick-Off; returning Home preserves only the in-memory selection.
- Never discard an active tournament without an explicit user action and confirmation.
- Preserve existing IDs, local crest assets, keyboard access, reduced motion, and 320 px support.

## Review Focus

- Activating a tournament preset while a tournament exists must resume it without changing stored data; Task 3 tests this decision helper.
- Arrow keys at the first/last mode must wrap without losing focus; Task 1 tests controller boundaries.
- A malformed preset in markup must fail safely instead of changing the form; Task 3 tests allowed preset validation.
- Returning Home after visiting another page must retain the selected mode but a reload must start at Kick-Off; Task 1 tests controller lifetime.
- At 320 px only the mode rail may scroll horizontally; Task 4 records the acceptance check.

---

### Task 1: Pure mode-hub controller

**Files:**
- Create: `js/mode-hub.js`
- Create: `tests/mode-hub.test.js`
- Modify: `index.html`

**Interfaces:**
- Consumes: ordered mode descriptors `{ id, destination, preset? }[]`.
- Produces: `createModeHub({ modes, initialId })` with `current()`, `select(id)`, `step(delta)`, `activate()` and `subscribe(listener)`; `activate()` returns a frozen selected descriptor.

- [ ] **Step 1: Write failing controller tests**

Test initial `kickoff`, selection notification, `step(1/-1)` wrapping, unknown `MODE_UNKNOWN`, activation descriptor, and two fresh controllers both starting at Kick-Off.

- [ ] **Step 2: Verify RED**

Run: `node --test tests/mode-hub.test.js`
Expected: FAIL because `js/mode-hub.js` does not exist.

- [ ] **Step 3: Implement the pure UMD/CommonJS controller**

Use `ModeHubError(code, details)` and immutable copied descriptors. Do not touch DOM or application state.

- [ ] **Step 4: Load the local script before `app.js`**

Add `<script src="js/mode-hub.js"></script>` and keep all scripts classic/local.

- [ ] **Step 5: Verify GREEN and offline shell**

Run: `node --test tests/mode-hub.test.js tests/offline.test.js`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add js/mode-hub.js tests/mode-hub.test.js index.html
git commit -m "feat: add mode hub controller"
```

### Task 2: Seven-mode Home selector

**Files:**
- Modify: `index.html`
- Modify: `js/app.js`
- Modify: `tests/offline.test.js`

**Interfaces:**
- Consumes: `window.ArenaModeHub.createModeHub()` from Task 1 and existing page navigation.
- Produces: Home markup with `[data-mode-id]` rail buttons, `#home-mode-preview`, `#home-mode-title`, metadata, and `#home-mode-play`; `renderHomeMode(mode)`.

- [ ] **Step 1: Change shell tests to require exactly seven ordered modes**

Assert the IDs `kickoff`, `quick-draw`, `round-robin`, `knockout`, `group-knockout`, `best-of-three`, `king-of-hill`; assert no emoji characters in Home markup and one primary activation button.

- [ ] **Step 2: Verify RED**

Run: `node --test tests/offline.test.js`
Expected: FAIL on the current four-card Home.

- [ ] **Step 3: Replace Home markup with preview plus rail**

Each rail button exposes `data-mode-id`; tournament entries also expose only their semantic mode ID. Keep concise name, player count, duration/type metadata, and CSS motif hooks.

- [ ] **Step 4: Wire selection, activation, keyboard and double-click**

`click` selects; ArrowLeft/ArrowRight call `step`; Enter and `#home-mode-play` activate; double-click activates. Selection updates `aria-selected`, roving `tabindex`, preview content, and motif class.

- [ ] **Step 5: Verify**

Run: `npm test && git diff --check`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add index.html js/app.js tests/offline.test.js
git commit -m "feat: build interactive seven-mode home"
```

### Task 3: Safe tournament presets

**Files:**
- Create: `js/tournament-presets.js`
- Create: `tests/tournament-presets.test.js`
- Modify: `index.html`
- Modify: `js/app.js`

**Interfaces:**
- Consumes: activated mode descriptor and current tournament presence.
- Produces: `resolvePresetActivation({ modeId, hasActiveTournament })` returning `{ action: 'navigate'|'resume-active'|'apply-preset', destination, preset? }`; allowed presets are `round-robin-1`, `knockout`, `group-knockout`, `best-of-three`, `king-of-hill`.

- [ ] **Step 1: Write failing decision tests**

Cover Kick-Off/Sorteio navigation, preset application without active tournament, active tournament resumption without preset mutation, and typed rejection of unknown preset/mode.

- [ ] **Step 2: Verify RED**

Run: `node --test tests/tournament-presets.test.js`
Expected: FAIL because module is missing.

- [ ] **Step 3: Implement decision module and load it locally**

Keep confirmation and DOM outside the pure module.

- [ ] **Step 4: Integrate activation**

Without active tournament, set `#torneio-formato`, render relevant setup fields, then navigate. With an active tournament, navigate without mutation and show `#torneio-active-choice` with `Continuar campeonato` and `Criar novo neste modo`; the latter uses `window.confirm` immediately before clearing and applying the pending preset.

- [ ] **Step 5: Verify tournament preservation and full suite**

Run: `node --test tests/tournament-presets.test.js tests/offline.test.js && npm test`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add js/tournament-presets.js tests/tournament-presets.test.js index.html js/app.js
git commit -m "feat: add safe tournament mode presets"
```

### Task 4: Authored football-game theme and responsive acceptance

**Files:**
- Modify: `styles.css`
- Modify: `tests/manual-acceptance.md`

**Interfaces:**
- Consumes: Home selector and existing Kick-Off/tournament sections.
- Produces: one coherent Arena Draft theme with responsive mode rail and per-mode CSS motifs.

- [ ] **Step 1: Add acceptance cases before styling**

Record Home preview/rail, seven modes, active/focus parity, keyboard wrap, active-tournament choice, 320/390/768/1440 layouts, no page overflow, reduced motion, and no remote requests.

- [ ] **Step 2: Replace generic Home card CSS**

Create asymmetric preview, clipped panels, functional field/bracket/table/crown/series motifs, a horizontally snapping rail, one obvious primary action, and remove obsolete `.home-mode-card` rules.

- [ ] **Step 3: Unify header, setup cards and buttons**

Use near-black surfaces, white text, lime/gold focus accents, restrained shadows, compact uppercase labels, and no blue legacy surfaces or decorative gradients without state meaning.

- [ ] **Step 4: Implement responsive and reduced-motion rules**

At 320/390 the preview stacks and only rail/nav scroll internally; at 768 use a two-region composition; at 1440 keep preview plus rail in first fold. Coarse-pointer controls remain at least 44 px.

- [ ] **Step 5: Verify**

Run: `npm test && git diff --check`
Expected: PASS. Complete available browser checks and explicitly record any `file://` tooling limitation.

- [ ] **Step 6: Commit**

```bash
git add styles.css tests/manual-acceptance.md
git commit -m "feat: apply dynamic football game theme"
```

