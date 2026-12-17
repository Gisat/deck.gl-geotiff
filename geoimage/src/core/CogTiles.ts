import { fromUrl, GeoTIFF, type GeoTIFFImage, type BlockedSourceOptions } from 'geotiff';

// Bitmap styling
import GeoImage from './GeoImage';
import { GeoImageOptions, TileResult, TypedArray } from './types';
import { ReliefCompositor } from './lib/ReliefCompositor';
import { getGlobalTerrainWorkerPool } from '../workers/TerrainWorkerPool';

export type Bounds = [minX: number, minY: number, maxX: number, maxY: number];

import { EARTH_CIRCUMFERENCE, webMercatorOrigin, calculateZoomRange, calculateBoundsAsLatLon } from '../utils/geo';
import { getDataTypeFromTags, getNoDataValue } from '../utils/tiffUtils';
import { buildCogZoomResolutionLookup, calculateDynamicMeshMaxError as lodCalculateDynamicMeshMaxError, getImageIndexForZoomLevel as lodGetImageIndexForZoomLevel } from '../utils/lod';
import TileCacheManager from './lib/TileCacheManager';
import TileReader from './lib/TileReader';
import { isF32NoData } from './lib/numberUtils';

// ── Global Multi-Band Cache ──
// Survives across CogTiles instance recreations (e.g., during React re-renders).
// Keyed by ${url}_${z}_${x}_${y}_${meshMaxError}_${skipTextureFlag}_band_${channel}
// to account for dataset changes, tessellation options, and rendering modes.
// Maps to pre-computed terrain meshes (same structure as single-band cache).
const GLOBAL_MULTI_BAND_CACHE = new Map<string, TileResult>();

// Bound the global multi-band cache the same way TileCacheManager bounds its tile-result
// cache: keep 32 tiles' worth of meshes, multiplied by the number of bands so that
// switching channels still hits the cache. On hit we refresh recency (delete + re-set).
const GLOBAL_MULTI_BAND_CACHE_TILES = 32;

// Delimiter between a cache key's URL and its tile identifiers. It is a NUL byte so it
// cannot occur in a URL, which lets clearUrlScopedState match a URL exactly instead of by
// prefix (e.g. ".../dem.tif" must not purge ".../dem.tif.v2").
const MULTI_BAND_CACHE_KEY_DELIMITER = '\u0000';

function buildMultiBandCacheKey(url: string, rest: string): string {
  return `${url}${MULTI_BAND_CACHE_KEY_DELIMITER}${rest}`;
}

function multiBandCacheGet(key: string): TileResult | undefined {
  const entry = GLOBAL_MULTI_BAND_CACHE.get(key);
  if (!entry) return undefined;
  GLOBAL_MULTI_BAND_CACHE.delete(key);
  GLOBAL_MULTI_BAND_CACHE.set(key, entry);
  return entry;
}

/**
 * Resolves the `samples` argument for `readRasters` from a 0-based channel index.
 * Only band-interleaved files (PlanarConfiguration=2) can fetch one band's chunks
 * independently; pixel-interleaved files must read the whole pixel (all samples).
 * Returns `undefined` (geotiff.js default: all samples) when no channel is selected
 * or the index is out of range.
 */
function resolveReadSamples(image: GeoTIFFImage, channelIndex: number | null | undefined): number[] | undefined {
  if (channelIndex == null) return undefined;
  const numSamples = image.getSamplesPerPixel();
  if (channelIndex < 0 || channelIndex >= numSamples) return undefined;
  if (image.planarConfiguration !== 2) return undefined;
  return [channelIndex];
}

function multiBandCacheSet(key: string, value: TileResult, numBands: number): void {
  GLOBAL_MULTI_BAND_CACHE.set(key, value);
  const maxSize = GLOBAL_MULTI_BAND_CACHE_TILES * Math.max(1, numBands);
  while (GLOBAL_MULTI_BAND_CACHE.size > maxSize) {
    const oldestKey = GLOBAL_MULTI_BAND_CACHE.keys().next().value as string | undefined;
    if (oldestKey === undefined) break;
    GLOBAL_MULTI_BAND_CACHE.delete(oldestKey);
  }
}

/**
 * Maximum number of zoom levels a tile may be overzoomed beyond the resolution of its
 * source overview. Beyond this, a tile covers fewer than 16 source pixels, so the mesh
 * is stretched across a footprint larger than the tile.
 */
export const MAX_OVERZOOM_LEVELS = 4;

const CogTilesGeoImageOptionsDefaults = {
  blurredTexture: true,
  // When true, log per-tile per-band min/max values for debugging (disabled by default)
  debugTileStats: false,
};

class CogTiles {
  cog?: GeoTIFF;

  cogZoomLookup: number[] = [];
  cogResolutionLookup: number[] = [];
  cogMeshMaxErrorLookup: number[] = [];

  cogOrigin: number[] = [0, 0];

  zoomRange: number[] = [0, 0];

  tileSize: number = 256;

  bounds: [number, number, number, number] = [0, 0, 0, 0];

  bandDescriptions: string[] = [];

  geo: GeoImage = new GeoImage();
  options: GeoImageOptions;

  // TileResult cache — keyed by z/x/y/meshMaxError.
  // Each entry owns an AbortController and a caller reference count.
  // The pipeline is aborted only when ALL callers have cancelled (ref-count → 0),
  // so concurrent deck.gl requests for the same tile share one in-flight fetch/tessellation
  // and individual tile cancellations (e.g. from panning) do not poison other callers.
  // Once the promise settles (resolved or rejected), controller/callerCount are irrelevant;
  // future cache hits just await the already-resolved promise directly.
  private cache = new TileCacheManager();
  private tileReader?: TileReader;
  private workerPool?: any; // TerrainWorkerPool (for terrain tiles)

  // Bitmap cacheAllBands store: decoded raw data per tile and band so band switches never
  // refetch. Bounded to BITMAP_ALL_BANDS_CACHE_TILES × band count, like the terrain mesh cache.
  private bitmapBandCache = new Map<string, TypedArray>();
  // In-flight all-bands reads, deduped per tile.
  private bitmapAllBandsInFlight = new Map<string, Promise<void>>();
  private static readonly BITMAP_ALL_BANDS_CACHE_TILES = 32;

  // Store initialization promise to prevent concurrent duplicate initializations
  private initializePromise?: Promise<void>;

  // URL that initializePromise is currently initializing (may differ from lastInitializedUrl,
  // which only reflects a completed init). Used to detect a URL change mid-init.
  private initializingUrl?: string;

  // Monotonic sequence to let a superseded init return without writing state or
  // clearing a newer in-flight promise.
  private initSequence = 0;

  // Track the last successfully initialized URL to detect URL changes
  private lastInitializedUrl?: string;

  constructor(options: GeoImageOptions) {
    this.options = { ...CogTilesGeoImageOptionsDefaults, ...options };

    // Get reference to global worker pool for terrain tiles
    // Do NOT create a new pool per instance — reuse the singleton
    // Skip if disableWorkerPool is true (e.g., for smooth animation during rapid band changes)
    if (options.type === 'terrain' && typeof Worker !== 'undefined' && !options.disableWorkerPool) {
      this.workerPool = getGlobalTerrainWorkerPool();
    }
  }

  async initializeCog(url: string) {
    // Reuse an in-flight init only when it targets the same URL.
    if (this.initializePromise && this.initializingUrl === url) {
      return this.initializePromise;
    }

    // Fully reset COG-derived state when the URL changes so the instance can be
    // safely reinitialized against a different source.
    if (this.lastInitializedUrl !== undefined && this.lastInitializedUrl !== url) {
      this.clearUrlScopedState();
    }

    // Also reset when a different URL is mid-init: the newer init supersedes it.
    if (this.initializingUrl !== undefined && this.initializingUrl !== url) {
      this.clearUrlScopedState();
    }

    // If COG already loaded and URL matches, return the existing promise
    if (this.cog && this.lastInitializedUrl === url) {
      return this.initializePromise ?? Promise.resolve();
    }

    const sequence = ++this.initSequence;
    this.initializingUrl = url;

    this.initializePromise = (async () => {
      try {
        // fromUrl's type declaration only exposes RemoteSourceOptions, but the implementation
        // also accepts BlockedSourceOptions (forwarded to makeFetchSource internally).
        // Explicitly enabling BlockedSource restores the block-level LRU cache that was
        // accidentally active in geotiff 3.0.3 (due to a null vs undefined bug there).
        // blockSize defaults to 65536 (64KB) and can be tuned via GeoImageOptions.
        const blockSize = this.options.blockSize ?? 65536;
        const cog = await (fromUrl as any)(url, { blockSize } as BlockedSourceOptions);
        const imagePromise = cog.getImage();
        const image = await imagePromise;
        const fileDirectory = image.fileDirectory;

        // Read everything this init needs before touching shared state. A superseded init
        // must not write the image cache or COG fields, otherwise a slower older init can
        // clobber the newer init's dataset (see the single guard below).
        const format = this.options.format ?? await getDataTypeFromTags(fileDirectory) as GeoImageOptions['format'];
        const numOfChannels = fileDirectory.getValue('SamplesPerPixel');
        const planarConfig = fileDirectory.getValue('PlanarConfiguration');

        // Load per-band descriptions from GDAL_METADATA tag
        const numBands = numOfChannels ?? 1;
        const descriptions: string[] = Array(numBands).fill('');

        if (fileDirectory.hasTag('GDAL_METADATA')) {
          const gdalMetadataStr = await fileDirectory.loadValue('GDAL_METADATA');
          // Parse XML GDAL metadata to extract per-band descriptions.
          // Regex is flexible with attribute order; GDAL generates items with name="DESCRIPTION"
          // before sample="N", but [^>]* allows other attributes to appear in any order.
          // Format: <Item name="DESCRIPTION" sample="0" role="description">20170101</Item>
          const bandDescRegex = /<Item[^>]*name="DESCRIPTION"[^>]*sample="(\d+)"[^>]*>([^<]*)<\/Item>/g;
          let match;
          while ((match = bandDescRegex.exec(gdalMetadataStr as string)) !== null) {
            const bandIdx = parseInt(match[1], 10);
            const desc = match[2];
            if (bandIdx < numBands) {
              descriptions[bandIdx] = desc;
            }
          }
          // Debug: Log if no descriptions were found in metadata
          if (descriptions.every(d => d === '')) {
            // eslint-disable-next-line no-console
            console.debug('[CogTiles] GDAL_METADATA present but no DESCRIPTION items found');
          }
        }

        const [cogZoomLookup, cogResolutionLookup] = await buildCogZoomResolutionLookup(cog);
        const imageCount = await cog.getImageCount();

        // Superseded by a newer init: stop without writing any shared state.
        if (sequence !== this.initSequence) return;

        this.cache.setImage(0, imagePromise);  // Cache base image (index 0) to avoid re-fetching during getTileFromImage

        this.cog = cog;
        this.cogOrigin = image.getOrigin();

        this.options.noDataValue ??= getNoDataValue(image);
        this.options.format = format;
        this.options.numOfChannels = numOfChannels;
        this.options.planarConfig = planarConfig;
        this.bandDescriptions = descriptions;
        this.cogZoomLookup = cogZoomLookup;
        this.cogResolutionLookup = cogResolutionLookup;

        // Only compute quantized meshMaxError lookup for terrain COGs
        if (this.options.type === 'terrain') {
          this.computeMeshMaxErrorLookup();
        }

        this.tileSize = image.getTileWidth();

        // 1. Validation: Ensure the image is tiled
        if (!this.tileSize || !image.getTileHeight()) {
          throw new Error(
            'GeoTIFF Error: The provided image is not tiled. '
            + 'Please use "rio cogeo create --web-optimized" to fix this.',
          );
        }

        this.zoomRange = calculateZoomRange(
          this.tileSize, image.getResolution()[0], imageCount
        );

        this.bounds = calculateBoundsAsLatLon(image.getBoundingBox());

        // Initialize TileReader with buffer utilities
        this.tileReader = new TileReader({
          options: this.options,
          tileSize: this.tileSize,
        });

        // Mark initialization complete for this URL (used to detect URL changes)
        this.lastInitializedUrl = url;
      } catch (error) {
        // Only a still-current init may reset shared state on failure.
        if (sequence === this.initSequence) {
          this.initializePromise = undefined;
          this.initializingUrl = undefined;
        }
        /* eslint-disable no-console */
        console.error(`[CogTiles] Failed to initialize COG from ${url}:`, error);
        throw error;
      }
    })();

    return this.initializePromise;
  }

  /**
   * Resets all COG-derived state and URL-scoped caches so the instance can be
   * reinitialized against a different source. Leaves the in-flight promise bookkeeping
   * to the caller.
   */
  private clearUrlScopedState(): void {
    this.cache.clearAll();
    this.clearBitmapBandCache();
    // Clear multi-band cache entries for the old URL to prevent stale data
    const oldUrl = this.lastInitializedUrl ?? this.initializingUrl;
    if (oldUrl !== undefined) {
      const prefix = `${oldUrl}${MULTI_BAND_CACHE_KEY_DELIMITER}`;
      const keysToDelete: string[] = [];
      GLOBAL_MULTI_BAND_CACHE.forEach((_, key) => {
        if (key.startsWith(prefix)) {
          keysToDelete.push(key);
        }
      });
      keysToDelete.forEach(key => GLOBAL_MULTI_BAND_CACHE.delete(key));
    }

    this.cog = undefined;
    this.cogOrigin = [0, 0];
    this.cogZoomLookup = [];
    this.cogResolutionLookup = [];
    this.cogMeshMaxErrorLookup = [];
    this.tileSize = 256;
    this.zoomRange = [0, 0];
    this.bounds = [0, 0, 0, 0];
    this.bandDescriptions = [];
    this.tileReader = undefined;
    this.initializePromise = undefined;
    this.initializingUrl = undefined;
    this.lastInitializedUrl = undefined;
  }

  getZoomRange() {
    return this.zoomRange;
  }

  getBoundsAsLatLon() {
    return this.bounds;
  }

  /**
   * Gets the number of channels/bands in the COG.
   * Returns the value from COG metadata, or 1 if not initialized.
   */
  getNumChannels(): number {
    return this.options.numOfChannels || 1;
  }

  /**
   * Returns per-band descriptions loaded from GDAL_METADATA during initialization.
   * Index is 0-based. Returns an empty string for bands without a description.
   */
  getBandDescriptions(): string[] {
    return this.bandDescriptions;
  }

  /**
    * Gets the auto meshMaxError for a given overview index.
    * Returns undefined if auto lookup has not been computed.
    */
  getMeshMaxErrorForImageIndex(imageIndex: number): number | undefined {
    return this.cogMeshMaxErrorLookup[imageIndex];
  }

  
  /**
   * Computes dynamic meshMaxError values for each overview based on COG resolution and zoom level.
   * Called only for terrain COGs after buildCogZoomResolutionLookup() completes.
   * Each overview's meshMaxError is calculated as: resolution * zoom-based multiplier, rounded to nearest integer.
   * Multiplier ranges from 3.0 at minZ (coarse meshes) to 0.5 at maxZ (fine meshes).
   */
  private computeMeshMaxErrorLookup(): void {
    const minZ = this.cogZoomLookup[this.cogZoomLookup.length - 1];
    const maxZ = this.cogZoomLookup[0];

    this.cogMeshMaxErrorLookup = this.cogResolutionLookup.map((resolution, idx) => {
      const zoom = this.cogZoomLookup[idx];
      return lodCalculateDynamicMeshMaxError(zoom, resolution, minZ, maxZ);
    });
  }

  /**
   * Determines the appropriate image index from the Cloud Optimized GeoTIFF (COG)
   * that best matches a given zoom level.
   *
   * This function utilizes precomputed lookup tables (`cogZoomLookup`) that map
   * each image index in the COG to its corresponding zoom level. It ensures that
   * the selected image index provides the closest resolution to the desired zoom level.
   *
   * @param {number} zoom - The target zoom level for which the image index is sought.
   * @returns {number} The index of the image in the COG that best matches the specified zoom level.
   */
  getImageIndexForZoomLevel(zoom: number): number {
    return lodGetImageIndexForZoomLevel(zoom, this.cogZoomLookup);
  }

  private getScaledTileSize(z: number): number {
    const imageIndex = this.getImageIndexForZoomLevel(z);
    const imageZoom = this.cogZoomLookup[imageIndex];
    const zoomDiff = Math.max(0, z - imageZoom);
    const clampedDiff = Math.min(zoomDiff, MAX_OVERZOOM_LEVELS);
    // The cap keeps the read window at >= tileSize >> 4 (16px for a 256px tile): beyond it the
    // tile covers fewer than 16 source pixels and the mesh is stretched past the tile footprint.
    return this.tileSize >> clampedDiff;
  }

  /**
   * Snapshot of the requested 0-based channel index. Callers capture this synchronously,
   * before any await, so a band change mid-fetch cannot redirect an in-flight read.
   * Returns null when every sample should be read (useChannel/useChannelIndex unset).
   */
  private resolveChannelIndex(): number | null {
    const index = this.options.useChannelIndex != null
      ? this.options.useChannelIndex
      : (this.options.useChannel != null ? this.options.useChannel - 1 : null);
    return index != null && index >= 0 ? index : null;
  }

  async getTileFromImage(tileX: number, tileY: number, zoom: number, fetchSize?: number, signal?: AbortSignal, channelIndex?: number | null): Promise<TypedArray[] | null> {
    // Create a fresh local AbortController for this specific fetch.
    // We do NOT pass `signal` directly to readRasters because deck.gl may reuse tile
    // objects whose signal is already aborted (same tile re-requested after viewport change).
    // An already-aborted signal passed to geotiff.js immediately cancels the fetch,
    // leaving the tile permanently empty. Instead, we only forward cancellation when
    // the signal fires WHILE the request is actually in flight.
    const controller = new AbortController();
    if (signal && !signal.aborted) {
      signal.addEventListener('abort', () => controller.abort(), { once: true });
    }
    const localSignal = controller.signal;

    try {
      const imageIndex = this.getImageIndexForZoomLevel(zoom);
      
      // Cache Promises to share in-flight requests across concurrent tiles at the same overview
      let imagePromise = this.cache.getImage(imageIndex);
      if (!imagePromise) {
        imagePromise = this.cog!.getImage(imageIndex);
        this.cache.setImage(imageIndex, imagePromise);
      }
      const targetImage = await imagePromise;
      // Resolve the sample list from the image itself: band-interleaved files can read
      // exactly one channel; pixel-interleaved files must read all samples of the pixel.
      const samples = resolveReadSamples(targetImage, channelIndex);

    // --- STEP 1: CALCULATE BOUNDS IN METERS ---

    // 2. Get COG Metadata (image = COG)
    const imageResolution = this.cogResolutionLookup[imageIndex];
    const imageHeight = targetImage.getHeight();
    const imageWidth = targetImage.getWidth();
    const [imgOriginX, imgOriginY] = this.cogOrigin;

    // 3. Define Web Mercator Constants
    // We use the class property tileSize (usually 256) as the ground truth for grid calculations
    const TILE_SIZE = this.tileSize;
    const ORIGIN_X = webMercatorOrigin[0];
    const ORIGIN_Y = webMercatorOrigin[1];

    // 4. Calculate Tile BBox in World Meters
    // This defines where the map expects the tile to be physically located
    const tileGridResolution = (EARTH_CIRCUMFERENCE / TILE_SIZE) / (2 ** zoom);

    const tileMinXMeters = ORIGIN_X + (tileX * TILE_SIZE * tileGridResolution);
    const tileMaxYMeters = ORIGIN_Y - (tileY * TILE_SIZE * tileGridResolution);
    // Note: We don't strictly need MaxX/MinY meters for the start calculation,
    // but they are useful if debugging the full meter footprint.

    // --- STEP 2: CONVERT TO PIXEL COORDINATES ---

    // 5. Calculate precise floating-point start position relative to the image
    const windowMinX = (tileMinXMeters - imgOriginX) / imageResolution;
    const windowMinY = (imgOriginY - tileMaxYMeters) / imageResolution;

    // 6. Snap to Integer Grid (The "Force 256" Fix)
    // We round the start position to align with the nearest pixel.
    const FETCH_SIZE = fetchSize || TILE_SIZE; // Default to 256 if not provided
    const startX = Math.round(windowMinX);
    const startY = Math.round(windowMinY);
    const endX = startX + FETCH_SIZE;
    const endY = startY + FETCH_SIZE;

    // --- STEP 3: CALCULATE INTERSECTION ---

    // 7. Clamp the read window to the actual image dimensions
    // This defines the "Safe" area we can actually read from the file.
    const validReadX = Math.max(0, startX);
    const validReadY = Math.max(0, startY);
    const validReadMaxX = Math.min(imageWidth, endX);
    const validReadMaxY = Math.min(imageHeight, endY);

    const readWidth = validReadMaxX - validReadX;
    const readHeight = validReadMaxY - validReadY;

    // CHECK: If no overlap, return null so the tile renders nothing
    // (a zero-filled raster would tessellate into a flat plane at elevation 0)
    if (readWidth <= 0 || readHeight <= 0) {
      return null;
    }

    // 8. Calculate Offsets (Padding)
    // "missingLeft" is how many blank pixels we need to insert before the image data starts.
    // Logic: If we wanted to read from -50 (startX), but clamped to 0 (validReadX),
    // we are missing the first 50 pixels.
    const missingLeft = validReadX - startX;
    const missingTop = validReadY - startY;
    const window = [validReadX, validReadY, validReadMaxX, validReadMaxY];

    // --- STEP 4: READ AND COMPOSITE ---

    // Case A: Partial Overlap (Padding or Cropping required)
    // If the tile is hanging off the edge, we need to manually reconstruct it.
    // We strictly compare against FETCH_SIZE because that is our target buffer dimension.
    if (missingLeft > 0 || missingTop > 0 || readWidth < FETCH_SIZE || readHeight < FETCH_SIZE) {
      // if the valid window is smaller than the tile size, it gets the image size width and height, thus validRasterData.width must be used as below
      const validRasterData = await targetImage.readRasters({ window, samples, signal: localSignal });
      // Allocate the destination with the number of samples actually read, not the file's
      // band count: a band-interleaved single-band read returns one sample per pixel.
      const numChannels = validRasterData.length || 1;

      // Initialize with a TypedArray of the full target size and correct data type
      const validImageData = this.tileReader!.createTileBuffer(this.options.format || 'Float32', FETCH_SIZE, numChannels);
      if (this.options.noDataValue !== undefined) {
        validImageData.fill(this.options.noDataValue);
      }

      // Place the valid pixel data into the tile buffer.
      for (let band = 0; band < validRasterData.length; band += 1) {
        // We must reset the buffer for each band, otherwise data from previous band persists in padding areas
        const tileBuffer = this.tileReader!.createTileBuffer(this.options.format || 'Float32', FETCH_SIZE);
        if (this.options.noDataValue !== undefined) {
          tileBuffer.fill(this.options.noDataValue);
        }

        for (let row = 0; row < readHeight; row += 1) {
          const destRow = missingTop + row;
          const destRowOffset = destRow * FETCH_SIZE;
          const srcRowOffset = row * (validRasterData as any).width;

          for (let col = 0; col < readWidth; col += 1) {
            // Compute the destination position in the tile buffer.
            const destCol = missingLeft + col;
            // Bounds Check: Ensure we don't write outside the allocated buffer
            if (destRow < FETCH_SIZE && destCol < FETCH_SIZE) {
              tileBuffer[destRowOffset + destCol] = validRasterData[band][srcRowOffset + col];
            } else {
              console.error(`[CogTiles] tile buffer bounds exceeded: destRow ${destRow}, destCol ${destCol}, FETCH_SIZE ${FETCH_SIZE}`);
            }
          }
        }
        for (let i = 0; i < tileBuffer.length; i += 1) {
          validImageData[i * numChannels + band] = tileBuffer[i];
        }
      }
      return [validImageData];
    }

    // Case B: Perfect Match (Optimization)
    // If the read window is exactly 256x256 and aligned, we can read directly interleaved.
    const tileData = await targetImage.readRasters({ window, interleave: true, samples, signal: localSignal });
    return [tileData];
  } catch (error) {
    // If it's a single-error AggregateError, unwrap to the inner error for clearer diagnostics
    if (error instanceof AggregateError && error.errors.length === 1) {
      const innerError = error.errors[0];
      
      // Check if the unwrapped error is an abort — if so, throw it as AbortError
      if (innerError instanceof DOMException && innerError.name === 'AbortError') {
        throw innerError;
      }
      if (innerError instanceof Error && innerError.message === 'Request was aborted') {
        throw new DOMException('Tile request aborted', 'AbortError');
      }
      
      // Unwrap single error for better diagnostics (throw the real error, not the wrapper)
      throw innerError;
    }

    // Handle regular abort cases
    const isAbortRelated = localSignal.aborted
      || (error instanceof DOMException && error.name === 'AbortError')
      || (error instanceof Error && error.message === 'Request was aborted');

    if (isAbortRelated) {
      throw new DOMException('Tile request aborted', 'AbortError');
    }

    // For multi-error AggregateError, check if ANY error is abort-related
    if (error instanceof AggregateError) {
      const hasAbort = error.errors.some(
        (e: any) => (e instanceof DOMException && e.name === 'AbortError') 
                  || (e instanceof Error && e.message === 'Request was aborted')
      );
      if (hasAbort) {
        throw new DOMException('Tile request aborted', 'AbortError');
      }
    }

    throw error;
  }
}

  async getTile(x: number, y: number, z: number, bounds?: Bounds, meshMaxError?: number, signal?: AbortSignal, skipTexture?: boolean): Promise<TileResult | null> {
    // cellSizeMeters is derived purely from tile coordinates — compute once for all paths
    const latRad = Math.atan(Math.sinh(Math.PI * (1 - 2 * (y + 0.5) / Math.pow(2, z))));
    const tileWidthMeters = (EARTH_CIRCUMFERENCE / Math.pow(2, z)) * Math.cos(latRad);
    const cellSizeMeters = tileWidthMeters / this.tileSize;

    const isTerrain = this.options.type === 'terrain';
    const isGlaze = this.options.type === 'image' && this.options.useReliefGlaze;

    // Resolve meshMaxError: if not provided or 0, use auto quantized value; otherwise use explicit value
    let resolvedMeshMaxError = meshMaxError;
    if (isTerrain && (!meshMaxError || meshMaxError === 0)) {
      const imageIndex = this.getImageIndexForZoomLevel(z);
      const autoMeshMaxError = this.getMeshMaxErrorForImageIndex(imageIndex);
      resolvedMeshMaxError = autoMeshMaxError ?? 4.0;
    } else {
      resolvedMeshMaxError = meshMaxError ?? 4.0;
    }

    if (isTerrain) {
      return this.getTerrainTile(x, y, z, bounds, resolvedMeshMaxError, cellSizeMeters, signal, skipTexture);
    }

    if (isGlaze) {
      return this.getGlazeTile(x, y, z, bounds, cellSizeMeters, meshMaxError, signal);
    }

    return this.getBitmapTile(x, y, z, bounds, cellSizeMeters, meshMaxError, signal);
  }

  private async getTerrainTile(x: number, y: number, z: number, bounds: Bounds | undefined, resolvedMeshMaxError: number, cellSizeMeters: number, signal?: AbortSignal, skipTexture?: boolean): Promise<TileResult | null> {
    const skipTextureFlag = skipTexture ?? this.options.skipTexture ?? false;
    // Capture the band synchronously so a channel change during the fetch cannot mix bands.
    const channelIndex = this.resolveChannelIndex();

    // ── Multi-Band Cache Check ──
    // If cacheAllBands is enabled, check if this tile+band combination is in the cache.
    // If so, return it instantly. If not, fetch all bands and populate the cache.
    if (this.options.cacheAllBands) {
      if (signal?.aborted) {
        return null; // Early exit if already aborted
      }

      const currentChannel = this.options.useChannel || 1; // 1-based
      // Cache key includes URL, meshMaxError, and skipTexture to account for dataset/option changes
      const multiBandCacheKey = buildMultiBandCacheKey(this.lastInitializedUrl as string, `${z}_${x}_${y}_${resolvedMeshMaxError}_${skipTextureFlag}_band_${currentChannel}`);

      // Check if this specific band is already cached
      const cached = multiBandCacheGet(multiBandCacheKey);
      if (cached) {
        return cached;
      }

      // Not in cache — fetch all bands for this tile and populate the cache
      try {
        // Pass NO signal to getTileAllBands to avoid early abortion
        // The tile lifecycle is managed by TileLayer, we want this fetch to complete
        const allBands = await this.getTileAllBands(x, y, z, resolvedMeshMaxError, undefined, bounds);
        
        // Only cache and return if we got valid data
        if (allBands && allBands.length > 0) {
          if (signal?.aborted) {
            return null; // Check abort after fetch completes
          }

          // Cache all bands (indexed by 1-based channel: band 1, band 2, ..., band N)
          const numBands = this.getNumChannels();
          allBands.forEach((bandResult, idx) => {
            const bandChannel = idx + 1; // Convert 0-based index to 1-based channel
            const cacheKey = buildMultiBandCacheKey(this.lastInitializedUrl as string, `${z}_${x}_${y}_${resolvedMeshMaxError}_${skipTextureFlag}_band_${bandChannel}`);
            multiBandCacheSet(cacheKey, bandResult, numBands);
          });

          // Return the requested band
          const requestedBandIndex = (currentChannel || 1) - 1; // Convert 1-based to 0-based
          if (requestedBandIndex < 0 || requestedBandIndex >= allBands.length) {
             
            console.error(`[CogTiles] Requested band index ${requestedBandIndex} out of range (0-${allBands.length - 1})`);
            return null;
          }
          return allBands[requestedBandIndex];
        }
        // If getTileAllBands returned empty, fall through to normal fetch
      } catch (error) {
        // If multi-band fetch fails, fall through to normal tile fetch
         
        console.warn('[CogTiles] Multi-band fetch failed, falling back to single-band:', error);
      }
    }

    // Band-aware key from the same synchronously captured channel used for the read, so a
    // mesh is only ever returned for the band it was tessellated from (both layouts).
    const cacheKey = this.cache.getTileResultCacheKey(x, y, z, resolvedMeshMaxError, skipTextureFlag, channelIndex);
    const existing = this.cache.getTileResult(cacheKey);

    if (existing) {
      if (existing.settled) {
        if (signal?.aborted) return null;
        return existing.promise;
      }
      existing.callerCount += 1;
      if (signal && !signal.aborted) {
        signal.addEventListener('abort', () => {
          existing.callerCount -= 1;
          if (existing.callerCount <= 0 && !existing.settled) {
            existing.controller.abort();
          }
        }, { once: true });
      }
      const result = await existing.promise;
      if (signal?.aborted) return null;
      return result;
    }

    const controller = new AbortController();

    const pipeline: Promise<TileResult | null> = (async () => {
      const isKernel = this.options.useSlope || this.options.useHillshade || this.options.useSwissRelief;
      const scaledTileSize = this.getScaledTileSize(z);
      const requiredSize = scaledTileSize + (isKernel ? 2 : 1);
      const tileData = await this.getTileFromImage(x, y, z, requiredSize, controller.signal, channelIndex);

      // Empty read (tile fully outside the COG): nothing to tessellate. Do not cache.
      if (!tileData) {
        this.cache.deleteTileResult(cacheKey);
        return null;
      }

      // === Step F: detect all-noData tiles before tessellation ===
      const raster = tileData[0];
      const noData = this.options.noDataValue;
      if (noData !== undefined && raster) {
        const checkStrategy = this.options.noDataCheck ?? 'full';

        const width = requiredSize;
        const height = requiredSize;

        // Derive the sample layout from the buffer we actually read: a band-interleaved
        // single-band read has stride 1, a pixel-interleaved read has one sample per band.
        // The requested channel is only an offset when the buffer really is interleaved.
        const numChannels = Math.max(1, Math.round((raster as any).length / (width * height)));
        const useChannelIndex = numChannels > 1 ? Math.min(channelIndex ?? 0, numChannels - 1) : 0;

        const isNoValue = (v: number) => isF32NoData(v, noData);

        let allNoData = true;

        if (checkStrategy === 'full') {
          // Full linear scan (safe)
          if (numChannels > 1) {
            for (let i = useChannelIndex; i < (raster as any).length; i += numChannels) {
              const v = (raster as any)[i];
              if (!isNoValue(v)) { allNoData = false; break; }
            }
          } else {
            for (let i = 0; i < (raster as any).length; i++) {
              const v = (raster as any)[i];
              if (!isNoValue(v)) { allNoData = false; break; }
            }
          }
        } else if (checkStrategy === 'border+center') {
          // Border scan: iterate over top/bottom rows and left/right cols
          const stepX = numChannels;
          // Top row
          for (let x = 0; x < width; x++) {
            const idx = x * stepX + useChannelIndex;
            const v = (raster as any)[idx];
            if (!isNoValue(v)) { allNoData = false; break; }
          }
          // Bottom row
          if (allNoData) {
            for (let x = 0; x < width; x++) {
              const idx = ((height - 1) * width + x) * stepX + useChannelIndex;
              const v = (raster as any)[idx];
              if (!isNoValue(v)) { allNoData = false; break; }
            }
          }
          // Left/Right cols
          if (allNoData) {
            for (let y = 1; y < height - 1; y++) {
              const leftIdx = (y * width) * stepX + useChannelIndex;
              const rightIdx = (y * width + (width - 1)) * stepX + useChannelIndex;
              const vl = (raster as any)[leftIdx];
              const vr = (raster as any)[rightIdx];
              if (!isNoValue(vl) || !isNoValue(vr)) { allNoData = false; break; }
            }
          }

          // Center probe + 4 quadrant probes
          if (allNoData) {
            const probes: [number, number][] = [
              [Math.floor(width / 2), Math.floor(height / 2)],
              [Math.floor(width / 4), Math.floor(height / 4)],
              [Math.floor((3 * width) / 4), Math.floor(height / 4)],
              [Math.floor(width / 4), Math.floor((3 * height) / 4)],
              [Math.floor((3 * width) / 4), Math.floor((3 * height) / 4)],
            ];
            for (const [px, py] of probes) {
              const idx = (py * width + px) * stepX + useChannelIndex;
              const v = (raster as any)[idx];
              if (!isNoValue(v)) { allNoData = false; break; }
            }
          }
        } else {
          // Unknown strategy — fallback to full
          for (let i = 0; i < (raster as any).length; i++) {
            const v = (raster as any)[i];
            if (!isNoValue(v)) { allNoData = false; break; }
          }
        }

        if (allNoData) {
          // Do not cache all-noData result; remove cache entry so future requests re-evaluate if COG/metadata changes.
          this.cache.deleteTileResult(cacheKey);
          return null;
        }
      }

      // Create generator options with skipTextureFlag applied (don't mutate shared this.options)
      const generatorOptions: GeoImageOptions = {
        ...this.options,
        skipTexture: skipTextureFlag,
      };

      return this.geo.getMap({
        rasters: [tileData[0]],
        width: requiredSize,
        height: requiredSize,
        bounds: bounds ?? [0, 0, 0, 0],
        cellSizeMeters,
      }, generatorOptions, resolvedMeshMaxError, this.workerPool, controller.signal);
    })();

    const entry = {
      promise: pipeline,
      controller,
      callerCount: 1,
      settled: false,
    };

    if (signal && !signal.aborted) {
      signal.addEventListener('abort', () => {
        entry.callerCount -= 1;
        if (entry.callerCount <= 0 && !entry.settled) {
          entry.controller.abort();
        }
      }, { once: true });
    }

    entry.promise = pipeline;
    this.cache.setTileResult(cacheKey, entry);

    try {
      const result = await pipeline;
      entry.settled = true;
      if (signal?.aborted) return null;
      return result;
    } catch (error) {
      entry.settled = true;
      this.cache.deleteTileResult(cacheKey);
      throw error;
    }
  }

  private async getGlazeTile(x: number, y: number, z: number, bounds: Bounds | undefined, cellSizeMeters: number, meshMaxError?: number, signal?: AbortSignal): Promise<TileResult | null> {
    const maskKey = this.cache.getTileCacheKey(x, y, z);
    let maskPromise = this.cache.getReliefMask(maskKey);

    const scaledTileSize = this.getScaledTileSize(z);

    if (!maskPromise) {
      const controller = new AbortController();
      maskPromise = (async (): Promise<Uint8ClampedArray | null> => {
        const tileData = await this.getTileFromImage(x, y, z, scaledTileSize + 2, controller.signal);
        if (!tileData) return null;
        return ReliefCompositor.composeSwissRelief(
          tileData[0] as Float32Array,
          this.options,
          cellSizeMeters,
          scaledTileSize,
          scaledTileSize,
        );
      })();
      this.cache.setReliefMask(maskKey, maskPromise);
      maskPromise.catch(() => this.cache.deleteReliefMask(maskKey));
    }

    if (signal?.aborted) return null;
    const reliefMask = await maskPromise;
    if (signal?.aborted) return null;
    // Empty read: nothing to render.
    if (!reliefMask) return null;

    return this.geo.getMap({
      rasters: [reliefMask as any],
      width: scaledTileSize,
      height: scaledTileSize,
      bounds: bounds ?? [0, 0, 0, 0],
      cellSizeMeters,
    }, this.options, meshMaxError ?? 4.0, this.workerPool, signal);
  }

  /** Drops the bitmap cacheAllBands store (e.g. when the layer toggles caching off). */
  clearBitmapBandCache(): void {
    this.bitmapBandCache.clear();
    this.bitmapAllBandsInFlight.clear();
  }

  private storeBitmapBand(tileKey: string, band: number, data: TypedArray): void {
    this.bitmapBandCache.set(`${tileKey}/${band}`, data);
    const limit = CogTiles.BITMAP_ALL_BANDS_CACHE_TILES * Math.max(1, this.getNumChannels());
    while (this.bitmapBandCache.size > limit) {
      const oldest = this.bitmapBandCache.keys().next().value as string | undefined;
      if (oldest === undefined) break;
      this.bitmapBandCache.delete(oldest);
    }
  }

  /**
   * Reads every band of a tile once and stores one padded array per band. The read is
   * deliberately not tied to any single tile's abort signal: concurrent tiles share it,
   * and a cancelled viewport should not poison the shared cache for the next band switch.
   * Callers check their own signal after awaiting.
   */
  private async ensureBitmapAllBands(
    x: number,
    y: number,
    z: number,
    fetchSize: number,
    tileKey: string,
  ): Promise<void> {
    const existing = this.bitmapAllBandsInFlight.get(tileKey);
    if (existing) return existing;

    const task = (async () => {
      try {
        const tileData = await this.getTileFromImage(x, y, z, fetchSize, undefined, null);
        if (!tileData) return;
        const interleaved = tileData[0];
        const pixels = fetchSize * fetchSize;
        const bands = Math.max(1, Math.round(interleaved.length / pixels));
        for (let band = 0; band < bands; band++) {
          let bandData: TypedArray;
          if (bands === 1) {
            bandData = interleaved;
          } else {
            const Ctor: any = (interleaved as any).constructor;
            bandData = new Ctor(pixels);
            for (let i = 0; i < pixels; i++) bandData[i] = interleaved[i * bands + band];
          }
          this.storeBitmapBand(tileKey, band, bandData);
        }
      } catch {
        // All-bands read failed for this tile; leave the store empty so the caller falls
        // back to the normal single-band read for this tile.
      } finally {
        this.bitmapAllBandsInFlight.delete(tileKey);
      }
    })();

    this.bitmapAllBandsInFlight.set(tileKey, task);
    return task;
  }

  private async getBitmapTile(x: number, y: number, z: number, bounds: Bounds | undefined, cellSizeMeters: number, meshMaxError?: number, signal?: AbortSignal): Promise<TileResult | null> {
    // Capture the band synchronously (see resolveChannelIndex).
    const channelIndex = this.resolveChannelIndex();
    const scaledTileSize = this.getScaledTileSize(z);

    // cacheAllBands: fetch every band of the tile once, retain raw data per band, and colour
    // the requested band on render so later colour-option changes still apply.
    if (this.options.cacheAllBands && channelIndex != null) {
      const tileKey = this.cache.getTileCacheKey(x, y, z);
      const bandKey = `${tileKey}/${channelIndex}`;
      let bandRaster = this.bitmapBandCache.get(bandKey);
      if (bandRaster) {
        // LRU touch: re-insert so a still-visible tile is not evicted before older entries.
        this.bitmapBandCache.delete(bandKey);
        this.bitmapBandCache.set(bandKey, bandRaster);
      } else {
        await this.ensureBitmapAllBands(x, y, z, scaledTileSize, tileKey);
        bandRaster = this.bitmapBandCache.get(bandKey);
      }
      if (bandRaster) {
        if (signal?.aborted) return null;
        return this.geo.getMap({
          rasters: [bandRaster],
          width: scaledTileSize,
          height: scaledTileSize,
          bounds: bounds ?? [0, 0, 0, 0],
          cellSizeMeters,
        }, { ...this.options, useChannelIndex: 0, numOfChannels: 1 }, meshMaxError ?? 4.0, this.workerPool);
      }
      // All-bands read failed for this tile: fall back to the single-band read below.
    }

    // Band-interleaved files read one band per tile, so the raster cache must be scoped to
    // the band; otherwise switching channels returns the previously fetched band. Only a
    // confirmed pixel-interleaved layout (1) can share one entry; an unknown layout is
    // treated as band-scoped so a single-band read can never collide with another band.
    const sharesAcrossBands = this.options.planarConfig === 1;
    const bandScopedChannel = sharesAcrossBands ? null : channelIndex;
    const rasterKey = this.cache.getTileCacheKey(x, y, z, bandScopedChannel);
    let rasterPromise = this.cache.getRaster(rasterKey);

    if (!rasterPromise) {
      const controller = new AbortController();
      rasterPromise = this.getTileFromImage(x, y, z, scaledTileSize, controller.signal, channelIndex);
      this.cache.setRaster(rasterKey, rasterPromise);
      rasterPromise.catch(() => this.cache.deleteRaster(rasterKey));
    }

    if (signal?.aborted) return null;
    const tileData = await rasterPromise;
    if (signal?.aborted) return null;
    // Empty read: nothing to render.
    if (!tileData) return null;

    return this.geo.getMap({
      rasters: [tileData[0]],
      width: scaledTileSize,
      height: scaledTileSize,
      bounds: bounds ?? [0, 0, 0, 0],
      cellSizeMeters,
    }, this.options, meshMaxError ?? 4.0, this.workerPool);
  }

  async getTileAllBands(x: number, y: number, z: number, meshMaxError?: number, signal?: AbortSignal, bounds?: Bounds): Promise<TileResult[]> {
    if (!this.cog) {
      return [];
    }

    // Compute cell size for this tile
    const latRad = Math.atan(Math.sinh(Math.PI * (1 - 2 * (y + 0.5) / Math.pow(2, z))));
    const tileWidthMeters = (EARTH_CIRCUMFERENCE / Math.pow(2, z)) * Math.cos(latRad);
    const cellSizeMeters = tileWidthMeters / this.tileSize;

    // Resolve meshMaxError
    let resolvedMeshMaxError: number;
    if (!meshMaxError || meshMaxError === 0) {
      const imageIndex = this.getImageIndexForZoomLevel(z);
      const autoMeshMaxError = this.getMeshMaxErrorForImageIndex(imageIndex);
      resolvedMeshMaxError = autoMeshMaxError ?? 4.0;
    } else {
      resolvedMeshMaxError = meshMaxError;
    }

    // Create a fresh local AbortController for this fetch
    const controller = new AbortController();
    if (signal && !signal.aborted) {
      signal.addEventListener('abort', () => controller.abort(), { once: true });
    }
    const localSignal = controller.signal;

    try {
      const imageIndex = this.getImageIndexForZoomLevel(z);
      let imagePromise = this.cache.getImage(imageIndex);
      if (!imagePromise) {
        imagePromise = this.cog.getImage(imageIndex);
        this.cache.setImage(imageIndex, imagePromise);
      }
      const targetImage = await imagePromise;

      const imageResolution = this.cogResolutionLookup[imageIndex];
      const imageHeight = targetImage.getHeight();
      const imageWidth = targetImage.getWidth();
      const [imgOriginX, imgOriginY] = this.cogOrigin;

      const TILE_SIZE = this.tileSize;
      const ORIGIN_X = webMercatorOrigin[0];
      const ORIGIN_Y = webMercatorOrigin[1];

      // ── Martini Grid Size Fix ──
      // Martini requires 2^n + 1 grid (e.g., 257x257), but we fetch at TILE_SIZE (256).
      // Add padding for relief kernels (2) or just 1 for basic terrain.
      const isKernel = this.options.useSlope || this.options.useHillshade || this.options.useSwissRelief;
      const FETCH_SIZE = this.tileSize + (isKernel ? 2 : 1);

      const tileGridResolution = (EARTH_CIRCUMFERENCE / TILE_SIZE) / (2 ** z);
      const tileMinXMeters = ORIGIN_X + (x * TILE_SIZE * tileGridResolution);
      const tileMaxYMeters = ORIGIN_Y - (y * TILE_SIZE * tileGridResolution);

      const windowMinX = (tileMinXMeters - imgOriginX) / imageResolution;
      const windowMinY = (imgOriginY - tileMaxYMeters) / imageResolution;

      const startX = Math.round(windowMinX);
      const startY = Math.round(windowMinY);
      const endX = startX + FETCH_SIZE;
      const endY = startY + FETCH_SIZE;

      const validReadX = Math.max(0, startX);
      const validReadY = Math.max(0, startY);
      const validReadMaxX = Math.min(imageWidth, endX);
      const validReadMaxY = Math.min(imageHeight, endY);

      const readWidth = validReadMaxX - validReadX;
      const readHeight = validReadMaxY - validReadY;

      // If no overlap, return empty array
      if (readWidth <= 0 || readHeight <= 0) {
        return [];
      }

      const missingLeft = validReadX - startX;
      const missingTop = validReadY - startY;
      const window = [validReadX, validReadY, validReadMaxX, validReadMaxY];

      const validRasterData = await targetImage.readRasters({ window, signal: localSignal }) as TypedArray[];
      if (signal?.aborted) return [];

      const results: TileResult[] = [];
      const numBands = validRasterData.length;

      for (let bandIndex = 0; bandIndex < numBands; bandIndex += 1) {
        const sourceBandArray = validRasterData[bandIndex];
        const processedBandRaster: TypedArray = this.tileReader!.createTileBuffer(this.options.format || 'Float32', FETCH_SIZE);
        if (this.options.noDataValue !== undefined) {
          processedBandRaster.fill(this.options.noDataValue);
        }

        for (let row = 0; row < readHeight; row += 1) {
          const destRow = missingTop + row;
          const destRowOffset = destRow * FETCH_SIZE;
          const srcRowOffset = row * readWidth;

          for (let col = 0; col < readWidth; col += 1) {
            const destCol = missingLeft + col;
            if (destRow < FETCH_SIZE && destCol < FETCH_SIZE) {
              processedBandRaster[destRowOffset + destCol] = sourceBandArray[srcRowOffset + col] as any;
            }
          }
        }

        const generatorOptions = { ...this.options, useChannel: 1, useChannelIndex: 0, numOfChannels: 1 };
        const tileResult = await this.geo.getMap({
          rasters: [processedBandRaster],
          width: FETCH_SIZE,
          height: FETCH_SIZE,
          bounds: bounds ?? [0, 0, 0, 0],
          cellSizeMeters,
        }, generatorOptions, resolvedMeshMaxError, this.workerPool, signal);

        if (tileResult) results.push(tileResult);
      }

      return results;

    } catch (error) {
      if (signal?.aborted) return [];
      console.error('[CogTiles.getTileAllBands] Error fetching all bands:', error);
      return [];
    }
  }

  // Expose legacy API for clearing tile result cache (used by external layers)
  clearTileResultCache(): void {
    this.cache.clearTileResultCache();
  }

  // getDataTypeFromTags moved to ../utils/tiffUtils

  // getNoDataValue moved to ../utils/tiffUtils
}

export default CogTiles;
