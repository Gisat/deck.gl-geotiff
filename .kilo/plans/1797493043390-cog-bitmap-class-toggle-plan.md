# COG Bitmap: Per-class toggle (checkboxes) — two-phase plan

## Problem

The consuming app shows a COG bitmap layer with a small UI of checkboxes, one per thematic raster class (fire degradation, bare soil, bivariate with 9 classes). Toggling a class must recolor the COG **without remounting the map, without reloading the COG, and without flickering the basemap**.

Today this is impossible at runtime:

- `CogTiles` copies its options in the constructor (`geoimage/src/core/CogTiles.ts:115-116`), so replacing `cogBitmapOptions.colorClasses` in React never reaches the instance.
- `CogBitmapLayer.updateState` only reacts to `rasterData`, `bounds`, `useChannel` (`geoimage/src/core/CogBitmapLayer.ts:189-221`).
- `renderLayers` sets `updateTriggers.getTileData = [clampToTerrain, cogBitmapOptions.useChannel]` (`CogBitmapLayer.ts:314-322`), so a color change never invalidates tiles. deck.gl's `TileLayer` only calls `tileset.reloadAll()` when `updateTriggersChanged.getTileData` is set (`node_modules/@deck.gl/geo-layers/dist/tile-layer/tile-layer.js:64-76`).
- The bitmap path bakes RGBA into an `ImageBitmap` (`geoimage/src/core/lib/BitmapGenerator.ts:35-154`); per-class alpha is discarded (`BitmapGenerator.ts:404-406` uses `.rgb()` then appends the layer-wide `alpha`), so a class cannot be truly "turned off" via a 4-element color.

Goal: a reactive contract — the app changes `cogBitmapOptions.colorClasses` (including per-class visibility) and tiles recolor. No new public props, no `ptr-fe-core` change.

## Key facts the implementation must respect

- Bitmap tiles are **not** cached by color. `getBitmapTile` (`CogTiles.ts:841-867`) regenerates the bitmap from a raster cache keyed only by `z/x/y` (`TileCacheManager.ts:33`). So re-coloring does **not** refetch over the network, and no `TileResult` cache (terrain-only) needs clearing for the bitmap path.
- `initializeCog` writes derived metadata into the instance options: `noDataValue`, `format`, `numOfChannels`, `planarConfig` (`CogTiles.ts:171-178`). `TileReader` holds that same options reference (`TileReader.ts:7-12`). **Never replace** `bitmapCogTiles.options`; merge in place, and never overwrite these derived fields with `undefined`.
- deck.gl compares update-trigger entries shallowly (`node_modules/@deck.gl/core/dist/lifecycle/props.js:207-217`). A mutated-in-place array would not fire; a whole-object `cogBitmapOptions` fires every render (the example recreates it each render, `example/src/examples/CogBitmapLayerExample.tsx:35`). Use a value-based signature.
- On reload deck.gl keeps old sublayers visible until new content arrives (`tile-layer.js:133-137, 197-215`), so there is no basemap/COG flicker — only a per-tile swap.
- `findClassIndex` treats the **last** class as inclusive on `max` unless explicit `bounds` are given (`BitmapGenerator.ts:417-425`) — any filtering-by-removal approach must account for this (addressed by per-class visibility in Phase 1).

## Decisions (settled)

- Phase 1 is the deliverable now. Phase 2 (GPU palette LUT) is a gated follow-up that **swaps the recolor executor behind the same contract**; it is not a rewrite.
- No new public props. Contract = change `cogBitmapOptions.colorClasses` → recolor, mirroring the existing `useChannel` patch.
- Phase 1 includes a **real per-class "off"**: hidden class is invisible regardless of neighbors. Implemented by honoring a per-class visibility/alpha in `BitmapGenerator`, using the same "class visibility" model Phase 2 will use on the GPU.
- Scope: bitmap `CogBitmapLayer` only. `CogTerrainLayer` / glaze out of scope.
- Library stays UI-agnostic; the checkbox UI and class metadata live in the consuming app. A new example is the reference implementation and regression artifact.
- "Fast" for Phase 1 = no refetch, no basemap reload, no remount; per-tile recolor of visible tiles on click is acceptable. If the app needs instant toggling under rapid clicks, escalate to Phase 2.

## Phase 1 — reactive recolor (CPU bake) [implement now]

### Task 1 — Per-class visibility in the generator

File: `geoimage/src/core/lib/BitmapGenerator.ts` (`calculateSingleColor`, `findClassIndex`).

- Define the "off" encoding for a `colorClasses` entry. Recommended: a 4th array element treated as alpha, or an explicit `visible`/enabled flag per entry. Keep backward compatible: entries that are `[color, range]` or `[color, range, bounds]` behave exactly as today.
- In the `useColorClasses` branch, when a class matches but is marked off, return `unidentifiedColor` (transparent by default) instead of the class color. Do not append the layer-wide `alpha` to the "off" result.
- Ensure the 8-bit LUT path (`BitmapGenerator.ts:235-267`) picks this up: the LUT is keyed by `JSON.stringify(colorClasses)` (`getLUTCacheKey`, `BitmapGenerator.ts:28-30`), so toggling produces a distinct LUT automatically — verify the "off" color lands in the LUT correctly for 8-bit data, and in the fallback loop for 16-bit/float.
- Keep `findClassIndex` classification of ranges unchanged (visibility is a post-match decision, not a range edit), avoiding the last-class-inclusive trap.
- Type update: extend `colorClasses` typing in `geoimage/src/core/types.ts:74` to express the off/visibility form.

### Task 2 — Sync options reactively in the layer

File: `geoimage/src/core/layers` — actually `geoimage/src/layers/CogBitmapLayer.ts` (`updateState`).

- Add a color-options diff mirroring the `useChannel` block (`CogBitmapLayer.ts:211-216`).
- Merge a **whitelist** of display keys into `this.state.bitmapCogTiles.options` in place (`colorClasses`, `useColorClasses`, `unidentifiedColor`, `nullColor`, `alpha`, plus any other confirmed color/opacity keys). Assign only when the incoming value is `!== undefined`. Never assign derived fields (`noDataValue`, `format`, `numOfChannels`, `planarConfig`, `type`).
- Do not clear the bitmap tile-result cache (none exists on this path). No `clearTileResultCache` call here.

### Task 3 — Trigger tile invalidation with a value signature

File: `geoimage/src/layers/CogBitmapLayer.ts` (`renderLayers`).

- Extend `updateTriggers.getTileData` with a serialized, value-based signature of the whitelisted color keys (at minimum `JSON.stringify(cogBitmapOptions.colorClasses)`; include the other whitelisted keys that affect output). Never add the whole `cogBitmapOptions` object.
- Confirm the trigger survives the CompositeLayer → child `TileLayer` prop diff and causes `reloadAll()`.

### Task 4 — Bitmap lifecycle hygiene

File: `geoimage/src/layers/CogBitmapLayer.ts` (`renderSubLayers` / tile handling).

- On tile content replacement, call `ImageBitmap.close()` on the previous `TileResult.map` if present, to prevent a leak across many toggles. Guard for `map.close` existence and shared/duplicate references.

### Task 5 — Reference example

File: new `example/src/examples/CogBitmapClassToggleExample.tsx`, registered in `example/src/examples/index.ts`.

- One `CogBitmapLayer` over an existing classification COG (prefer a Uint8 bivariate-class sample; add a `dataSources.ts` entry if none suitable).
- Checkbox per class toggling visibility; state held in the app; on change produce a **new** `colorClasses` array (immutable) and pass via `cogBitmapOptions`.
- Include a basemap `TileLayer` to demonstrate the basemap does not flicker.
- Reuse the shared pre-initialized `cogTiles` pattern from `CogBitmapLayerExample.tsx:43-48` so `CogTiles` is not recreated.

### Task 6 — Validation

- `npm run lint` in `geoimage`.
- `npm run build` (rollup + tsc) in `geoimage`.
- Manual in the example: toggle each class on/off; verify recolor, no COG refetch in the Network panel after the first load, no basemap flicker, no remount, rapid toggles converge to last-click state.
- Manual in the SLIM app with the partner dataset.

## Phase 2 — GPU palette LUT (gated; only if Phase 1 per-click cost is insufficient)

Same reactive contract; replace "CPU bake per tile" with "palette texture on GPU."

- Carry the raw single-band class index from `getBitmapTile` (`CogTiles.ts:841-867`) through to `renderSubLayers` as a per-tile single-channel texture (new data path; the raw raster is currently dropped after bake).
- Add a custom sublayer that samples the index texture and maps through a 256-entry palette/LUT texture instead of `BitmapLayer`'s baked image.
- Build/update the LUT texture from `colorClasses` + visibility on toggle; a toggle becomes a LUT upload (no tile regeneration). Keep `unidentifiedColor`/`nullColor` semantics identical to Phase 1.
- Re-verify what the baked path gives for free: texture filtering (`blurredTexture`), `clampToTerrain`, `_instanced`, picking/`raw`, and the tileset reload path.
- Keep the Phase 1 `updateState` merge and trigger as the public surface; Phase 2 only changes how the recolor is executed, so nothing from Phase 1 is discarded.
- Gate: adopt Phase 2 only if rapid/animated toggling is actually required.

## Risks / gotchas

- Overwriting derived COG metadata in options (breaks multi-band reads) — mitigated by whitelist merge.
- Trigger identity: whole-object or mutated-in-place array silently fails to reload — mitigated by serialized signature.
- `findClassIndex` last-class inclusive-max changes classification when classes are removed — avoided by modeling visibility instead of removing entries.
- LUT caches (`BitmapGenerator.ts:18,25`) are static and unbounded but small (≈1KB per variant); acceptable.
- `getBitmapTile` does not pass an abort signal into `GeoImage.getMap`, so rapid toggles are not cancelled (stale results discarded by deck.gl's loaderId). Correctness OK; CPU churn only.

## Out of scope

- `CogTerrainLayer` / glaze recolor.
- Debouncing/batching repeated toggles (v1 = last click wins).
- Any `ptr-fe-core` change.
- GPU LUT implementation (Phase 2, gated).
