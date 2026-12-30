# 3D Performance Baseline Metrics

Status: Automated matrix run completed. Manual visual parity signoff still required before final rollout lock.

## Environment

- Date: 2026-05-04
- Build target: `portfolio` (Vite production build)
- Device class target: desktop/laptop
- Automated runner: `npm run perf:matrix` (writes `PERF_MATRIX_RESULTS.md` + `PERF_MATRIX_RESULTS.json`)

## Build Snapshot

From `npm run build`:

- `dist/assets/index-*.js`: ~330.59 kB (gzip ~111.84 kB)
- `dist/assets/ShelfScreen-*.js`: ~1018.33 kB (gzip ~278.23 kB)
- Warning: chunk size > 500 kB (existing warning; expected before shared-canvas and asset-pipeline phases)

## Implemented Instrumentation

Dev-only logging now available via `src/utils/performanceMonitor.js`:

- `hero-visible` timer
- `time-to-enter-store` timer
- `time-to-first-interactive-3d` timer
- `model-preload-progress` and `model-preload-complete`
- `device-routing`
- `test-profile` (prints active test configuration at startup)
- `shelf-product-canvas-mount` / `shelf-product-canvas-unmount`
- `shelf-model-ready` / `shared-canvas-pilot-model-ready`

## Required Manual Capture Checklist

Capture these in Chrome DevTools and record values below.

## Strict Validation Runbook

Follow this exact sequence for repeatable measurements.

### Optional: Automated Matrix Runner

You can automate most measurements with:

```bash
npm run perf:matrix
```

This runs all stage/gate combinations headlessly and outputs:

- `PERF_MATRIX_RESULTS.md`
- `PERF_MATRIX_RESULTS.json`

The runner forces desktop 3D path in automation with:

- `VITE_PERF_MATRIX_FORCE_3D=true`

Use manual validation for final parity signoff (visual/interaction feel), then copy finalized values into the Stage Results Table below.

### 1) Start App (one stage at a time)

From `portfolio/`:

```bash
npm run dev
```

Set one stage before each run:

- `VITE_SHARED_CANVAS_STAGE=off`
- `VITE_SHARED_CANVAS_STAGE=pilot`
- `VITE_SHARED_CANVAS_STAGE=featured`
- `VITE_SHARED_CANVAS_STAGE=all`

Optional loading-gate A/B:

- `VITE_ENABLE_PRE_ANIMATION_LOADING_GATE=false`
- `VITE_ENABLE_PRE_ANIMATION_LOADING_GATE=true`

Restart dev server after changing env flags.

### 2) Prepare Chrome DevTools

For every stage:

1. Open DevTools (`F12`).
2. Network tab:
   - Enable **Disable cache** for cold run.
   - Filter by `glb`.
3. Performance tab:
   - Enable screenshots.
   - Record during each interaction journey.
4. Console tab:
   - Keep visible for `[perf]` logs.
5. Elements tab:
   - Count `<canvas>` nodes after shelf loads.

### 3) Cold Run Procedure (per stage)

1. Hard reload (`Ctrl+Shift+R`) with cache disabled.
2. Start Performance recording.
3. Click storefront enter action once.
4. Wait until shelf is interactive and first model is usable.
5. Stop recording.
6. Record:
   - `[perf] time-to-enter-store`
   - `[perf] time-to-first-interactive-3d`
   - GLB request count/bytes from Network
   - active canvas count from Elements
   - p50/p95 frame-time from Performance

### 4) Warm Run Procedure (per stage)

1. Turn off **Disable cache**.
2. Normal reload.
3. Repeat the same actions as Cold Run.
4. Record the same metrics.

### 5) Interaction Stress Procedure (per stage)

1. Shelf idle for 5s and record frame-time distribution.
2. Hover spam 3+ products quickly for 5s.
3. Focus one product -> unfocus back to shelf.
4. Record:
   - hover p95 frame-time
   - focus p95 frame-time
   - unfocus p95 frame-time
   - long tasks >200ms count
   - visual parity notes (placement, lighting, hover/focus feel)

### 6) Pass/Fail Rules

- Behavior parity must pass before any stage promotion:
  - model placement/orientation unchanged
  - hover/focus/unfocus feel unchanged
  - no new visual regressions
- Performance targets:
  - shelf idle p95 <= 20ms
  - interaction p95 <= 28ms on desktop mid-tier
  - duplicate model requests = 0

### 7) Stage Promotion Rules

- `off` -> `pilot` only if parity passes.
- `pilot` -> `featured` only if parity passes and p95 does not regress materially.
- `featured` -> `all` only if parity passes across all aisles with modelPath.
- If any stage fails, revert stage and document failure note before retry.

## Shared-Canvas A/B Matrix

Run each capture set with these env states:

- `VITE_SHARED_CANVAS_STAGE=off` (baseline)
- `VITE_SHARED_CANVAS_STAGE=pilot` (one featured product)
- `VITE_SHARED_CANVAS_STAGE=featured` (all featured aisle products)
- `VITE_SHARED_CANVAS_STAGE=all` (all aisles, where `modelPath` exists)

For each stage, record:
- active canvas count
- p50/p95 frame-time (idle, hover-spam, focus/unfocus)
- subjective parity notes (lighting, model placement, interaction feel)

## Stage Results Table

| Stage | Loading Gate | Canvas Count | Cold TTFI 3D | Warm TTFI 3D | Idle p95 | Hover p95 | Focus p95 | Unfocus p95 | Long Tasks >200ms | Parity Pass |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| off | false | 6 | 542.1 | 479.9 | 16.8 | 16.8 | 1849.9 |  | 1 | automation-warning |
| off | true | 6 | 485.7 | 485.9 | 16.7 | 16.8 | 1899.9 |  | 1 | automation-warning |
| pilot | false | 6 | 517.2 | 572.1 | 16.8 | 16.8 | 16.8 | 16.8 | 0 | manual-check-required |
| pilot | true | 6 | 692.0 | 702.1 | 16.7 | 16.7 | 16.7 | 16.7 | 0 | manual-check-required |
| featured | false | 1 | 648.9 | 839.0 | 16.7 | 16.7 | 16.7 | 16.7 | 0 | manual-check-required |
| featured | true | 1 | 770.0 | 666.6 | 16.8 | 16.7 | 16.8 | 16.7 | 0 | manual-check-required |
| all | false | 1 | 641.4 | 529.3 | 16.7 | 16.7 | 16.7 | 16.7 | 0 | manual-check-required |
| all | true | 1 | 582.4 | 705.9 | 16.7 | 16.7 | 16.7 | 16.8 | 0 | manual-check-required |

### Automated Matrix Summary

- Matrix source: `PERF_MATRIX_RESULTS.json`.
- GLB requests/bytes were stable across runs: `4` requests, `4,927,476` bytes.
- Loading gate (`true`) did not show consistent TTFI improvement; several stage combinations regressed.
- Shared canvas stages (`featured`, `all`) reduced canvas count from `6` to `1`.
- Current recommended runtime defaults from automated data:
  - `VITE_SHARED_CANVAS_STAGE=all`
  - `VITE_ENABLE_PRE_ANIMATION_LOADING_GATE=false`

### Journey A — Cold cache

- hero visible -> enter store -> first interactive 3D ready
- Metrics:
  - `time-to-enter-store`:
  - `time-to-first-interactive-3d`:
  - GLB requests count:
  - GLB transferred bytes:
  - active canvas count:
  - p50 frame-time:
  - p95 frame-time:

### Journey B — Warm cache

- same as Journey A with warm cache
- Metrics:
  - `time-to-enter-store`:
  - `time-to-first-interactive-3d`:
  - GLB requests count:
  - GLB transferred bytes:
  - active canvas count:
  - p50 frame-time:
  - p95 frame-time:

### Journey C — Interaction stress

- hover-spam across 3+ products
- focus -> unfocus cycle
- Metrics:
  - hover p95 frame-time:
  - focus p95 frame-time:
  - unfocus p95 frame-time:
  - long tasks >200ms count:

## Notes

- The loading gate is currently feature-flagged (`VITE_ENABLE_PRE_ANIMATION_LOADING_GATE`) and should be measured A/B before final keep/remove decision.
- Shared-canvas stage is feature-flagged (`VITE_SHARED_CANVAS_STAGE=off|pilot|featured|all`) and defaults to `off`.
