# Plan: Support loading one band from a multiband COG (issue #170)

## Goal

Make `@gisatcz/deckgl-geolib` (`geoimage`) fetch **only the requested band** from a multiband COG when the COG is **band-interleaved** (`PlanarConfiguration=2`), instead of downloading/decoding all bands and selecting one after decode. Keep pixel-interleaved multiband working, add a "fetch all bands, instant switching" opt-in for bitmap and terrain, and prove the savings.

Scope: **library only** (`geoimage`). COG regeneration (`INTERLEAVE=BAND`) and downstream-app changes are follow-ups, **out of scope**.

> **Note for the implementer:** code locations below are given by **symbol name, not line number**. `CogTiles.ts`, `TileCacheManager.ts`, `TileReader.ts`, `CogTerrainLayer.ts` and `CogTerrainLayerExample.tsx` had uncommitted edits while this plan was written, and line numbers shifted during planning. Re-read each file before editing it.

## Current situation (verified against code)

- `CogTiles.getTileFromImage` reads with `readRasters({ window })` (partial-overlap case) or `readRasters({ window, interleave: true })` (aligned case); `getTileAllBands` uses `readRasters({ window })`. **`samples` is never passed**, so every tile read fetches and decodes all bands.
- Tiled `CogBitmapLayer` renders through `CogTiles.getBitmapTile` → `GeoImage.getMap` → **`TerrainGenerator.generate`**, which builds the texture itself and calls `BitmapGenerator.generate` with already-normalized single-band options. `BitmapGenerator.generate` reads `numOfChannels` from options only on the non-tiled `GeoImage.getBitmap` path.
- `planarConfig` is stored in options during `initializeCog` but never used.
- `cacheAllBands` (default `false`) is implemented for **terrain only**: `getTerrainTile` → `getTileAllBands` → `GLOBAL_MULTI_BAND_CACHE`, keyed `url_z_x_y_meshMaxError_skipTexture_band_N`, bounded to 32 tiles × band count. Bitmap has no all-bands path; its raster cache key is `z/x/y` and the cache holds 64 entries.
- Both layers already reload tiles on band change: `CogBitmapLayer` and `CogTerrainLayer` include `useChannel` in `updateTriggers.getTileData`, and deck.gl treats that as a data change. `CogTerrainLayer.updateState` additionally clears the terrain tile-result cache on channel change.
- `cacheAllBands` is documented for terrain in `geoimage/docs/api-reference.md`, `animation-guide.md` and `library-architecture.md`. Parts of that text are outdated (see Documentation).

## Verified behaviour of geotiff.js 3.0.5 (read from `dist-module/geotiffimage.js`, `source/blockedsource.js`)

- `readRasters` defaults `samples` to **all** sample indices. An index ≥ `SamplesPerPixel` rejects with `RangeError: Invalid sample index`.
- With `PlanarConfiguration=2`, `_readRaster` calls `getTileOrStrip` **only for the requested samples**; the tile index is `sample * tilesPerRow * tilesPerCol + y * tilesPerRow + x`, so only that band's chunk offset is fetched and decoded. There is no decompress-then-slice.
- `interleave: true` with `samples:[i]` returns one typed array of length `width × height`. Without `interleave`, `readRasters` returns one array per requested sample.
- `BlockedSource.fetch` downloads whole aligned blocks (`blockSize`, 65536 by default; set by `CogTiles.initializeCog` from `GeoImageOptions.blockSize`). Consecutive blocks are combined into one request. Block cache holds 100 blocks (about 6.4 MB).
- Consequence: an isolated tile costs at least one 64 KB block even if its band chunk is smaller. The ≈50× figure applies to contiguous tiles; a single tile saves less. Measure **bytes**, not request counts.
- **Not verified:** how geotiff.js loads `TileOffsets`/`TileByteCounts` for band-interleaved files. These arrays have `bands × tiles` entries (about 245,000 for the 153-band product), so the first read of each overview may be costly. Check the size of that request in the network panel on the regenerated Daily file.

## Design decisions

1. Single-band reading is **automatic** from `useChannel` (1-based). No caller change.
2. Fetch strategy is derived from the layout: BAND → `samples:[useChannel - 1]`; PIXEL → all samples, as today.
3. `cacheAllBands` is the single user-facing flag and means **retention**: `false` keeps the minimum; `true` fetches all bands once per tile and retains them. It must work for both layouts and both layer types.
4. Raster cache key: band-aware in BAND lazy mode; band-agnostic otherwise, so PIXEL band switching does not refetch the same chunk.
5. When `useChannel` is `null`, do **not** restrict `samples`. Reading `[0,1,2]` would throw on 1- and 2-band files, and files with more than 4 bands already render blank in that case. `ExtraSamples` is not needed.
6. BAND files are handled silently; log with `console.debug` only if the returned sample count is unexpected.
7. Ship the library first; regeneration happens afterwards.
8. The sample list must be computed **synchronously together with the cache key** and passed down as an argument. Code must not read `options.useChannel` after an `await`, because both layers mutate that field in place and a band change mid-fetch would store the wrong band under another band's key.
9. In every consumer, the sample stride and start offset are derived from **the buffer length**, not from `options.numOfChannels`. `numOfChannels` keeps meaning "bands in the file" and is used only to validate `useChannel`.
10. Bitmap `cacheAllBands` retains **decoded raw data, one entry per tile and band**. Colouring runs again on every render, so changes to colour options take effect. Lazy mode and all-bands mode then render through the same single-band path for both layouts. Terrain keeps retaining one mesh per band, as today.
11. In all-bands mode the bitmap store is bounded like the terrain cache: **32 tiles × band count** entries. Lazy mode keeps the existing entry limit.
12. The memory cost of `cacheAllBands` is accepted and must be documented with a formula and worked examples (see Documentation).
13. Terrain mesh cache keys include the band whenever `useChannel` is set, in **both** layouts, and `CogTerrainLayer` no longer clears the mesh cache when the band changes. A mesh is then only ever returned for the band it was built from. The cache keeps its current limit of 32 meshes.

## PR breakdown

### PR1 — Reader core: layout-aware `samples` and correct consumers

Files: `geoimage/src/core/CogTiles.ts`, `geoimage/src/core/lib/TerrainGenerator.ts`, `geoimage/src/core/lib/BitmapGenerator.ts`.

1. Add one internal helper that takes a `GeoTIFFImage` and a resolved channel index and returns the `readRasters` options. Use `image.planarConfiguration` for each image read, not the cached option.
2. Make `getTileFromImage` accept the resolved sample list as a parameter and use it in both read cases. Keep the output shape: one array inside `rasters`.
3. Fix every consumer that assumes the buffer has one sample per band of the file. Each of these currently fails **silently** with a single-band buffer (shifted rows, sparse sampling or a blank tile):
   - `getTileFromImage`, partial-overlap case: allocate and write with the number of samples actually read.
   - `getTerrainTile`, all-noData scan: stride and start index from the buffer.
   - `TerrainGenerator.computeTerrainData`: start at offset 0 when the buffer has one sample per pixel.
   - `TerrainGenerator.generate`, non-kernel texture build: drop the `+ channelIndex` offset for single-sample buffers.
   - `TerrainGenerator.preserveNoDataForKernel`: same.
   - `BitmapGenerator.generate`: derive the stride from the buffer; keep validating `useChannel` against the file's band count.

Validation:
- Spy source on a BAND fixture: `readRasters` receives `samples:[i]`, and only that band's blocks are requested. Report bytes fetched per tile.
- PIXEL fixture: no `samples`, all bands read.
- **Pixel-equality tests**: for a BAND fixture and the same data in PIXEL layout, assert the elevation grid and the texture raster are identical for band 1, a middle band and the last band, including a tile at the image edge (partial overlap).

### PR2 — Bitmap `cacheAllBands` and band-aware raster keys

Files: `geoimage/src/core/CogTiles.ts`, `geoimage/src/core/lib/TileCacheManager.ts`, `geoimage/src/layers/CogBitmapLayer.ts`, docs listed under Documentation.

1. Band-aware raster key in BAND lazy mode, following decision 4.
2. Bitmap all-bands path (decision 10). On first access to a tile, read every band once with a single non-interleaved read, which returns one array per band in both layouts. Pad partial-overlap tiles per band, as the partial-overlap case does today. Store one entry per band, keyed by tile and band. Render the requested band from its entry.
3. If the all-bands read fails for a tile, fall back to the single-band read for that tile.
4. Bound the store as in decision 11.
5. Generator input contract: either the interleaved all-band buffer (PIXEL lazy mode only) or a single-band array (every other case). Rule 9 makes all consumers accept both.
6. Check that a change to the `cacheAllBands` prop reaches the `CogTiles` options in both layers. `CogAnimationExample` toggles this option at runtime.

Validation:
- PIXEL lazy: one download per tile across band switches.
- PIXEL `cacheAllBands`: no download after warm-up when switching bands.
- BAND lazy: each switch fetches only the new band.
- BAND `cacheAllBands`: no fetch after warm-up.
- Retained entries never exceed the bound.
- With `cacheAllBands: true`, changing the colour scale recolours already loaded tiles correctly.

### PR3 — Terrain parity, validation and example

Files: `geoimage/src/core/CogTiles.ts`, `geoimage/src/core/lib/TileCacheManager.ts`, `geoimage/src/layers/CogTerrainLayer.ts`, `example/src/examples/*`.

1. Terrain single-band read uses the same helper when `cacheAllBands` is `false`.
2. Terrain mesh keys include the band in both layouts (decision 13). The key and the sample list must use the same synchronously resolved channel (decision 8).
3. Remove the mesh-cache clear from the `useChannel` branch of `CogTerrainLayer.updateState`. Keep the clears for changes to `meshMaxError`, kernel options and `skipTexture`.
4. Validation for terrain in lazy mode, in both layouts: switch band A → B → A and assert that the mesh for A is reused (no second read or tessellation) and that each band shows its own elevations.
5. Tests for BAND versus PIXEL on both layer types, including bytes fetched.
6. Example page on the regenerated Trnová COG: visual match with the old full read, plus a network-panel byte comparison.
7. `CogAnimationExample` stays smooth on a BAND COG.

### Documentation

Files:
- `geoimage/docs/api-reference.md`: the `cacheAllBands` row.
- `geoimage/docs/animation-guide.md`: memory, network timing and troubleshooting sections.
- `geoimage/docs/library-architecture.md`: "Multi-Band Caching Flow".
- `geoimage/src/core/types.ts`: the comment on `cacheAllBands`.

Content:
- `cacheAllBands` now works for bitmap and terrain layers, with both layouts.
- What is retained: bitmap keeps raw band data per tile and band; terrain keeps one mesh per band.
- **Memory cost** (decision 12). Give the formula: retained tiles × bands × tile width × tile height × bytes per sample of the file's data type. State the 32-tile limit.
- Worked examples to include:
  - 30 bands, Int16, 12 tiles: about 45 MB.
  - 153 bands, Float32, at the 32-tile limit: about 1.2 GB. Do not use `cacheAllBands` for this product; use lazy mode.
- Memory in lazy mode: one band per tile for PIXEL, one entry per tile and band visited for BAND.
- Fix outdated statements: "all bands in a single HTTP request" (a BAND file needs one chunk per band), and the troubleshooting entry that says the cache has "no automatic cleanup" (the terrain cache is bounded).
- Release notes must mention the behaviour change in Risks.

## Risks

- All PR1 consumer bugs are silent. Tests must compare pixels.
- Band changes during an in-flight fetch (decision 8).
- Old-band work is not cancelled on switch. With band-aware keys, fast scrubbing starts one small fetch per band per tile. On terrain in lazy mode, tessellation of the previous band now runs to completion and is cached, where the cache clear used to abort it.
- `GLOBAL_MULTI_BAND_CACHE` keys do not include style options. That is acceptable for terrain meshes with fixed styling. Bitmap avoids the problem by retaining raw data (decision 10).
- Behaviour change for callers that relied on one cached tile holding every band: they must set `cacheAllBands: true`.

## Known limitations

- Band switching must use `useChannel`. Changing only `useChannelIndex` does not reload tiles in either layer. This is existing behaviour.

## Out of scope

- Regenerating the 5 multiband COGs with `INTERLEAVE=BAND`.
- Downstream app: datasource band metadata, band-to-period mapping, availability model.
- Release and version bump.

## Open questions

None.
