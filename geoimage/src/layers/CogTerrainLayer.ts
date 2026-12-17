import {
  Color,
  CompositeLayer,
  CompositeLayerProps,
  DefaultProps,
  Layer,
  LayersList,
  log,
  Material,
  TextureSource,
  UpdateParameters,
  COORDINATE_SYSTEM,
} from '@deck.gl/core';
import { SimpleMeshLayer } from '@deck.gl/mesh-layers';
import type { MeshAttributes } from '@loaders.gl/schema';
import type { TerrainMesh } from '../core/types';
import {
  TileLayer, TileLayerProps, GeoBoundingBox, _TileLoadProps as TileLoadProps,
  _Tile2DHeader as Tile2DHeader, NonGeoBoundingBox,
} from '@deck.gl/geo-layers';

import CogTiles, { MAX_OVERZOOM_LEVELS } from '../core/CogTiles';
import { GeoImageOptions, TileResult } from '../core/GeoImage';

export type Bounds = [minX: number, minY: number, maxX: number, maxY: number];

export type TileBoundingBox = NonGeoBoundingBox | GeoBoundingBox;

export type ZRange = [minZ: number, maxZ: number];

export type URLTemplate = string | string[] | null;

export const urlType = {
  type: 'object' as const,
  value: null as URLTemplate,
  validate: (value: any, propType: any) => (propType.optional && value === null)
    || typeof value === 'string'
    || (Array.isArray(value) && value.every((url) => typeof url === 'string')),
  equal: (value1: any, value2: any) => {
    if (value1 === value2) {
      return true;
    }
    if (!Array.isArray(value1) || !Array.isArray(value2)) {
      return false;
    }
    const len = value1.length;
    if (len !== value2.length) {
      return false;
    }
    for (let i = 0; i < len; i++) {
      if (value1[i] !== value2[i]) {
        return false;
      }
    }
    return true;
  },
};

const meshMaxErrorValidation = {
  type: 'object' as const,
  value: 'auto' as const,
  validate: (value: any) => typeof value === 'number' || value === 'auto',
  equal: (v1: any, v2: any) => v1 === v2,
};

const DUMMY_DATA = [1];

const defaultProps: DefaultProps<_CogTerrainLayerProps> = {
  ...TileLayer.defaultProps,
  // Image url that encodes height data
  elevationData: urlType,
  // Image url to use as texture
  texture: { ...urlType, optional: true },
  // Martini error tolerance in meters, smaller number -> more detailed mesh
  // Set to a number for fixed tessellation across all zooms, or 'auto' (default)
  // for zoom-adaptive meshMaxError based on COG resolution
  meshMaxError: meshMaxErrorValidation,
  // Bounding box of the terrain image, [minX, minY, maxX, maxY] in world coordinates
  bounds: {
    type: 'array', value: null, optional: true, compare: true,
  },
  // Color to use if texture is unavailable
  color: { type: 'color', value: [255, 255, 255] },
  // Object to decode height data, from (r, g, b) to height in meters
  elevationDecoder: {
	  type: 'object',
	  value: {
      rScaler: 1,
      gScaler: 0,
      bScaler: 0,
      offset: 0,
	  },
  },
  // Supply url to local terrain worker bundle. Only required if running offline and cannot access CDN.
  workerUrl: '',
  // Same as SimpleMeshLayer wireframe
  wireframe: false,
  material: true,
  // Enable progressive loading by default (overview tiles first, then detail)
  enableProgressiveLoading: true,

  // loaders: [TerrainLoader],

  elevationScale: 1,
};

// Turns array of templates into a single string to work around shallow change
function urlTemplateToUpdateTrigger(template: URLTemplate): string {
  if (Array.isArray(template)) {
	  return template.join(';');
  }
  return template || '';
}

  type ElevationDecoder = {rScaler: number; gScaler: number; bScaler: number; offset: number};
  type TerrainLoadProps = {
	bounds: Bounds;
	elevationData: string | null;
	elevationDecoder: ElevationDecoder;
	meshMaxError: number;
	signal?: AbortSignal;
  };

  type MeshAndTexture = [TileResult | null, TextureSource | null];

/** All properties supported by CogTerrainLayer */
export type CogTerrainLayerProps = _CogTerrainLayerProps &
	TileLayerProps<MeshAndTexture | null> &
	CompositeLayerProps;


  /** Props added by the CogTerrainLayer */
  type _CogTerrainLayerProps = {
	/** Image url that encodes height data. Initializes the layer-owned CogTiles; ignored for data once the `cogTiles` prop is set. * */
	elevationData: URLTemplate;

  isTiled?: boolean;

	/** Image url to use as texture. * */
	texture?: URLTemplate;

  /** Martini error tolerance in meters, smaller number -> more detailed mesh. Set to 'auto' for dynamic per-zoom quantization. * */
	meshMaxError?: number | 'auto';

	/** Bounding box of the terrain image, [minX, minY, maxX, maxY] in world coordinates. * */
	bounds?: Bounds | null;

	/** Color to use if texture is unavailable. * */
	color?: Color;

	/** Object to decode height data, from (r, g, b) to height in meters. * */
	elevationDecoder?: ElevationDecoder;

	/** Whether to render the mesh in wireframe mode. * */
	wireframe?: boolean;

	/** Material props for lighting effect. * */
	material?: Material;

  /**
   * TODO
   */
  terrainOptions: GeoImageOptions;

  /** Pre-initialized or uninitialized CogTiles object for terrain. When supplied, it controls its dataset and `elevationData` is ignored for data. */
  cogTiles?: CogTiles;

  /**
   * Override layer zoom. When set, both minZoom and maxZoom will use this value,
   * effectively locking the TileLayer to a single zoom level (used for LOD placeholder).
   */
  zoomOverride?: number;

  /**
   * Override the maximum zoom level for terrain tile requests.
   * The effective maximum is clamped to `min(DEM max zoom + 4, maxZoom)`: overzooming
   * more than 4 levels beyond the source resolution produces a stretched mesh across
   * a footprint larger than the tile.
   * Default: undefined (uses the DEM's native max zoom)
   */
  maxZoom?: number;

  /**
   * When true (default), automatically loads low-resolution overview tiles first
   * before fetching high-resolution detail tiles. Prevents blank-map delays on slow connections.
   * Set to false to disable automatic LOD gate and request all visible tiles immediately.
   */
  enableProgressiveLoading?: boolean;

  /**
   * While the progressive-loading gate is active, release it if no overview tile
   * completes within this many milliseconds (watchdog for stalled requests).
   * The timer re-arms on every overview tile load, so a slow but progressing load
   * does not trip it. Default: 5000
   */
  progressiveLoadingTimeoutMs?: number;

  /**
   * When true, suppresses any texture generated by the tile (e.g. heatmap/hillshade)
   * and renders the mesh in the plain `color` instead.
   * Useful for showing a neutral grey terrain during mode transitions.
   */
  disableTexture?: boolean;

  /**
   * Callback fired when the terrain zRange is updated.
   * Used to sync overlay TileLayer zRange for proper 3D frustum culling.
   */
  // eslint-disable-next-line no-unused-vars
  onZRangeUpdate?: (zRange: ZRange | null) => void;

  /**
   * Dynamic scale factor applied to the Z-axis of the terrain mesh.
   * Animate from 0 to 1 to smoothly extrude terrain, or 1 to 0 to flatten.
   */
  elevationScale?: number;

	/**
	 * @deprecated Use `loadOptions.terrain.workerUrl` instead
	 */
  workerUrl?: string;
  };

// TODO remove elevationDecoder
// TODO use meshMaxError

/** Render mesh surfaces from height map images. */
export default class CogTerrainLayer<ExtraPropsT extends object = object> extends CompositeLayer<
	ExtraPropsT & Required<_CogTerrainLayerProps & Required<TileLayerProps<MeshAndTexture | null>>>
  > {
  static defaultProps = defaultProps;

  static layerName = 'CogTerrainLayer';

  // terrainCogTiles: CogTiles;

  terrainUrl: string = '';

  private zRangeUpdateTimeoutId: ReturnType<typeof setTimeout> | null = null;
  private lastZRangeValue: ZRange | null = null;
  private overviewWatchdogId: ReturnType<typeof setTimeout> | null = null;

  declare state: {
	  isTiled?: boolean;
	  terrain?: MeshAttributes;
	  zRange?: ZRange | null;
    minZoom: number;
    maxZoom: number;
    extent?: [number, number, number, number];
    terrainCogTiles: CogTiles;
    initialized: boolean;
    overviewLoaded: boolean;
	};

  private initSequence = 0;

  async initializeState(context: any) {
    super.initializeState(context);

    const terrainCogTiles = this.props.cogTiles || new CogTiles(this.props.terrainOptions);
    this.setState({
      terrainCogTiles,
      initialized: false,
      overviewLoaded: false,
    });

    // Only initialize if not already done (e.g., provided cogTiles instance may be pre-initialized)
    if (!terrainCogTiles.cog) {
      await this.init();
    } else {
      // CogTiles already initialized; just extract zoom range/extent and mark ready
      this.applyCogState(terrainCogTiles);
    }
  }

  /**
   * Copies COG-derived state (zoom range and geographic extent) from the given instance
   * into layer state. Used on init, on a pre-initialized instance, and after a swap.
   */
  private applyCogState(cogTiles: CogTiles) {
    const [minZoom, maxZoom] = cogTiles.getZoomRange();
    this.setState({
      initialized: true,
      minZoom,
      maxZoom,
      extent: cogTiles.getBoundsAsLatLon(),
    });
  }

  async init() {
    // Guard against a newer init superseding this one (dataset changed while loading).
    const sequence = ++this.initSequence;
    const cogTiles = this.state.terrainCogTiles;

    // Errors are caught here so every call site (initializeState, updateState) is safe:
    // deck.gl does not await initializeState, so a rejected init would otherwise become
    // an unhandled rejection. Leave the layer uninitialized so the next update retries.
    try {
      await cogTiles.initializeCog(this.props.elevationData as any);
    } catch (error) {
      if (sequence === this.initSequence && cogTiles === this.state.terrainCogTiles) {
        log.error(`CogTerrainLayer: failed to initialize COG from ${this.props.elevationData}`, error)();
        this.setState({ initialized: false });
      }
      return;
    }

    if (sequence !== this.initSequence || cogTiles !== this.state.terrainCogTiles) {
      return;
    }

    this.applyCogState(cogTiles);
  }

  private isGateActive(): boolean {
    return this.props.enableProgressiveLoading
      && !this.state.overviewLoaded
      && this.props.zoomOverride === undefined;
  }

  /**
   * (Re)arms the stalled-request watchdog while the gate is active. Fires after
   * progressiveLoadingTimeoutMs without a completed overview tile and releases the gate,
   * so a stalled request cannot hold the layer at the overview zoom forever.
   */
  private armOverviewWatchdog() {
    if (!this.isGateActive()) return;
    this.clearOverviewWatchdog();
    const timeout = this.props.progressiveLoadingTimeoutMs ?? 5000;
    this.overviewWatchdogId = setTimeout(() => {
      this.overviewWatchdogId = null;
      if (this.isGateActive()) {
        this.setState({ overviewLoaded: true });
      }
    }, timeout);
  }

  private clearOverviewWatchdog() {
    if (this.overviewWatchdogId !== null) {
      clearTimeout(this.overviewWatchdogId);
      this.overviewWatchdogId = null;
    }
  }

  updateState({ props, oldProps }: UpdateParameters<this>): void {
	  const elevationDataChanged = props.elevationData !== oldProps.elevationData;
	  if (elevationDataChanged) {
	  const { elevationData } = props;
	  const isTiled = elevationData
	  && (Array.isArray(elevationData)
	  || (elevationData.includes('{x}') && elevationData.includes('{y}'))) || this.props.isTiled;
	  this.setState({ isTiled });
	  }

	  // Reloading for single terrain mesh
	  const shouldReload = elevationDataChanged
		|| props.meshMaxError !== oldProps.meshMaxError
		|| props.elevationDecoder !== oldProps.elevationDecoder
		|| props.bounds !== oldProps.bounds;

    // When meshMaxError changes, cached meshes are stale — clear so new tiles are tessellated
    // at the correct error tolerance
    if (props.meshMaxError !== oldProps.meshMaxError && this.state.terrainCogTiles) {
      this.state.terrainCogTiles.clearTileResultCache();
    }

	  if (!this.state.isTiled && shouldReload) {
      // When state.isTiled, elevationData cannot be an array
      // const terrain = this.loadTerrain(props as TerrainLoadProps);
      // this.setState({ terrain });
	  }

    // Update the useChannel option for terrainCogTiles when terrainOptions.useChannel changes.
    if (props?.terrainOptions?.useChannel !== oldProps.terrainOptions?.useChannel && this.state.terrainCogTiles) {
      this.state.terrainCogTiles.options.useChannel = props.terrainOptions.useChannel;
      this.state.terrainCogTiles.options.useChannelIndex = null; // Clear derived channel index
      // No cache clear: tile results are keyed by band, so switching back to a band reuses
      // its mesh without a refetch or re-tessellation.
    }

    // Sync a runtime cacheAllBands toggle (e.g. a "Fetch all bands" button) and invalidate
    // tiles so the next read uses the new strategy.
    if (props?.terrainOptions?.cacheAllBands !== oldProps.terrainOptions?.cacheAllBands && this.state.terrainCogTiles) {
      this.state.terrainCogTiles.options.cacheAllBands = !!props.terrainOptions?.cacheAllBands;
      this.state.terrainCogTiles.clearTileResultCache();
    }

    // Update kernel visualization options when hillshade/slope/relief settings change.
    // These affect tile texture generation — the cache must be cleared and options synced
    // so the next getTileData call uses the updated kernel settings.
    const kernelOptionsChanged =
      props?.terrainOptions?.useHillshade !== oldProps.terrainOptions?.useHillshade ||
      props?.terrainOptions?.useSlope !== oldProps.terrainOptions?.useSlope ||
      props?.terrainOptions?.useSwissRelief !== oldProps.terrainOptions?.useSwissRelief ||
      props?.terrainOptions?.hillshadeAzimuth !== oldProps.terrainOptions?.hillshadeAzimuth ||
      props?.terrainOptions?.hillshadeAltitude !== oldProps.terrainOptions?.hillshadeAltitude ||
      props?.terrainOptions?.zFactor !== oldProps.terrainOptions?.zFactor;

    if (kernelOptionsChanged && this.state.terrainCogTiles) {
      // Sync updated options into the shared CogTiles instance
      this.state.terrainCogTiles.options.useHillshade = props.terrainOptions?.useHillshade;
      this.state.terrainCogTiles.options.useSlope = props.terrainOptions?.useSlope;
      this.state.terrainCogTiles.options.useSwissRelief = props.terrainOptions?.useSwissRelief;
      this.state.terrainCogTiles.options.hillshadeAzimuth = props.terrainOptions?.hillshadeAzimuth;
      this.state.terrainCogTiles.options.hillshadeAltitude = props.terrainOptions?.hillshadeAltitude;
      this.state.terrainCogTiles.options.zFactor = props.terrainOptions?.zFactor;
      // Invalidate cached tiles — kernel output is baked into the texture
      this.state.terrainCogTiles.clearTileResultCache();
    }

    // Update skipTexture when wireframe/operation/disableTexture changes so cache keys are correct
    const newSkipTexture = !!(props?.wireframe || props?.operation === 'terrain' || props?.disableTexture);
    const oldSkipTexture = !!(oldProps?.wireframe || oldProps?.operation === 'terrain' || oldProps?.disableTexture);
    if (newSkipTexture !== oldSkipTexture && this.state.terrainCogTiles) {
      this.state.terrainCogTiles.options.skipTexture = newSkipTexture;
      this.state.terrainCogTiles.clearTileResultCache();
    }

    // When the external cogTiles instance is swapped (e.g. mode switch), update state so
    // renderLayers picks up the new reference and the TileLayer updateTrigger fires a refetch
    // while keeping old tile content visible until new tiles are ready.
    // Also reset progressive loading state for the new dataset.
    if (props.cogTiles && props.cogTiles !== oldProps.cogTiles) {
      this.clearOverviewWatchdog();
      this.setState({ terrainCogTiles: props.cogTiles, overviewLoaded: false });
      if (props.cogTiles.cog) {
        this.applyCogState(props.cogTiles);
      } else {
        // Not pre-initialized: initialize it now. The layer renders nothing until the
        // new COG header is loaded.
        this.setState({ initialized: false });
        this.init();
      }
    } else if (elevationDataChanged) {
      // A supplied cogTiles owns its own dataset; do not re-init it from inside this layer.
      if (props.cogTiles) {
        log.warn('CogTerrainLayer: elevationData is ignored when the cogTiles prop is set; the CogTiles instance controls its dataset.')();
      } else {
        // Re-init the layer-owned CogTiles for the new URL. Blank the layer until the new
        // header is loaded so old terrain does not linger under the new extent.
        this.clearOverviewWatchdog();
        this.setState({ initialized: false, overviewLoaded: false });
        this.init();
      }
    }

	  if (props.workerUrl) {
      log.removed('workerUrl', 'loadOptions.terrain.workerUrl')();
	  }
  }

  loadTerrain({
	  elevationData,
	  bounds,
	  elevationDecoder,
	  meshMaxError,
	  signal,
  }: TerrainLoadProps): Promise<MeshAttributes> | null {
	  if (!elevationData) {
      return null;
	  }
	  let loadOptions = this.getLoadOptions();
	  loadOptions = {
      ...loadOptions,
      _workerType: 'test',
      terrain: {
		  skirtHeight: this.state.isTiled ? meshMaxError * 2 : 0,
		  ...loadOptions?.terrain,
		  bounds,
		  meshMaxError,
		  elevationDecoder,
      },
	  };
	  const { fetch } = this.props;

	  return fetch(elevationData, {
      propName: 'elevationData', layer: this, loadOptions, signal, loaders: [],
    });
  }

  async getTiledTerrainData(tile: TileLoadProps): Promise<MeshAndTexture | null> {
	  const { viewport } = this.context;
	  let bottomLeft = [0, 0] as [number, number];
	  let topRight = [0, 0] as [number, number];
	  if (viewport.isGeospatial) {
      const bbox = tile.bbox as GeoBoundingBox;

      bottomLeft = viewport.projectFlat([bbox.west, bbox.south]);
      topRight = viewport.projectFlat([bbox.east, bbox.north]);
	  } else {
      const bbox = tile.bbox as Exclude<TileBoundingBox, GeoBoundingBox>;
      bottomLeft = [bbox.left, bbox.bottom];
      topRight = [bbox.right, bbox.top];
	  }
	  const bounds: Bounds = [bottomLeft[0], bottomLeft[1], topRight[0], topRight[1]];

    let resolvedTerrain: TileResult | null = null;

    // Tiles requested during a dataset re-init have no COG yet: stay empty instead of throwing.
    if (!this.state.terrainCogTiles.cog) {
      return null;
    }

    // Arm the stalled-request watchdog for this overview tile request.
    this.armOverviewWatchdog();

    try {
      const skipTexture = !!(this.props.wireframe || this.props.operation === 'terrain' || this.props.disableTexture);
      // Convert 'auto' to undefined so CogTiles.getTile uses the quantized meshMaxError for the zoom level
      const meshMaxErrorValue = this.props.meshMaxError === 'auto' ? undefined : (this.props.meshMaxError as number | undefined);
      resolvedTerrain = await this.state.terrainCogTiles.getTile(
        tile.index.x,
        tile.index.y,
        tile.index.z,
        bounds,
        meshMaxErrorValue,
        tile.signal,
        skipTexture,
      );
    } catch (error) {
      // Tile was cancelled (AbortError) — return null so deck.gl discards it cleanly
      if (error instanceof DOMException && error.name === 'AbortError') {
        return null;
      }
      throw error;
    }

      if (resolvedTerrain && !this.props.pickable) {
        resolvedTerrain.raw = null;
      }

      // Return a tuple [TileResult|null, Texture|null] when data is available, otherwise null
      return resolvedTerrain ? [resolvedTerrain, null] : null;
  }

  renderSubLayers(
	  props: TileLayerProps<MeshAndTexture | null> & {
		id: string;
		data: MeshAndTexture | null;
		tile: Tile2DHeader<MeshAndTexture | null>;
	  },
  ) {
	  const SubLayerClass = this.getSubLayerClass('mesh', SimpleMeshLayer);

	  const { color, wireframe, terrainOptions, elevationScale } = this.props;
	  const { data } = props;

	  if (!data) {
      return null;
	  }

    const [meshResult] = data;
	  const tileTexture = (!this.props.disableTexture && meshResult?.texture) ? meshResult.texture : null;

    const isSwiss = terrainOptions?.useSwissRelief;
    const disableLighting = terrainOptions?.disableLighting;
    const shouldDisableLighting = isSwiss || disableLighting;

    const lightingProps = shouldDisableLighting ? {
      material: {
        ambient: 1.0,
        diffuse: 0.0,
        shininess: 0.0,
        specularColor: [0, 0, 0]
      }
    } : {
      material: this.props.material 
    };

    const elevationScaleVal = elevationScale ?? 1;
    const modelMatrix: number[] = [
      1, 0, 0, 0,
      0, 1, 0, 0,
      0, 0, elevationScaleVal, 0,
      0, 0, 0, 1,
    ];

	  return new SubLayerClass({ ...props, tileSize: props.tileSize }, {
      ...lightingProps,
      data: DUMMY_DATA,
      mesh: meshResult?.map,
      texture: tileTexture,
      _instanced: false,
      modelMatrix,
      pickable: props.pickable,
      coordinateSystem: COORDINATE_SYSTEM.CARTESIAN,
      // Dynamic polygon offset: pull higher zoom levels closer to camera to depth-test in front.
      // Uses tile.index.z from closure to avoid Z-fighting between ancestor tiles and high-res detail.
      // Formula: zoom 0 = offset 0, zoom 9 = offset -9000, zoom 12 = offset -12000, etc.
      // getPolygonOffset must be a function (deck.gl calls it as getPolygonOffset(uniforms)).
      // If the user supplied a custom override on the CogTerrainLayer, respect it;
      // otherwise apply the tile-zoom-based dynamic offset.
      getPolygonOffset: (this.props.getPolygonOffset != null
         && this.props.getPolygonOffset !== (((CogTerrainLayer.defaultProps as any).getPolygonOffset?.value) ?? (CogTerrainLayer.defaultProps as any).getPolygonOffset))
        ? this.props.getPolygonOffset
        : () => [0, -((props.tile?.index?.z ?? 0) * 1000)],
      // getPosition: (d) => [0, 0, 0],
      getColor: tileTexture ? [255, 255, 255] : color,
      wireframe,
      
      // ADDED: Forward parameters prop down to the SimpleMeshLayer for depthRange to work
      parameters: this.props.parameters,
	  });
  }

  // Update zRange of viewport
  onViewportLoad(tiles?: Tile2DHeader<MeshAndTexture | null>[]): void {
	  if (!tiles) {
      return;
	  }

    // Release the progressive-loading gate once the full min-zoom overview has loaded.
    // onViewportLoad fires only when every selected tile is loaded, so waiting here (instead
    // of onTileLoad) guarantees the low-res terrain is actually drawn before high-res tiles
    // stream in. Releasing on the first tile aborts the remaining overview tiles via request
    // pruning — e.g. an out-of-bounds overview tile resolves instantly to an empty mesh and
    // would release the gate before the meaningful overview tile finished loading.
    if (
      this.props.enableProgressiveLoading &&
      !this.state.overviewLoaded &&
      tiles.length > 0 &&
      tiles.every((tile) => tile.index.z === this.state.minZoom)
    ) {
      this.clearOverviewWatchdog();
      this.setState({ overviewLoaded: true });
    }

	  const { zRange } = this.state;
	  const ranges = tiles
      .map((tile) => tile.content)
      .filter((x) => !!x && !!x[0])
      .map((arr) => {
		  if (!arr || !arr[0]) return undefined;
		  const bounds = (arr[0]?.map as TerrainMesh | undefined)?.header?.boundingBox;
		  return bounds?.map((bound) => bound[2]);
      })
      .filter((x) => x !== undefined) as (number[] | undefined)[];
	  if (ranges.length === 0) {
      return;
	  }
	  const minValues = ranges
      .map((x) => x?.[0])
      .filter((n): n is number => n !== undefined && Number.isFinite(n));
	  const maxValues = ranges
      .map((x) => x?.[1])
      .filter((n): n is number => n !== undefined && Number.isFinite(n));

	  if (minValues.length === 0 || maxValues.length === 0) {
      return;
	  }

	  const minZ = Math.min(...minValues);
	  const maxZ = Math.max(...maxValues);

	  if (!zRange || minZ < zRange[0] || maxZ > zRange[1]) {
      const newZRange: ZRange = [Number.isFinite(minZ) ? minZ : 0, Number.isFinite(maxZ) ? maxZ : 0];
      this.setState({ zRange: newZRange });
      
      // Debounce onZRangeUpdate callback to avoid excessive React re-renders during rapid updates
      // (e.g., slider scrubbing in animation use cases). Wait 200ms of stable zRange before firing.
      if (this.zRangeUpdateTimeoutId !== null) {
        clearTimeout(this.zRangeUpdateTimeoutId);
      }
      
      this.lastZRangeValue = newZRange;
      
      this.zRangeUpdateTimeoutId = setTimeout(() => {
        this.props.onZRangeUpdate?.(this.lastZRangeValue);
        this.zRangeUpdateTimeoutId = null;
      }, 200);
	  }
  }

  renderLayers(): Layer | null | LayersList {
	  const {
      elevationData,
      meshMaxError,
      elevationDecoder,
      tileSize,
      maxRequests,
      onTileUnload,
      onTileError,
      maxCacheSize,
      maxCacheByteSize,
      refinementStrategy,
	  } = this.props;

	  if (!this.state.isTiled || !this.state.initialized) {
      return null;
    }

    // Auto-enable LOD gate: lock at minZoom until overview tile loads, then release to full range.
    // User's explicit zoomOverride takes precedence over auto-gate.
    let effectiveMinZoom = this.state.minZoom;
    let effectiveMaxZoom = this.state.maxZoom;

    if (this.props.zoomOverride !== undefined) {
      effectiveMinZoom = this.props.zoomOverride;
      effectiveMaxZoom = this.props.zoomOverride;
    } else {
      // Honor maxZoom, but never more than MAX_OVERZOOM_LEVELS beyond the native max.
      effectiveMaxZoom = Math.min(
        this.props.maxZoom ?? this.state.maxZoom,
        this.state.maxZoom + MAX_OVERZOOM_LEVELS,
      );
      if (this.isGateActive()) {
        // Gate: lock the whole range at minZoom until the overview has loaded.
        effectiveMinZoom = this.state.minZoom;
        effectiveMaxZoom = this.state.minZoom;
      }
    }

    return new TileLayer<MeshAndTexture | null>(
      this.getSubLayerProps({ id: 'tiles' }),
      {
        getTileData: this.getTiledTerrainData.bind(this),
        renderSubLayers: this.renderSubLayers.bind(this),
        pickable: this.props.pickable,
        onClick: this.props.onClick,
        updateTriggers: {
          getTileData: {
            elevationData: urlTemplateToUpdateTrigger(elevationData),
            meshMaxError,
            elevationDecoder,
            terrainCogTiles: this.state.terrainCogTiles,
            skipTexture: !!(this.props.wireframe || this.props.operation === 'terrain' || this.props.disableTexture),
            useChannel: this.props.terrainOptions?.useChannel,
            // Only include kernel visualization triggers if they're explicitly set to avoid false positives
            // when animating with different useChannel values
            ...(this.props.terrainOptions?.useHillshade !== undefined && {
              useHillshade: this.props.terrainOptions.useHillshade,
            }),
            ...(this.props.terrainOptions?.useSlope !== undefined && {
              useSlope: this.props.terrainOptions.useSlope,
            }),
            ...(this.props.terrainOptions?.useSwissRelief !== undefined && {
              useSwissRelief: this.props.terrainOptions.useSwissRelief,
            }),
            ...(this.props.terrainOptions?.hillshadeAzimuth !== undefined && {
              hillshadeAzimuth: this.props.terrainOptions.hillshadeAzimuth,
            }),
            ...(this.props.terrainOptions?.hillshadeAltitude !== undefined && {
              hillshadeAltitude: this.props.terrainOptions.hillshadeAltitude,
            }),
            ...(this.props.terrainOptions?.zFactor !== undefined && {
              zFactor: this.props.terrainOptions.zFactor,
            }),
          },
          renderSubLayers: {
            disableTexture: this.props.disableTexture,
            terrainOptions: this.props.terrainOptions,
            elevationScale: this.props.elevationScale,
          },
        },
        onViewportLoad: this.onViewportLoad.bind(this),
        zRange: this.state.zRange || null,
        tileSize,
        minZoom: effectiveMinZoom,
        maxZoom: effectiveMaxZoom,
        extent: this.props.extent ?? this.state.extent,
        maxRequests,
        onTileLoad: (tile) => {
          // The progressive-loading gate is released in onViewportLoad once the FULL
          // min-zoom overview has loaded, NOT here on the first tile. Releasing on the
          // first tile aborts the still-loading overview tiles before they can render.
          // Re-arm the watchdog: a slow but progressing load must not trip it.
          if (tile.index.z === this.state.minZoom) {
            this.armOverviewWatchdog();
          }
          this.props.onTileLoad?.(tile);
        },
        onTileUnload,
        onTileError,
        maxCacheSize,
        maxCacheByteSize,
        refinementStrategy,
      },
    );
	}

  _finalize() {
    // Clean up pending zRangeUpdate callback timer on layer unmount
    if (this.zRangeUpdateTimeoutId !== null) {
      clearTimeout(this.zRangeUpdateTimeoutId);
      this.zRangeUpdateTimeoutId = null;
    }
    this.clearOverviewWatchdog();
    super._finalize?.();
  }
}