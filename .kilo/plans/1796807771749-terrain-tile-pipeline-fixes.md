# Terrain tile pipeline fixes (issue #159) — revised

## Context

`Gisat/deck.gl-geotiff#159` lists follow-ups from debugging progressive (LOD) loading on the Nepal Copernicus 30m DEM (EPSG:3857, zoom 4–12, `NoData: None`). Item #1 (gate released too early) is fixed by commit `58bea83`, but that commit exists **only** on `feature/fix-progressive-loading-overview` — it is not on `dev` or `master` and has no PR.

- Branch from `dev` (currently checked out, clean). Do not build on the feature branch; cherry-pick its fix instead (Task 0).
- Files: `geoimage/src/layers/CogTerrainLayer.ts`, `geoimage/src/core/CogTiles.ts`, `geoimage/src/core/lib/TileReader.ts`, `geoimage/src/core/lib/TileCacheManager.ts`. Line numbers below refer to `dev` before the cherry-pick; anchor on function names.
- deck.gl 9.3 behavior checked in `node_modules/@deck.gl/geo-layers/dist/tileset-2d/`:
  - `getTileIndices` clamps the tile zoom to `[minZoom, maxZoom]`, so a gate of `minZoom = maxZoom = state.minZoom` selects min-zoom tiles at any viewport zoom.
  - `extent` (`[minLng, minLat, maxLng, maxLat]`): tiles fully outside are never selected (`OSMNode.insideBounds`); edge tiles that partly overlap still load. `CogBitmapLayer` already passes `extent: cogTiles.getBoundsAsLatLon()` (`CogBitmapLayer.ts:325`).
  - `onViewportLoad(selectedTiles)` fires whenever the tileset becomes loaded, including with an empty list. `getTileData` resolving `null` marks the tile as loaded with nothing to render; errored tiles also count as loaded.

## Decisions

| # | Item | Decision |
|---|------|----------|
| 1 | Gate released on first tile | Cherry-pick `58bea83` (and its doc commit `df3584e`). The four files above are identical between that commit's parent and `dev`, so it applies cleanly. |
| 2 | Out-of-extent tiles render as flat planes | Both fixes: derive the TileLayer `extent` from the COG bbox (user `extent` wins), and make empty reads return `null` instead of a zero-filled raster on every path. |
| 3 | Gate hangs on a stalled request | Watchdog: fires when no overview tile completes for `progressiveLoadingTimeoutMs` (default 5000) while gated. Re-armed on every overview tile load, so a slow but progressing load does not trip it. |
| 4 | `elevationData` change keeps the old COG | Without a `cogTiles` prop: re-run `init()` for the new URL. With `cogTiles`: the instance controls the dataset; log a warning and ignore the change. |
| 5 | zRange underestimated during the gate | Out of scope; see below. |
| 6 | Overzoom capped at 4 levels | The cap is intentional (`.plan/2026-07-18-extend-terrain-max-zoom.md`, "Cap" section). Keep it, name it, and clamp the layer so nobody can request tiles beyond it. |
| 7 | `GLOBAL_MULTI_BAND_CACHE` unbounded | Bound it with the same LRU pattern `TileCacheManager` uses: 32 tiles × number of bands. |
| 8 | `maxZoom` prop bypasses the gate | Apply the gate clamp after honoring `maxZoom`: while gated, tile max zoom is the DEM min zoom; after release it is `maxZoom ?? native max`. |

## Tasks

### 0. Branch and fix #1
- `git switch -c fix/terrain-tile-pipeline dev`
- `git cherry-pick 58bea83 df3584e`. If it conflicts, re-apply by hand: release the gate in `onViewportLoad` when `tiles.length > 0 && tiles.every((tile) => tile.index.z === this.state.minZoom)`, and make `onTileLoad` a pass-through.

### 1. `CogTiles.ts` and `TileCacheManager.ts` — empty reads and cache bound (#2, #7)
- `getTileFromImage`: return `null` instead of `[createEmptyTile(FETCH_SIZE)]` when `readWidth <= 0 || readHeight <= 0` (L354–357). Return type becomes `Promise<TypedArray[][] | null>`. This is a public method, so note the widened type in the PR.
- `getTerrainTile` pipeline (after L577): `if (!tileData) { this.cache.deleteTileResult(cacheKey); return null; }` — same convention as the all-NoData branch (L660–664).
- `getGlazeTile` (L722): inside the mask promise, return `null` for an empty read; after `await maskPromise`, return `null` when the mask is `null`.
- `getBitmapTile` (L756–764): drop the `Promise<TypedArray[]>` cast; after the await, return `null` for an empty read.
- `TileCacheManager`: widen `rasterCache` to `Promise<TypedArray[] | null>` and `reliefMaskCache` to `Promise<Uint8ClampedArray | null>` (getters and setters).
- `getTileAllBands` already returns `[]` for no overlap; leave it. The `cacheAllBands` branch then falls through to the normal fetch, so nothing is cached for empty tiles.
- Delete `TileReader.createEmptyTile` (`TileReader.ts:15–27`); it has no other caller.
- Bound `GLOBAL_MULTI_BAND_CACHE` (L23): add a get helper (on hit, delete and re-set to refresh recency) and a set helper (insert, then evict the oldest key while `size > 32 * numBands`, with `numBands` from `getNumChannels()`). Use them at L506–530. Keep the existing pruning on URL change.

### 2. `CogTerrainLayer.ts` — extent, gate, zoom clamp (#2, #8, #6)
- Add `extent` to state and a private `applyCogState(cogTiles)` that sets `initialized: true`, `minZoom`, `maxZoom`, and `extent: cogTiles.getBoundsAsLatLon()`. Call it from `init()`, from the pre-initialized branch of `initializeState`, and after a `cogTiles` swap.
- `renderLayers` (L585–643):
  - `zoomOverride` set: unchanged (`minZoom = maxZoom = zoomOverride`).
  - Otherwise: `minZoom = state.minZoom`; `maxZoom = Math.min(props.maxZoom ?? state.maxZoom, state.maxZoom + MAX_OVERZOOM_LEVELS)`; if gated, `maxZoom = minZoom`.
  - Pass `extent: this.props.extent ?? this.state.extent`.
- `isGateActive()`: `enableProgressiveLoading && !state.overviewLoaded && zoomOverride === undefined`.
- Watchdog (#3): private `overviewWatchdogId`, `armOverviewWatchdog()` and `clearOverviewWatchdog()`.
  - Arm at the start of `getTiledTerrainData` and in the `onTileLoad` wrapper, only when `isGateActive()`.
  - On fire: clear the id and, if still gated, `setState({ overviewLoaded: true })`.
  - Clear when `onViewportLoad` releases the gate, on every dataset change, and in `_finalize`.
  - New prop `progressiveLoadingTimeoutMs?: number` (default via `?? 5000`).
- `getTileData` resolving `null` is already handled: `renderSubLayers` returns `null` for empty data.

### 3. `CogTerrainLayer.ts` / `CogTiles.ts` — dataset changes (#4)
- Replace the swap logic at the end of `updateState` (L348–360):
  - `cogTiles` prop swapped: set `terrainCogTiles`, reset `overviewLoaded`, clear the watchdog. If the new instance has `.cog`, call `applyCogState`; otherwise set `initialized: false` and call `init()`.
  - `elevationData` changed, no `cogTiles` prop: set `initialized: false`, reset `overviewLoaded`, clear the watchdog, call `init()`. The layer renders nothing until the new COG header is loaded.
  - `elevationData` changed with a `cogTiles` prop: warn through deck.gl `log` (same call style as the existing `log.removed(...)()`) and do nothing else.
- `init()`: keep a sequence counter. Capture `state.terrainCogTiles` before the await, and only call `applyCogState` if the sequence is still current.
- `getTiledTerrainData`: return `null` when `state.terrainCogTiles.cog` is missing, so tiles requested during a re-init stay empty instead of throwing.
- `CogTiles.initializeCog` (L79–115): handle a URL change while an init is in flight. Record the URL being initialized and a sequence number; reuse the in-flight promise only when the URL matches, and let a superseded init return without writing state or clearing the newer promise.
- JSDoc: `elevationData` initializes the layer-owned `CogTiles`, and is ignored for data once a `cogTiles` prop is set; `cogTiles` may be pre-initialized or not.

### 4. Overzoom (#6)
- In `CogTiles.ts`, export `MAX_OVERZOOM_LEVELS = 4` and use it in `getScaledTileSize` (L277) instead of the literal. Add a short comment on why the floor is 16 px.
- Import it in the layer for the clamp in Task 2, and document the effective maximum in the `maxZoom` JSDoc.

## Why these choices

- **#2, both fixes.** `extent` stops deck.gl from selecting tiles outside the COG. The `null` return covers the remaining paths (glaze, bitmap, multi-band) and tiles that only touch the bbox by a sub-pixel sliver.
- **#3, re-arming watchdog.** A plain timer from init would release the gate on any network slower than the timeout, which is exactly when the overview-first stage matters. Re-arming on each tile load separates a stall from a slow load.
- **#4, no re-init of a supplied `cogTiles`.** The instance may be shared with other layers; changing its dataset from inside this layer would surprise the parent. The warning makes the contract visible without breaking existing apps.
- **#6, clamp.** Beyond native max + 4, `getTileFromImage` still reads a 17-pixel window while the tile covers fewer than 16 source pixels, so the mesh is stretched across a footprint larger than the tile. Clamping the layer avoids that. This is derived from the window math and has not been reproduced at runtime; confirm it during validation.
- **#7, 32 × bands.** With one band this matches the 32-entry default of `TileCacheManager`'s tile-result cache; with more bands it keeps all bands of the same number of tiles cached, which is what band switching needs.

## Risks

- Auto `extent` makes terrain render at the DEM's min zoom when the viewport is zoomed out below it. Without `extent`, deck.gl rendered nothing there. This matches `CogBitmapLayer`, but it is a visible change.
- Returning `null` widens the type of the public `getTileFromImage`.
- A dataset switch without `cogTiles` now blanks the layer for the duration of the COG header load. Previously it silently kept the old terrain.
- If the watchdog fires on a genuinely slow network, detail tiles are requested before the overview is visible. This is the behavior before fix #1, and the timeout is configurable.

## Validation

- From the repo root: `yarn lint` and `yarn rollup`. The repo has no test script.
- `/cog-terrain-layer-example` with the Nepal DEM: no flat plane east of the DEM (the zoom-4 tile `x:12` is no longer requested); the overview renders before detail tiles.
- Block a range request after the header load: the gate releases after about 5 s and detail tiles are requested.
- Set `maxZoom: 16`: during the gate only zoom-4 requests appear; after release, zoom-12. Set it to native + 5: terrain tiles stop at native + 4, with no stretched geometry along tile seams.
- Change `elevationData` at runtime without `cogTiles`: the new dataset renders with its own extent and zoom range. Change it twice in quick succession: the last URL wins.
- `CogTerrainGlazeExample`, `CogBitmapLayerExample`, `CogMultibandExample`: edge tiles unchanged, no tile errors for tiles outside the COG.
- `CogTransitionExample` (supplied `cogTiles`, `zoomOverride` toggled between 2D and 3D): no regression.

## Out of scope

- **#5 zRange during the gate.** The range comes from overview meshes and corrects itself because `onViewportLoad` only ever expands it. A padded initial range would have to shrink again once detail arrives, which needs a second zRange state and a product decision on the padding. Leave the item open on the issue.
- Finer overzoom beyond the cap. `geotiff` 3 supports resampled reads (`readRasters` with `width`, `height`, `resampleMethod`), which would allow correct finer tiles.
- Kernel cell size at overzoom: `cellSizeMeters` uses the tile-grid pixel size, not the source resolution, so slope and hillshade are likely exaggerated when zoomed past the native maximum.

## Commits

One commit per item, using the repo's conventional-commit style (for example `fix(terrain): …`). Commit the #1 cherry-picks first.
