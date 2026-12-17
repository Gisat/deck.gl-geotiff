import React, { useState, useMemo } from 'react';
import DeckGL from '@deck.gl/react';
import { TileLayer } from '@deck.gl/geo-layers';
import { BitmapLayer } from '@deck.gl/layers';
import { MapView } from '@deck.gl/core';
import { CogBitmapLayer, GeoImageOptions } from '@gisatcz/deckgl-geolib';
import { COG_BITMAP_EXAMPLES } from './dataSources';

type Layout = 'pixel' | 'band';

const LAYOUT_SOURCES: Record<Layout, string> = {
  pixel: 'UGANDA_MULTIBAND_PIXEL',
  band: 'UGANDA_MULTIBAND_BAND',
};

const LAYOUT_LABELS: Record<Layout, string> = {
  pixel: 'Pixel',
  band: 'Band',
};

const BAND_MIN = 1;
const BAND_MAX = 10;

const panelStyle: React.CSSProperties = {
  position: 'absolute',
  bottom: 16,
  right: 16,
  width: 300,
  padding: 16,
  background: 'rgba(255, 255, 255, 0.97)',
  borderRadius: 12,
  boxShadow: '0 6px 24px rgba(0, 0, 0, 0.18)',
  fontFamily: 'system-ui, -apple-system, sans-serif',
  fontSize: 13,
  color: '#222',
};

const captionStyle: React.CSSProperties = {
  fontSize: 11,
  fontWeight: 600,
  letterSpacing: 0.6,
  textTransform: 'uppercase',
  color: '#6b7280',
};

function CogMultibandExample() {
  const [layout, setLayout] = useState<Layout>('pixel');
  const [channel, setChannel] = useState(BAND_MIN);

  const initialViewState = {
    longitude: 34.25,
    latitude: 1,
    zoom: 10,
  };

  const source = COG_BITMAP_EXAMPLES[LAYOUT_SOURCES[layout]];

  const layers = useMemo(() => {
    const cogLayer = new CogBitmapLayer({
      // A CogBitmapLayer does not re-initialize its CogTiles when rasterData changes,
      // so give each dataset its own id to force a fresh instance when switching layouts.
      id: `CogBitmapLayer-${layout}`,
      rasterData: source.url,
      isTiled: true,
      cogBitmapOptions: {
        ...(source.defaultOptions as GeoImageOptions),
        useChannel: channel,
      },
      pickable: true,
      onClick: (info: any) => {
        const uv = info.uv || (info.bitmap && info.bitmap.uv);
        if (info.tile && info.tile.content && info.tile.content.raw && uv) {
          const { raw, width, height } = info.tile.content;
          const [u, v] = uv;
          const x = Math.floor(u * width);
          const y = Math.floor(v * height);
          const channels = raw.length / (width * height);
          const pixelIndex = Math.floor((y * width + x) * channels);
          const rawValues = raw.slice(pixelIndex, pixelIndex + channels);
          console.log("Raw COG values at click:", rawValues);
        }
      }
    });

    const tileLayer = new TileLayer({
      data: 'https://c.tile.openstreetmap.org/{z}/{x}/{y}.png',
      id: 'standard-tile-layer',
      minZoom: 0,
      maxZoom: 19,
      tileSize: 256,
      pickable: false,

      renderSubLayers: (props) => {
        const { bbox } = props.tile as any;
        const { west, south, east, north } = bbox;

        return new BitmapLayer(props, {
          data: undefined,
          image: props.data,
          bounds: [west, south, east, north],
        });
      },
    });

    return [
      tileLayer,
      cogLayer,
    ];
  }, [layout, channel]);

  return (
    <div>
      <DeckGL
        getCursor={() => 'inherit'}
        initialViewState={initialViewState as any}
        controller
        layers={layers}
        views={[
          new MapView({
            controller: true,
            id: 'map',
          }),
        ]}
      />
      <div style={panelStyle}>
        <div style={{ ...captionStyle, marginBottom: 8 }}>Interleave</div>
        <div
          role="group"
          aria-label="Interleave layout"
          style={{ display: 'flex', gap: 4, padding: 3, marginBottom: 18, background: '#f1f3f5', borderRadius: 8 }}
        >
          {(Object.keys(LAYOUT_SOURCES) as Layout[]).map((value) => {
            const active = layout === value;
            return (
              <button
                key={value}
                type="button"
                onClick={() => setLayout(value)}
                aria-pressed={active}
                style={{
                  flex: 1,
                  padding: '7px 0',
                  border: 'none',
                  borderRadius: 6,
                  cursor: 'pointer',
                  fontSize: 12,
                  fontWeight: 600,
                  transition: 'background 120ms ease, box-shadow 120ms ease',
                  background: active ? '#ffffff' : 'transparent',
                  color: active ? '#111827' : '#6b7280',
                  boxShadow: active ? '0 1px 4px rgba(0, 0, 0, 0.18)' : 'none',
                }}
              >
                {LAYOUT_LABELS[value]}
              </button>
            );
          })}
        </div>

        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 4 }}>
          <span style={captionStyle}>Band</span>
          <span style={{ fontSize: 13, fontWeight: 600 }}>{channel}</span>
        </div>
        <input
          type="range"
          min={BAND_MIN}
          max={BAND_MAX}
          step={1}
          value={channel}
          aria-label="Band"
          onChange={(e) => setChannel(Number(e.currentTarget.value))}
          style={{ width: '100%', accentColor: '#3182bd', cursor: 'pointer' }}
        />
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#9ca3af' }}>
          <span>{BAND_MIN}</span>
          <span>{BAND_MAX}</span>
        </div>
      </div>
    </div>
  );
}

export { CogMultibandExample };
