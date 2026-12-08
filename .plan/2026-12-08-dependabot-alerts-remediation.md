# Dependabot Alerts Remediation (2026-12-08)

Branch: `fix/dependabot-alerts` (from `dev`, merged `master`).

Residual alerts are tracked in [#171](https://github.com/Gisat/deck.gl-geotiff/issues/171).

## Outcome

Started with 24 open alerts. This change closes 13 and deliberately leaves 11 open
with documented rationale (no dismissals, no breaking overrides).

Validated: `yarn install`, `yarn build`, `yarn lint`, `yarn workspace example typecheck`,
`yarn workspace example build`, and `npm pack ./geoimage --dry-run`.

## Removed redundant dependencies

| Where | Removed | Reason |
|---|---|---|
| `geoimage` | `rollup-plugin-filesize` | Only printed bundle sizes; import + `filesize()` removed |
| `geoimage` | `rollup-plugin-dts` | Never imported; declarations come from `@rollup/plugin-typescript` |
| `example` | `@math.gl/web-mercator` | No import; direct dependency of `@deck.gl/core` / `@deck.gl/layers` |
| `example` | `@babel/core` (dev) | Already a dependency of `@vitejs/plugin-react` |
| `example` | `@loaders.gl/loader-utils`, `@loaders.gl/schema` (dev) | Duplicates of `dependencies` |
| root → `geoimage` | `rollup-plugin-web-worker-loader` | Used by `geoimage/rollup.config.mjs`; moved to where it belongs |

This removed the entire old toolchain from the lockfile: `pacote@15`, `sigstore@1`,
`node-gyp@9`, `cacache@16/17`, `make-fetch-happen@10/11`, `rimraf@3`, `glob@7/8/10`.

Kept on purpose (not redundant):

- `@deck.gl/widgets` — peer of `@deck.gl/react`
- `react-is` — peer of `styled-components@5`
- `@fortawesome/fontawesome-svg-core` — peer of `@fortawesome/react-fontawesome`
- `@luma.gl/*`, `@loaders.gl/core`, `@deck.gl/mesh-layers` — peers of the published package
- `@types/chroma-js`, `@types/styled-components` — those packages ship no types
- `tslib` — geoimage inherits `importHelpers: true` from the root tsconfig

Known remaining cleanup (not security-related): `@semantic-release/exec` is declared
but not used in `.releaserc.json`.

## Fixed alerts (13)

| Package | Locked version | Alerts |
|---|---|---|
| `cross-spawn` | 7.1.2 | #349 |
| `fast-xml-parser` | 5.12.1 | #346, #334 |
| `terser` | 5.51.4 | #350 |
| `react-router` (via `react-router-dom@7.18.7`) | 7.18.7 | #348, #347, #256, #255 |
| `glob` | 14.0.8 | #351, #335 |
| `pacote` | 21.5.3 | #285 |
| `sigstore` | 4.1.1 | #245 |
| `tar` | 7.5.24 | #344 |

Notes:
- `react-router-dom` v7 removed the `future` prop from `BrowserRouter`; updated `example/src/Routes.tsx`.
- `glob@14` is safe here (Node 18/20/22+ and API-compatible); it only affects npm's release tooling now.

## Remaining alerts (11) — left open on purpose

| Alerts | Package | Why it is still open |
|---|---|---|
| #333 | `minimatch` 10.2.6 | Fixed in 11.0.1. A **global** `minimatch@11` override breaks `yarn lint`: `@eslint/eslintrc` uses `minimatch ^3.1.5` as a default import, and the global override clobbers that 3.x copy. Parent-scoped overrides (`"npm/minimatch"`, `"@npmcli/arborist/minimatch"`, `"@tufjs/models/minimatch"`, `"@typescript-eslint/typescript-estree/minimatch"`) are possible but fragile for a dev-only medium alert. |
| #345, #343, #342, #341, #340, #339, #338, #337, #336 | `tar` 7.5.24 | Fixed only in `tar@8`. `npm@11.12` / `npm@12.2.3` still pin `tar ^7.5.22`. Forcing `tar@8` breaks the publish path: `npm pack` fails with `tar.c(...).on is not a function`. These paths run only while npm extracts registry tarballs during a release, not in the published library. |
| #296 | `image-size` 0.7.5 | Fixed in 2.0.3, but v2 uses an async file API and `texture-compressor` calls `imageSize(filepath)` synchronously. `texture-compressor` is only used by `@loaders.gl/textures`' optional KTX-encoding CLI, which this COG renderer never calls. |

## Why the npm cluster cannot be removed

`semantic-release` hard-depends on `@semantic-release/npm`, which depends on `npm@11`.
That pulls `glob@13` (now forced to 14), `minimatch@10`, `tar@7`, `pacote@21`, `sigstore@4`.
Removing `@semantic-release/npm` from `.releaserc` would not remove it from the tree.

## Revisit triggers

- **npm moves to `minimatch ^11`** → closes #333 without overrides.
- **npm moves to `tar ^8`** (or npm 13) → closes the 9 tar alerts.
- **deck.gl / luma.gl 10 stable** → `@luma.gl/gltf@10` no longer depends on
  `@loaders.gl/textures`, so `texture-compressor`/`image-size` leaves the tree → #296.
- **Release toolchain change** (moving away from semantic-release's bundled npm) →
  re-evaluate the whole npm cluster.

At that point, re-run this audit and remove the corresponding entries here.
