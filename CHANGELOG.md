## [2.7.1-dev.1](https://github.com/Gisat/deck.gl-geotiff/compare/v2.7.0...v2.7.1-dev.1) (2026-12-08)

### Bug Fixes

* **deps:** remediate Dependabot alerts and prune redundant dev dependencies ([1f0b206](https://github.com/Gisat/deck.gl-geotiff/commit/1f0b2064191764edcc7cc072161427a92a2ef15f)), closes [#171](https://github.com/Gisat/deck.gl-geotiff/issues/171)

## [2.7.0](https://github.com/Gisat/deck.gl-geotiff/compare/v2.6.0...v2.7.0) (2026-11-06)

### Features

* add 2D/3D smooth transition example with elevationScale animation ([c43320e](https://github.com/Gisat/deck.gl-geotiff/commit/c43320e055568b308a7b8d6820e033c6b915af7d))
* add Swiss relief glaze overlay with smooth fade, increase transition to 2500ms ([09233c3](https://github.com/Gisat/deck.gl-geotiff/commit/09233c378139288d15a65ccdb8ad3fb52b9e18c5))
* **CogTransitionExample:** back-load glaze fade-in and add visibility toggle ([55f6821](https://github.com/Gisat/deck.gl-geotiff/commit/55f682138fb77d99ed821bcc0317e35558c99720))
* extend terrain tiles beyond DEM max zoom for sharp overlay draping ([20cc879](https://github.com/Gisat/deck.gl-geotiff/commit/20cc879873adcc43ed30bc74d73d4787f556c2cf))

### Bug Fixes

* address code review findings ([e1f9453](https://github.com/Gisat/deck.gl-geotiff/commit/e1f94533511c9769affac3598fc392217da256a2))
* address PR review findings ([5511b57](https://github.com/Gisat/deck.gl-geotiff/commit/5511b578e34250595cc633126fbd466c3db9e06c)), closes [#1](https://github.com/Gisat/deck.gl-geotiff/issues/1) [#2](https://github.com/Gisat/deck.gl-geotiff/issues/2) [#3](https://github.com/Gisat/deck.gl-geotiff/issues/3) [#4](https://github.com/Gisat/deck.gl-geotiff/issues/4) [#7](https://github.com/Gisat/deck.gl-geotiff/issues/7) [#8](https://github.com/Gisat/deck.gl-geotiff/issues/8) [#9](https://github.com/Gisat/deck.gl-geotiff/issues/9) [#10](https://github.com/Gisat/deck.gl-geotiff/issues/10) [#11](https://github.com/Gisat/deck.gl-geotiff/issues/11) [#12](https://github.com/Gisat/deck.gl-geotiff/issues/12)
* **CogBitmapLayer:** forward zRange prop to internal TileLayer ([f42134f](https://github.com/Gisat/deck.gl-geotiff/commit/f42134f837d90283e9bab17657e7d78c76a329b3))
* **CogTransitionExample:** disable TerrainExtension in 2D, use dynamic IDs for clean shader rebuild ([8828385](https://github.com/Gisat/deck.gl-geotiff/commit/88283856f085fe108fa4a6d34a4e74e7ba48db09))
* **deps:** bump serialize-javascript to 7.1.4 ([9798b43](https://github.com/Gisat/deck.gl-geotiff/commit/9798b43c8e7ab0c38dae2545f49a99eb1b17338c))
* **deps:** sync Dependabot remediation to dev and remove update config ([c96f605](https://github.com/Gisat/deck.gl-geotiff/commit/c96f605dd053e5112ebcec156910ccca6d230378))
* remove zoom offset and halve terrain Z-offset during transition ([1023403](https://github.com/Gisat/deck.gl-geotiff/commit/1023403656d28b4979f3f0810015b1ebac205694))
* resolve Dependabot security alerts ([4308964](https://github.com/Gisat/deck.gl-geotiff/commit/43089643cd62194ac83b4cba65c1384082757f4a))
* use options-based kernel detection instead of hardcoded width===258 ([c6a1821](https://github.com/Gisat/deck.gl-geotiff/commit/c6a1821a597310f229a9a58c8d145abff5c6dae4))

## [2.7.0-dev.4](https://github.com/Gisat/deck.gl-geotiff/compare/v2.7.0-dev.3...v2.7.0-dev.4) (2026-11-05)

### Bug Fixes

* **deps:** bump serialize-javascript to 7.1.4 ([9798b43](https://github.com/Gisat/deck.gl-geotiff/commit/9798b43c8e7ab0c38dae2545f49a99eb1b17338c))

## [2.7.0-dev.3](https://github.com/Gisat/deck.gl-geotiff/compare/v2.7.0-dev.2...v2.7.0-dev.3) (2026-11-05)

### Bug Fixes

* **deps:** sync Dependabot remediation to dev and remove update config ([c96f605](https://github.com/Gisat/deck.gl-geotiff/commit/c96f605dd053e5112ebcec156910ccca6d230378))

## [2.7.0-dev.2](https://github.com/Gisat/deck.gl-geotiff/compare/v2.7.0-dev.1...v2.7.0-dev.2) (2026-08-10)

### Features

* extend terrain tiles beyond DEM max zoom for sharp overlay draping ([20cc879](https://github.com/Gisat/deck.gl-geotiff/commit/20cc879873adcc43ed30bc74d73d4787f556c2cf))

### Bug Fixes

* use options-based kernel detection instead of hardcoded width===258 ([c6a1821](https://github.com/Gisat/deck.gl-geotiff/commit/c6a1821a597310f229a9a58c8d145abff5c6dae4))

## [2.7.0-dev.1](https://github.com/Gisat/deck.gl-geotiff/compare/v2.6.1-dev.1...v2.7.0-dev.1) (2026-07-24)

### Features

* add 2D/3D smooth transition example with elevationScale animation ([c43320e](https://github.com/Gisat/deck.gl-geotiff/commit/c43320e055568b308a7b8d6820e033c6b915af7d))
* add Swiss relief glaze overlay with smooth fade, increase transition to 2500ms ([09233c3](https://github.com/Gisat/deck.gl-geotiff/commit/09233c378139288d15a65ccdb8ad3fb52b9e18c5))
* **CogTransitionExample:** back-load glaze fade-in and add visibility toggle ([55f6821](https://github.com/Gisat/deck.gl-geotiff/commit/55f682138fb77d99ed821bcc0317e35558c99720))

### Bug Fixes

* address code review findings ([e1f9453](https://github.com/Gisat/deck.gl-geotiff/commit/e1f94533511c9769affac3598fc392217da256a2))
* address PR review findings ([5511b57](https://github.com/Gisat/deck.gl-geotiff/commit/5511b578e34250595cc633126fbd466c3db9e06c)), closes [#1](https://github.com/Gisat/deck.gl-geotiff/issues/1) [#2](https://github.com/Gisat/deck.gl-geotiff/issues/2) [#3](https://github.com/Gisat/deck.gl-geotiff/issues/3) [#4](https://github.com/Gisat/deck.gl-geotiff/issues/4) [#7](https://github.com/Gisat/deck.gl-geotiff/issues/7) [#8](https://github.com/Gisat/deck.gl-geotiff/issues/8) [#9](https://github.com/Gisat/deck.gl-geotiff/issues/9) [#10](https://github.com/Gisat/deck.gl-geotiff/issues/10) [#11](https://github.com/Gisat/deck.gl-geotiff/issues/11) [#12](https://github.com/Gisat/deck.gl-geotiff/issues/12)
* **CogBitmapLayer:** forward zRange prop to internal TileLayer ([f42134f](https://github.com/Gisat/deck.gl-geotiff/commit/f42134f837d90283e9bab17657e7d78c76a329b3))
* **CogTransitionExample:** disable TerrainExtension in 2D, use dynamic IDs for clean shader rebuild ([8828385](https://github.com/Gisat/deck.gl-geotiff/commit/88283856f085fe108fa4a6d34a4e74e7ba48db09))
* remove zoom offset and halve terrain Z-offset during transition ([1023403](https://github.com/Gisat/deck.gl-geotiff/commit/1023403656d28b4979f3f0810015b1ebac205694))

## [2.6.1-dev.1](https://github.com/Gisat/deck.gl-geotiff/compare/v2.6.0...v2.6.1-dev.1) (2026-07-13)

### Bug Fixes

* resolve Dependabot security alerts ([4308964](https://github.com/Gisat/deck.gl-geotiff/commit/43089643cd62194ac83b4cba65c1384082757f4a))

## [2.6.0](https://github.com/Gisat/deck.gl-geotiff/compare/v2.5.0...v2.6.0) (2026-06-24)

### Features

* add RAF throttling for smooth slider animation + comprehensive docs ([573d67e](https://github.com/Gisat/deck.gl-geotiff/commit/573d67e185f23e76925a59ca10768083fac57426))
* Add terrain coordinate extraction utility for CogTerrainLayer ([6cdf131](https://github.com/Gisat/deck.gl-geotiff/commit/6cdf131def24eaa7514af1873250bdc6f457df41))
* add useTerrainZRange hook for 3D overlay tile culling ([5f6fe1e](https://github.com/Gisat/deck.gl-geotiff/commit/5f6fe1ebe670f1bcf665653b6c5854e69fdef663))
* add zoomOverride prop and LOD placeholder layer ([03b23c3](https://github.com/Gisat/deck.gl-geotiff/commit/03b23c30d39f7f0cf78a71f44032520f7fc72f64))
* add zRange callback to CogTerrainLayer for 3D overlay tile culling ([b2e3f90](https://github.com/Gisat/deck.gl-geotiff/commit/b2e3f90b5f8dd46a1561068b4f0e5190315988b0))
* automatic progressive loading with adaptive LOD and viewport-based re-gating ([5a2cdf3](https://github.com/Gisat/deck.gl-geotiff/commit/5a2cdf3ffa8c09632f536b7a9c27cb9ba14e510e))
* **core:** multi-band terrain caching with lazy-load option ([cb6d541](https://github.com/Gisat/deck.gl-geotiff/commit/cb6d5412343cca31d416033fb38693f440160d48))
* **example:** set initial view to Philippines AOI and increase zoom ([f23b3ce](https://github.com/Gisat/deck.gl-geotiff/commit/f23b3ced279f467f76ced20f8dfb99d13afbe263))
* **example:** terrain animation with band slider ([63f4aa4](https://github.com/Gisat/deck.gl-geotiff/commit/63f4aa41922007b623a351bbe44a7e0547e6a1f9))
* implement single-layer ancestor fallback LOD placeholder with dynamic zoom gate ([fb7e883](https://github.com/Gisat/deck.gl-geotiff/commit/fb7e8833fab260982489403bb0491b4c0c397ba8))
* implement stencil masking and placeholder gate for LOD placeholder (WIP: not fully working) ([5dcc9eb](https://github.com/Gisat/deck.gl-geotiff/commit/5dcc9eb9fa9fdf1658996b3bc01866cbb9ed303b))
* load band descriptions from GDAL metadata for animation UI ([6c67d47](https://github.com/Gisat/deck.gl-geotiff/commit/6c67d47eb1aa8933bb789162401ec249e4947639))
* move terrain tessellation to Web Worker pool ([ca16954](https://github.com/Gisat/deck.gl-geotiff/commit/ca16954fbc53f255a895f2b791bc055260da2e52))
* thread AbortSignal through terrain tessellation pipeline ([97dbba7](https://github.com/Gisat/deck.gl-geotiff/commit/97dbba700653b713dc1c5247de3a081213ceea91))

### Bug Fixes

* add disableWorkerPool option to fix animation slider stall in v2.6.0-dev.5+ ([fa72c10](https://github.com/Gisat/deck.gl-geotiff/commit/fa72c10b7863147dfd11e5492b7535a595a72188))
* add kernel option change triggers for hillshade/slope/relief dynamic switching ([09b07ed](https://github.com/Gisat/deck.gl-geotiff/commit/09b07ed8a34cb5ab1bd3cfa4f2c5e6d5f5146d08))
* Address PR [#146](https://github.com/Gisat/deck.gl-geotiff/issues/146) code review comments ([9b12a55](https://github.com/Gisat/deck.gl-geotiff/commit/9b12a558a807cd513b4234b1b1a9e41ab14a45a7))
* Address PR [#148](https://github.com/Gisat/deck.gl-geotiff/issues/148) code review comments ([a7e1f4e](https://github.com/Gisat/deck.gl-geotiff/commit/a7e1f4ec0f759ba834433274e53c32624bfad07c))
* Address PR [#149](https://github.com/Gisat/deck.gl-geotiff/issues/149) code review comments ([69d2b4f](https://github.com/Gisat/deck.gl-geotiff/commit/69d2b4f3470f2766a65417e7fc09333b4245fd1d))
* Address PR [#151](https://github.com/Gisat/deck.gl-geotiff/issues/151) code review comments ([d035176](https://github.com/Gisat/deck.gl-geotiff/commit/d0351760567eba5280315388701a1125ffc987ff))
* Address PR [#151](https://github.com/Gisat/deck.gl-geotiff/issues/151) second code review comments ([d03d923](https://github.com/Gisat/deck.gl-geotiff/commit/d03d92325a4149bf108ad9bd28b113c878d7b3af))
* change meshTerrain from const to let ([0802c4f](https://github.com/Gisat/deck.gl-geotiff/commit/0802c4f03fddd9a93f7e33fc16d1da02de3808ad))
* **CogTerrainLayer:** move progressive loading gate release to onTileLoad for immediate detail tile loading ([f6312a4](https://github.com/Gisat/deck.gl-geotiff/commit/f6312a41551534cf23b724779204eecb91494394))
* **CogTerrainLayer:** resolve four progressive loading implementation bugs ([abde85c](https://github.com/Gisat/deck.gl-geotiff/commit/abde85ced004653f152c2a3cd1d370a203743273))
* debounce onZRangeUpdate and exclude undefined kernel options for smooth animation ([7c1bd35](https://github.com/Gisat/deck.gl-geotiff/commit/7c1bd352274c62842db385e5eccb18b910c19824)), closes [#2](https://github.com/Gisat/deck.gl-geotiff/issues/2) [#1](https://github.com/Gisat/deck.gl-geotiff/issues/1)
* exclude undefined kernel options from updateTriggers to prevent animation stalls ([c90cf24](https://github.com/Gisat/deck.gl-geotiff/commit/c90cf248b63446d27685f6525fcd139249ac830f))
* exclude undefined kernel options from updateTriggers to prevent animation stalls ([b4af1ea](https://github.com/Gisat/deck.gl-geotiff/commit/b4af1ea936c463e9e5b2067e0cb18c392dc18b04))
* implement proper worker error handling in TerrainWorkerPool ([763f96b](https://github.com/Gisat/deck.gl-geotiff/commit/763f96b67835aa5bf47a6303a8446d945be83b42))
* move useTerrainZRange to subpath export and add build configuration ([193d4a9](https://github.com/Gisat/deck.gl-geotiff/commit/193d4a989c5284c8c317c5ddb128be52c3a8db21))
* reassign meshTerrain after worker transfer ([b32ce89](https://github.com/Gisat/deck.gl-geotiff/commit/b32ce89fed0bda7ab6e7f5920eeeac564c052876))
* reject pending tasks in terminate() method ([3919920](https://github.com/Gisat/deck.gl-geotiff/commit/39199206a463cab31cbaddc3ffe7c01b5d865a40))
* restore missing useMemo dependencies for zRange feature ([72d29fb](https://github.com/Gisat/deck.gl-geotiff/commit/72d29fbeff6c59e1bc693263b80b69ba71573f76))
* restore slider visual feedback during drag ([4bfe597](https://github.com/Gisat/deck.gl-geotiff/commit/4bfe597b5660e6f5bde6c39dec69b1293e8372b3))
* skip progressive loading state reset when disabled and document animation use case ([c8958f8](https://github.com/Gisat/deck.gl-geotiff/commit/c8958f808a80e3a2f2100a49aed6db7f78383ff0))
* update vite config with array-based alias for subpath resolution ([71b4359](https://github.com/Gisat/deck.gl-geotiff/commit/71b4359e4450e3b23e18dad759f1a8fbe2f01fc7))
* use AbortError for cancellation and guard against late aborts ([8736b49](https://github.com/Gisat/deck.gl-geotiff/commit/8736b49c850695e0e543259b48447f04604167c2))

## [2.6.0-dev.6](https://github.com/Gisat/deck.gl-geotiff/compare/v2.6.0-dev.5...v2.6.0-dev.6) (2026-06-17)

### Features

* add RAF throttling for smooth slider animation + comprehensive docs ([573d67e](https://github.com/Gisat/deck.gl-geotiff/commit/573d67e185f23e76925a59ca10768083fac57426))
* add zoomOverride prop and LOD placeholder layer ([03b23c3](https://github.com/Gisat/deck.gl-geotiff/commit/03b23c30d39f7f0cf78a71f44032520f7fc72f64))
* automatic progressive loading with adaptive LOD and viewport-based re-gating ([5a2cdf3](https://github.com/Gisat/deck.gl-geotiff/commit/5a2cdf3ffa8c09632f536b7a9c27cb9ba14e510e))
* implement single-layer ancestor fallback LOD placeholder with dynamic zoom gate ([fb7e883](https://github.com/Gisat/deck.gl-geotiff/commit/fb7e8833fab260982489403bb0491b4c0c397ba8))
* implement stencil masking and placeholder gate for LOD placeholder (WIP: not fully working) ([5dcc9eb](https://github.com/Gisat/deck.gl-geotiff/commit/5dcc9eb9fa9fdf1658996b3bc01866cbb9ed303b))

### Bug Fixes

* add disableWorkerPool option to fix animation slider stall in v2.6.0-dev.5+ ([fa72c10](https://github.com/Gisat/deck.gl-geotiff/commit/fa72c10b7863147dfd11e5492b7535a595a72188))
* add kernel option change triggers for hillshade/slope/relief dynamic switching ([09b07ed](https://github.com/Gisat/deck.gl-geotiff/commit/09b07ed8a34cb5ab1bd3cfa4f2c5e6d5f5146d08))
* Address PR [#151](https://github.com/Gisat/deck.gl-geotiff/issues/151) code review comments ([d035176](https://github.com/Gisat/deck.gl-geotiff/commit/d0351760567eba5280315388701a1125ffc987ff))
* Address PR [#151](https://github.com/Gisat/deck.gl-geotiff/issues/151) second code review comments ([d03d923](https://github.com/Gisat/deck.gl-geotiff/commit/d03d92325a4149bf108ad9bd28b113c878d7b3af))
* **CogTerrainLayer:** move progressive loading gate release to onTileLoad for immediate detail tile loading ([f6312a4](https://github.com/Gisat/deck.gl-geotiff/commit/f6312a41551534cf23b724779204eecb91494394))
* **CogTerrainLayer:** resolve four progressive loading implementation bugs ([abde85c](https://github.com/Gisat/deck.gl-geotiff/commit/abde85ced004653f152c2a3cd1d370a203743273))
* debounce onZRangeUpdate and exclude undefined kernel options for smooth animation ([7c1bd35](https://github.com/Gisat/deck.gl-geotiff/commit/7c1bd352274c62842db385e5eccb18b910c19824)), closes [#2](https://github.com/Gisat/deck.gl-geotiff/issues/2) [#1](https://github.com/Gisat/deck.gl-geotiff/issues/1)
* exclude undefined kernel options from updateTriggers to prevent animation stalls ([c90cf24](https://github.com/Gisat/deck.gl-geotiff/commit/c90cf248b63446d27685f6525fcd139249ac830f))
* exclude undefined kernel options from updateTriggers to prevent animation stalls ([b4af1ea](https://github.com/Gisat/deck.gl-geotiff/commit/b4af1ea936c463e9e5b2067e0cb18c392dc18b04))
* skip progressive loading state reset when disabled and document animation use case ([c8958f8](https://github.com/Gisat/deck.gl-geotiff/commit/c8958f808a80e3a2f2100a49aed6db7f78383ff0))

## [2.6.0-dev.5](https://github.com/Gisat/deck.gl-geotiff/compare/v2.6.0-dev.4...v2.6.0-dev.5) (2026-06-11)

### Features

* move terrain tessellation to Web Worker pool ([ca16954](https://github.com/Gisat/deck.gl-geotiff/commit/ca16954fbc53f255a895f2b791bc055260da2e52))
* thread AbortSignal through terrain tessellation pipeline ([97dbba7](https://github.com/Gisat/deck.gl-geotiff/commit/97dbba700653b713dc1c5247de3a081213ceea91))

### Bug Fixes

* change meshTerrain from const to let ([0802c4f](https://github.com/Gisat/deck.gl-geotiff/commit/0802c4f03fddd9a93f7e33fc16d1da02de3808ad))
* implement proper worker error handling in TerrainWorkerPool ([763f96b](https://github.com/Gisat/deck.gl-geotiff/commit/763f96b67835aa5bf47a6303a8446d945be83b42))
* reassign meshTerrain after worker transfer ([b32ce89](https://github.com/Gisat/deck.gl-geotiff/commit/b32ce89fed0bda7ab6e7f5920eeeac564c052876))
* reject pending tasks in terminate() method ([3919920](https://github.com/Gisat/deck.gl-geotiff/commit/39199206a463cab31cbaddc3ffe7c01b5d865a40))
* use AbortError for cancellation and guard against late aborts ([8736b49](https://github.com/Gisat/deck.gl-geotiff/commit/8736b49c850695e0e543259b48447f04604167c2))

## [2.6.0-dev.4](https://github.com/Gisat/deck.gl-geotiff/compare/v2.6.0-dev.3...v2.6.0-dev.4) (2026-06-10)

### Bug Fixes

* restore missing useMemo dependencies for zRange feature ([72d29fb](https://github.com/Gisat/deck.gl-geotiff/commit/72d29fbeff6c59e1bc693263b80b69ba71573f76))

## [2.6.0-dev.3](https://github.com/Gisat/deck.gl-geotiff/compare/v2.6.0-dev.2...v2.6.0-dev.3) (2026-06-09)

### Features

* add useTerrainZRange hook for 3D overlay tile culling ([5f6fe1e](https://github.com/Gisat/deck.gl-geotiff/commit/5f6fe1ebe670f1bcf665653b6c5854e69fdef663))
* add zRange callback to CogTerrainLayer for 3D overlay tile culling ([b2e3f90](https://github.com/Gisat/deck.gl-geotiff/commit/b2e3f90b5f8dd46a1561068b4f0e5190315988b0))

### Bug Fixes

* move useTerrainZRange to subpath export and add build configuration ([193d4a9](https://github.com/Gisat/deck.gl-geotiff/commit/193d4a989c5284c8c317c5ddb128be52c3a8db21))
* update vite config with array-based alias for subpath resolution ([71b4359](https://github.com/Gisat/deck.gl-geotiff/commit/71b4359e4450e3b23e18dad759f1a8fbe2f01fc7))

## [2.6.0-dev.2](https://github.com/Gisat/deck.gl-geotiff/compare/v2.6.0-dev.1...v2.6.0-dev.2) (2026-05-28)

### Features

* Add terrain coordinate extraction utility for CogTerrainLayer ([6cdf131](https://github.com/Gisat/deck.gl-geotiff/commit/6cdf131def24eaa7514af1873250bdc6f457df41))
* **example:** set initial view to Philippines AOI and increase zoom ([f23b3ce](https://github.com/Gisat/deck.gl-geotiff/commit/f23b3ced279f467f76ced20f8dfb99d13afbe263))

### Bug Fixes

* Address PR [#149](https://github.com/Gisat/deck.gl-geotiff/issues/149) code review comments ([69d2b4f](https://github.com/Gisat/deck.gl-geotiff/commit/69d2b4f3470f2766a65417e7fc09333b4245fd1d))

## [2.6.0-dev.1](https://github.com/Gisat/deck.gl-geotiff/compare/v2.5.1-dev.1...v2.6.0-dev.1) (2026-05-14)

### Features

* **core:** multi-band terrain caching with lazy-load option ([cb6d541](https://github.com/Gisat/deck.gl-geotiff/commit/cb6d5412343cca31d416033fb38693f440160d48))
* **example:** terrain animation with band slider ([63f4aa4](https://github.com/Gisat/deck.gl-geotiff/commit/63f4aa41922007b623a351bbe44a7e0547e6a1f9))
* load band descriptions from GDAL metadata for animation UI ([6c67d47](https://github.com/Gisat/deck.gl-geotiff/commit/6c67d47eb1aa8933bb789162401ec249e4947639))

### Bug Fixes

* Address PR [#148](https://github.com/Gisat/deck.gl-geotiff/issues/148) code review comments ([a7e1f4e](https://github.com/Gisat/deck.gl-geotiff/commit/a7e1f4ec0f759ba834433274e53c32624bfad07c))
* restore slider visual feedback during drag ([4bfe597](https://github.com/Gisat/deck.gl-geotiff/commit/4bfe597b5660e6f5bde6c39dec69b1293e8372b3))

## [2.5.1-dev.1](https://github.com/Gisat/deck.gl-geotiff/compare/v2.5.0...v2.5.1-dev.1) (2026-05-13)

### Bug Fixes

* Address PR [#146](https://github.com/Gisat/deck.gl-geotiff/issues/146) code review comments ([9b12a55](https://github.com/Gisat/deck.gl-geotiff/commit/9b12a558a807cd513b4234b1b1a9e41ab14a45a7))

## [2.5.0](https://github.com/Gisat/deck.gl-geotiff/compare/v2.4.0...v2.5.0) (2026-05-12)

### Features

* Add disableLighting support to GeoImageOptions and CogTerrainLayer ([04ba032](https://github.com/Gisat/deck.gl-geotiff/commit/04ba032be7ace89823ffe85e8b7999e818eb4095))
* Add multi-mode terrain glaze example with interactive mode switching ([4711efd](https://github.com/Gisat/deck.gl-geotiff/commit/4711efdafa5fbbbef378dc635b9f351d09556066))
* add per-type caching (raster/relief mask/TileResult), abort handling, and update plan ([9de1791](https://github.com/Gisat/deck.gl-geotiff/commit/9de1791f7a8a73b383d1135fc33f7b8407350be2))
* add raster tile caching with LRU eviction to CogTiles ([8660328](https://github.com/Gisat/deck.gl-geotiff/commit/86603281b7c50b799ff31e2e6953dadd14bb9686))
* Add Swiss relief demo & update documentation ([93febef](https://github.com/Gisat/deck.gl-geotiff/commit/93febefe861969a19175e547fff7624b86c9e8a1))
* Add Swiss relief types and multi-hillshade kernel ([297c0a8](https://github.com/Gisat/deck.gl-geotiff/commit/297c0a85fbd6019987ea29d92c4f374b9a66c512))
* add verticalExaggeration option to decouple visual exaggeration from unit conversion ([7d37465](https://github.com/Gisat/deck.gl-geotiff/commit/7d3746580d03c9a26c58e24bb0752d97638801b5))
* dynamic mesh max error based on zoom level ([83bbc79](https://github.com/Gisat/deck.gl-geotiff/commit/83bbc797fc7e461101b9f7607411b063014ab273))
* implement Item 3 - AbortSignal propagation for tile cancellation ([c288c4e](https://github.com/Gisat/deck.gl-geotiff/commit/c288c4eb6e01e93d6c831a7cac4519e54e57ed0c))
* Implement Swiss relief compositing in TerrainGenerator & BitmapGenerator ([a880677](https://github.com/Gisat/deck.gl-geotiff/commit/a8806772f171f89ed76c5df025cb8af5793d1853))
* implement visualization mode defaults, terrainColor, and LUT caching ([84db70f](https://github.com/Gisat/deck.gl-geotiff/commit/84db70f0701e1e726a36b3595a3be6045ac73f8b))
* replace raster cache with Promise-based TileResult cache in CogTiles ([2cbd850](https://github.com/Gisat/deck.gl-geotiff/commit/2cbd850ef2a1d187dfcee403bf12494430afaf4d))
* **terrain:** default noDataCheck to 'full' and document border+center caveat ([a80c29d](https://github.com/Gisat/deck.gl-geotiff/commit/a80c29d33a986a8af66d09737cfcdae99ed47562))
* **terrain:** respect skipTexture and include in TileResult cache key ([321c2ea](https://github.com/Gisat/deck.gl-geotiff/commit/321c2ea08ad373a149e685c6daee8c7428ca8c26))
* **terrain:** skip tessellation for all-noData tiles ([ff24d73](https://github.com/Gisat/deck.gl-geotiff/commit/ff24d73aea128134b6c9032cbaae4e145657d8ca))

### Bug Fixes

* add abort guard before geo.getMap() in getTile ([67527b8](https://github.com/Gisat/deck.gl-geotiff/commit/67527b861b449c6770ae6b33364c45ed8d0026e3))
* Add graceful error handling to CogBitmapLayer tile fetching ([e10cc5b](https://github.com/Gisat/deck.gl-geotiff/commit/e10cc5be93eb1be7332b49dada8d33c0a414a962))
* Address PR [#140](https://github.com/Gisat/deck.gl-geotiff/issues/140) code review comments ([b7918bf](https://github.com/Gisat/deck.gl-geotiff/commit/b7918bf6c57d5c31f61b6cf2141b34ca85916188)), closes [#98](https://github.com/Gisat/deck.gl-geotiff/issues/98)
* Address PR [#141](https://github.com/Gisat/deck.gl-geotiff/issues/141) code review comments ([fd50e3d](https://github.com/Gisat/deck.gl-geotiff/commit/fd50e3d2531d7b0296c73e1408183dbe929f6988))
* Address PR [#142](https://github.com/Gisat/deck.gl-geotiff/issues/142) code review comments ([bc44a3e](https://github.com/Gisat/deck.gl-geotiff/commit/bc44a3edddf2b00db49e5f6b162d99d89a9d227a))
* Address PR [#143](https://github.com/Gisat/deck.gl-geotiff/issues/143) code review comments ([964a69d](https://github.com/Gisat/deck.gl-geotiff/commit/964a69d26acd1847ca2a6ed701bc29d65e8b36ac))
* Address PR [#143](https://github.com/Gisat/deck.gl-geotiff/issues/143) second code review comments ([4bbc8b9](https://github.com/Gisat/deck.gl-geotiff/commit/4bbc8b97e5773715230fe24c05ca81e447fdea9f))
* Address PR [#144](https://github.com/Gisat/deck.gl-geotiff/issues/144) code review comments ([6782557](https://github.com/Gisat/deck.gl-geotiff/commit/678255749436ccebfc4567a6f17a11de9c826793))
* Address PR [#145](https://github.com/Gisat/deck.gl-geotiff/issues/145) code review comments ([e088e18](https://github.com/Gisat/deck.gl-geotiff/commit/e088e18596164a2b55997f3cc2d578d4ce91a7d2))
* Apply proper null-coalescing operators in BitmapGenerator.getColorValue ([4e20524](https://github.com/Gisat/deck.gl-geotiff/commit/4e205240e1791fd2b6d9b0fa0b325f15deb45b46))
* **cog:** explicitly enable BlockedSource to restore HTTP block caching ([48b9b6c](https://github.com/Gisat/deck.gl-geotiff/commit/48b9b6cf88f505a9e94f5dbac79f5e6c06847621))
* **cog:** fix excessive request regression with concurrent caching and BlockedSource ([59ba96a](https://github.com/Gisat/deck.gl-geotiff/commit/59ba96a4f4fc59390e2d7aba1975b3815718cb35))
* Correct rangeMax calculation in BitmapGenerator.getColorValue ([10ca22e](https://github.com/Gisat/deck.gl-geotiff/commit/10ca22e1bfae1b1f3349cf2931948490ce0b62e1))
* **example:** update meshMaxError to 'auto' ([7c02487](https://github.com/Gisat/deck.gl-geotiff/commit/7c02487017026b3e7c7e802a563400c964fc4d6a))
* fix abort signal causing tile holes on zoom ([06c5266](https://github.com/Gisat/deck.gl-geotiff/commit/06c5266ec87b6ca2160ae636472066e3bded8f44))
* remove console.log spam and add abort guard in CogTiles ([1d1cdcf](https://github.com/Gisat/deck.gl-geotiff/commit/1d1cdcf023c29411fdf12ddc014358251b174688))
* Resolve RecoilRoot TypeScript type mismatch in example app ([de245d9](https://github.com/Gisat/deck.gl-geotiff/commit/de245d99ebb3937eb0c972d0d3a951889e99e313))
* resolve TypeScript build errors in CogTiles and CogBitmapLayer ([e713078](https://github.com/Gisat/deck.gl-geotiff/commit/e71307811d6e04579a05486a8248dca915d93dbd))
* unwrap single-error AggregateErrors for clearer diagnostics in tile fetch ([a0b3ea6](https://github.com/Gisat/deck.gl-geotiff/commit/a0b3ea611822b5808be19fadea0a5da89c6feb97))
* use NaN-aware noData detection across all generators ([ad7ed95](https://github.com/Gisat/deck.gl-geotiff/commit/ad7ed9501fed3239c06df36fd7312d845577a1f0))
* wire LRU eviction, fetchSize cache key, and debug log cleanup in CogTiles ([9d55c30](https://github.com/Gisat/deck.gl-geotiff/commit/9d55c3075872fcebfb5cd602e358065cd9594ae5))

### Performance Improvements

* Cache Swiss relief color LUT in BitmapGenerator ([79a5d11](https://github.com/Gisat/deck.gl-geotiff/commit/79a5d11abde44a2c0724ff359f9c45ea251cd67d))
* **cog:** add instance and image caching for multi-mode use cases ([3b35f3c](https://github.com/Gisat/deck.gl-geotiff/commit/3b35f3cbed3446e4b7cbb656e2c8e7d7c5f5cea3))
* Extract gradient computation helper in KernelGenerator ([e6dee01](https://github.com/Gisat/deck.gl-geotiff/commit/e6dee0128762a72c69c7f865ce477339b5cfec1a))
* optimize skirt edge deduplication with integer keys and inline processing ([2716af9](https://github.com/Gisat/deck.gl-geotiff/commit/2716af95ea5932cb505a1cb50955a16d49579362))
* replace O(n log n) sort with O(n) HashMap in skirt edge deduplication ([744e1e8](https://github.com/Gisat/deck.gl-geotiff/commit/744e1e8173c77b51d6dce06a8db3056890fd7533))

## [2.5.0-dev.6](https://github.com/Gisat/deck.gl-geotiff/compare/v2.5.0-dev.5...v2.5.0-dev.6) (2026-05-11)

### Features

* add per-type caching (raster/relief mask/TileResult), abort handling, and update plan ([9de1791](https://github.com/Gisat/deck.gl-geotiff/commit/9de1791f7a8a73b383d1135fc33f7b8407350be2))
* dynamic mesh max error based on zoom level ([83bbc79](https://github.com/Gisat/deck.gl-geotiff/commit/83bbc797fc7e461101b9f7607411b063014ab273))
* replace raster cache with Promise-based TileResult cache in CogTiles ([2cbd850](https://github.com/Gisat/deck.gl-geotiff/commit/2cbd850ef2a1d187dfcee403bf12494430afaf4d))
* **terrain:** default noDataCheck to 'full' and document border+center caveat ([a80c29d](https://github.com/Gisat/deck.gl-geotiff/commit/a80c29d33a986a8af66d09737cfcdae99ed47562))
* **terrain:** respect skipTexture and include in TileResult cache key ([321c2ea](https://github.com/Gisat/deck.gl-geotiff/commit/321c2ea08ad373a149e685c6daee8c7428ca8c26))
* **terrain:** skip tessellation for all-noData tiles ([ff24d73](https://github.com/Gisat/deck.gl-geotiff/commit/ff24d73aea128134b6c9032cbaae4e145657d8ca))

### Bug Fixes

* Address PR [#145](https://github.com/Gisat/deck.gl-geotiff/issues/145) code review comments ([e088e18](https://github.com/Gisat/deck.gl-geotiff/commit/e088e18596164a2b55997f3cc2d578d4ce91a7d2))
* resolve TypeScript build errors in CogTiles and CogBitmapLayer ([e713078](https://github.com/Gisat/deck.gl-geotiff/commit/e71307811d6e04579a05486a8248dca915d93dbd))
* unwrap single-error AggregateErrors for clearer diagnostics in tile fetch ([a0b3ea6](https://github.com/Gisat/deck.gl-geotiff/commit/a0b3ea611822b5808be19fadea0a5da89c6feb97))
* use NaN-aware noData detection across all generators ([ad7ed95](https://github.com/Gisat/deck.gl-geotiff/commit/ad7ed9501fed3239c06df36fd7312d845577a1f0))

## [2.5.0-dev.5](https://github.com/Gisat/deck.gl-geotiff/compare/v2.5.0-dev.4...v2.5.0-dev.5) (2026-05-06)

### Features

* add raster tile caching with LRU eviction to CogTiles ([8660328](https://github.com/Gisat/deck.gl-geotiff/commit/86603281b7c50b799ff31e2e6953dadd14bb9686))

### Bug Fixes

* Address PR [#144](https://github.com/Gisat/deck.gl-geotiff/issues/144) code review comments ([6782557](https://github.com/Gisat/deck.gl-geotiff/commit/678255749436ccebfc4567a6f17a11de9c826793))
* remove console.log spam and add abort guard in CogTiles ([1d1cdcf](https://github.com/Gisat/deck.gl-geotiff/commit/1d1cdcf023c29411fdf12ddc014358251b174688))
* wire LRU eviction, fetchSize cache key, and debug log cleanup in CogTiles ([9d55c30](https://github.com/Gisat/deck.gl-geotiff/commit/9d55c3075872fcebfb5cd602e358065cd9594ae5))

## [2.5.0-dev.4](https://github.com/Gisat/deck.gl-geotiff/compare/v2.5.0-dev.3...v2.5.0-dev.4) (2026-04-29)

### Features

* implement Item 3 - AbortSignal propagation for tile cancellation ([c288c4e](https://github.com/Gisat/deck.gl-geotiff/commit/c288c4eb6e01e93d6c831a7cac4519e54e57ed0c))

### Bug Fixes

* add abort guard before geo.getMap() in getTile ([67527b8](https://github.com/Gisat/deck.gl-geotiff/commit/67527b861b449c6770ae6b33364c45ed8d0026e3))
* Address PR [#143](https://github.com/Gisat/deck.gl-geotiff/issues/143) code review comments ([964a69d](https://github.com/Gisat/deck.gl-geotiff/commit/964a69d26acd1847ca2a6ed701bc29d65e8b36ac))
* Address PR [#143](https://github.com/Gisat/deck.gl-geotiff/issues/143) second code review comments ([4bbc8b9](https://github.com/Gisat/deck.gl-geotiff/commit/4bbc8b97e5773715230fe24c05ca81e447fdea9f))
* fix abort signal causing tile holes on zoom ([06c5266](https://github.com/Gisat/deck.gl-geotiff/commit/06c5266ec87b6ca2160ae636472066e3bded8f44))

## [2.5.0-dev.3](https://github.com/Gisat/deck.gl-geotiff/compare/v2.5.0-dev.2...v2.5.0-dev.3) (2026-04-28)

### Features

* add verticalExaggeration option to decouple visual exaggeration from unit conversion ([7d37465](https://github.com/Gisat/deck.gl-geotiff/commit/7d3746580d03c9a26c58e24bb0752d97638801b5))

### Bug Fixes

* Address PR [#142](https://github.com/Gisat/deck.gl-geotiff/issues/142) code review comments ([bc44a3e](https://github.com/Gisat/deck.gl-geotiff/commit/bc44a3edddf2b00db49e5f6b162d99d89a9d227a))

### Performance Improvements

* optimize skirt edge deduplication with integer keys and inline processing ([2716af9](https://github.com/Gisat/deck.gl-geotiff/commit/2716af95ea5932cb505a1cb50955a16d49579362))
* replace O(n log n) sort with O(n) HashMap in skirt edge deduplication ([744e1e8](https://github.com/Gisat/deck.gl-geotiff/commit/744e1e8173c77b51d6dce06a8db3056890fd7533))

## [2.5.0-dev.2](https://github.com/Gisat/deck.gl-geotiff/compare/v2.5.0-dev.1...v2.5.0-dev.2) (2026-04-20)

### Features

* implement visualization mode defaults, terrainColor, and LUT caching ([84db70f](https://github.com/Gisat/deck.gl-geotiff/commit/84db70f0701e1e726a36b3595a3be6045ac73f8b))

### Bug Fixes

* Address PR [#141](https://github.com/Gisat/deck.gl-geotiff/issues/141) code review comments ([fd50e3d](https://github.com/Gisat/deck.gl-geotiff/commit/fd50e3d2531d7b0296c73e1408183dbe929f6988))

## [2.5.0-dev.1](https://github.com/Gisat/deck.gl-geotiff/compare/v2.4.1-dev.1...v2.5.0-dev.1) (2026-04-20)

### Features

* Add disableLighting support to GeoImageOptions and CogTerrainLayer ([04ba032](https://github.com/Gisat/deck.gl-geotiff/commit/04ba032be7ace89823ffe85e8b7999e818eb4095))
* Add multi-mode terrain glaze example with interactive mode switching ([4711efd](https://github.com/Gisat/deck.gl-geotiff/commit/4711efdafa5fbbbef378dc635b9f351d09556066))
* Add Swiss relief demo & update documentation ([93febef](https://github.com/Gisat/deck.gl-geotiff/commit/93febefe861969a19175e547fff7624b86c9e8a1))
* Add Swiss relief types and multi-hillshade kernel ([297c0a8](https://github.com/Gisat/deck.gl-geotiff/commit/297c0a85fbd6019987ea29d92c4f374b9a66c512))
* Implement Swiss relief compositing in TerrainGenerator & BitmapGenerator ([a880677](https://github.com/Gisat/deck.gl-geotiff/commit/a8806772f171f89ed76c5df025cb8af5793d1853))

### Bug Fixes

* Add graceful error handling to CogBitmapLayer tile fetching ([e10cc5b](https://github.com/Gisat/deck.gl-geotiff/commit/e10cc5be93eb1be7332b49dada8d33c0a414a962))
* Address PR [#140](https://github.com/Gisat/deck.gl-geotiff/issues/140) code review comments ([b7918bf](https://github.com/Gisat/deck.gl-geotiff/commit/b7918bf6c57d5c31f61b6cf2141b34ca85916188)), closes [#98](https://github.com/Gisat/deck.gl-geotiff/issues/98)
* Apply proper null-coalescing operators in BitmapGenerator.getColorValue ([4e20524](https://github.com/Gisat/deck.gl-geotiff/commit/4e205240e1791fd2b6d9b0fa0b325f15deb45b46))
* Correct rangeMax calculation in BitmapGenerator.getColorValue ([10ca22e](https://github.com/Gisat/deck.gl-geotiff/commit/10ca22e1bfae1b1f3349cf2931948490ce0b62e1))
* Resolve RecoilRoot TypeScript type mismatch in example app ([de245d9](https://github.com/Gisat/deck.gl-geotiff/commit/de245d99ebb3937eb0c972d0d3a951889e99e313))

### Performance Improvements

* Cache Swiss relief color LUT in BitmapGenerator ([79a5d11](https://github.com/Gisat/deck.gl-geotiff/commit/79a5d11abde44a2c0724ff359f9c45ea251cd67d))
* Extract gradient computation helper in KernelGenerator ([e6dee01](https://github.com/Gisat/deck.gl-geotiff/commit/e6dee0128762a72c69c7f865ce477339b5cfec1a))

## [2.4.1-dev.1](https://github.com/Gisat/deck.gl-geotiff/compare/v2.4.0...v2.4.1-dev.1) (2026-04-17)

### Bug Fixes

* **cog:** explicitly enable BlockedSource to restore HTTP block caching ([48b9b6c](https://github.com/Gisat/deck.gl-geotiff/commit/48b9b6cf88f505a9e94f5dbac79f5e6c06847621))
* **cog:** fix excessive request regression with concurrent caching and BlockedSource ([59ba96a](https://github.com/Gisat/deck.gl-geotiff/commit/59ba96a4f4fc59390e2d7aba1975b3815718cb35))

### Performance Improvements

* **cog:** add instance and image caching for multi-mode use cases ([3b35f3c](https://github.com/Gisat/deck.gl-geotiff/commit/3b35f3cbed3446e4b7cbb656e2c8e7d7c5f5cea3))

## [2.4.0](https://github.com/Gisat/deck.gl-geotiff/compare/v2.3.0...v2.4.0) (2026-04-15)

### Features

* add type declarations for @mapbox/martini ([e007e53](https://github.com/Gisat/deck.gl-geotiff/commit/e007e534056b4f08ae181906b03287089973f651))
* **example:** add CogTerrainKernelExample with slope/hillshade mode switcher ([a682d29](https://github.com/Gisat/deck.gl-geotiff/commit/a682d29fccdd90df3a0b79774eecb4cb5df5c871))
* **terrain:** add kernel slope/hillshade analysis ([eb0193f](https://github.com/Gisat/deck.gl-geotiff/commit/eb0193fee0b939bebc00f99ba451bf6927ea062a))
* **terrain:** generate texture from elevation data in CogTerrainLayer ([0be43ea](https://github.com/Gisat/deck.gl-geotiff/commit/0be43eaf95a7789c4462890e6a8752537911406d)), closes [#91](https://github.com/Gisat/deck.gl-geotiff/issues/91)
* **types:** reorganize GeoImageOptions into groups and add TileResult.texture ([bdece6c](https://github.com/Gisat/deck.gl-geotiff/commit/bdece6cb6ed49a125df6973f812aab06beb58655))

### Bug Fixes

* add TypeScript type annotations and property initialization ([e6d6037](https://github.com/Gisat/deck.gl-geotiff/commit/e6d603722f2b1611a2f830da81936ccfb5b9f7f7))
* **bitmap:** respect useChannelIndex in 8-bit LUT loop for future multi-band support ([78ea36c](https://github.com/Gisat/deck.gl-geotiff/commit/78ea36c77cc7e4c9c1781eb34fb1600f249b9aef))
* **bitmap:** unify invalid/clipped value handling and remove obsolete debug logs ([1700e58](https://github.com/Gisat/deck.gl-geotiff/commit/1700e587cebe02eb98f4de03a26195f7c1904870))
* **CogTerrainLayer:** use props.tileSize for mesh sublayer ([d0b1e3e](https://github.com/Gisat/deck.gl-geotiff/commit/d0b1e3e882b2e4c831d9815fca0c8f66b488faab))
* **deps:** downgrade geotiff to 3.0.3 to resolve excessive request regression ([01839cf](https://github.com/Gisat/deck.gl-geotiff/commit/01839cfeb26654dc7d99ff1cd2e076d365f0bba3))
* remediate alerts 209 and 212 (brace-expansion@2.0.3, serialize-javascript@>=7.0.5) via root-level Yarn resolutions; update plan and lockfile ([d0ef4e6](https://github.com/Gisat/deck.gl-geotiff/commit/d0ef4e6e8439ccf98a9c10069dff9916e0934be5))
* remove security resolutions to debug npm publish failure ([d11e50d](https://github.com/Gisat/deck.gl-geotiff/commit/d11e50d9bfdc7b28a2f634648307a7b70f3dd01d))
* suppress intentional console.warn in TerrainGenerator ([65a7b44](https://github.com/Gisat/deck.gl-geotiff/commit/65a7b449fa12b4b98687eec88828fb38daa0066a))
* sync semantic-release OIDC updates to dev ([c71c1b1](https://github.com/Gisat/deck.gl-geotiff/commit/c71c1b17b5b884484182aa6dfe537db40fd2c580))
* **types,ts:** type fixes and param order ([ba1ec67](https://github.com/Gisat/deck.gl-geotiff/commit/ba1ec670027154dd29c557f195cdd047e35b8d3c))
* update dependency resolutions for security ([c71ee17](https://github.com/Gisat/deck.gl-geotiff/commit/c71ee171cd7c7928bd343b42f1876e2f9e425c61))
* use local semantic-release binary with explicit config flag ([fb972cd](https://github.com/Gisat/deck.gl-geotiff/commit/fb972cd21e217114e5954db1e136fda8f9e8893d))

## [2.4.0-dev.5](https://github.com/Gisat/deck.gl-geotiff/compare/v2.4.0-dev.4...v2.4.0-dev.5) (2026-04-09)

### Features

* add type declarations for @mapbox/martini ([e007e53](https://github.com/Gisat/deck.gl-geotiff/commit/e007e534056b4f08ae181906b03287089973f651))

### Bug Fixes

* add TypeScript type annotations and property initialization ([e6d6037](https://github.com/Gisat/deck.gl-geotiff/commit/e6d603722f2b1611a2f830da81936ccfb5b9f7f7))
* suppress intentional console.warn in TerrainGenerator ([65a7b44](https://github.com/Gisat/deck.gl-geotiff/commit/65a7b449fa12b4b98687eec88828fb38daa0066a))

## [2.4.0-dev.4](https://github.com/Gisat/deck.gl-geotiff/compare/v2.4.0-dev.3...v2.4.0-dev.4) (2026-04-02)

### Bug Fixes

* remove security resolutions to debug npm publish failure ([d11e50d](https://github.com/Gisat/deck.gl-geotiff/commit/d11e50d9bfdc7b28a2f634648307a7b70f3dd01d))

## [2.4.0-dev.3](https://github.com/Gisat/deck.gl-geotiff/compare/v2.4.0-dev.2...v2.4.0-dev.3) (2026-03-31)

### Bug Fixes

* remediate alerts 209 and 212 (brace-expansion@2.0.3, serialize-javascript@>=7.0.5) via root-level Yarn resolutions; update plan and lockfile ([d0ef4e6](https://github.com/Gisat/deck.gl-geotiff/commit/d0ef4e6e8439ccf98a9c10069dff9916e0934be5))
* update dependency resolutions for security ([c71ee17](https://github.com/Gisat/deck.gl-geotiff/commit/c71ee171cd7c7928bd343b42f1876e2f9e425c61))

## [2.4.0-dev.2](https://github.com/Gisat/deck.gl-geotiff/compare/v2.4.0-dev.1...v2.4.0-dev.2) (2026-03-30)

### Bug Fixes

* **bitmap:** respect useChannelIndex in 8-bit LUT loop for future multi-band support ([78ea36c](https://github.com/Gisat/deck.gl-geotiff/commit/78ea36c77cc7e4c9c1781eb34fb1600f249b9aef))
* **bitmap:** unify invalid/clipped value handling and remove obsolete debug logs ([1700e58](https://github.com/Gisat/deck.gl-geotiff/commit/1700e587cebe02eb98f4de03a26195f7c1904870))

## [2.4.0-dev.1](https://github.com/Gisat/deck.gl-geotiff/compare/v2.3.1-dev.1...v2.4.0-dev.1) (2026-03-23)

### Features

* **example:** add CogTerrainKernelExample with slope/hillshade mode switcher ([a682d29](https://github.com/Gisat/deck.gl-geotiff/commit/a682d29fccdd90df3a0b79774eecb4cb5df5c871))
* **terrain:** add kernel slope/hillshade analysis ([eb0193f](https://github.com/Gisat/deck.gl-geotiff/commit/eb0193fee0b939bebc00f99ba451bf6927ea062a))
* **terrain:** generate texture from elevation data in CogTerrainLayer ([0be43ea](https://github.com/Gisat/deck.gl-geotiff/commit/0be43eaf95a7789c4462890e6a8752537911406d)), closes [#91](https://github.com/Gisat/deck.gl-geotiff/issues/91)
* **types:** reorganize GeoImageOptions into groups and add TileResult.texture ([bdece6c](https://github.com/Gisat/deck.gl-geotiff/commit/bdece6cb6ed49a125df6973f812aab06beb58655))

### Bug Fixes

* **CogTerrainLayer:** use props.tileSize for mesh sublayer ([d0b1e3e](https://github.com/Gisat/deck.gl-geotiff/commit/d0b1e3e882b2e4c831d9815fca0c8f66b488faab))
* **types,ts:** type fixes and param order ([ba1ec67](https://github.com/Gisat/deck.gl-geotiff/commit/ba1ec670027154dd29c557f195cdd047e35b8d3c))

## [2.3.1-dev.1](https://github.com/Gisat/deck.gl-geotiff/compare/v2.3.0...v2.3.1-dev.1) (2026-03-20)

### Bug Fixes

* sync semantic-release OIDC updates to dev ([c71c1b1](https://github.com/Gisat/deck.gl-geotiff/commit/c71c1b17b5b884484182aa6dfe537db40fd2c580))
* use local semantic-release binary with explicit config flag ([fb972cd](https://github.com/Gisat/deck.gl-geotiff/commit/fb972cd21e217114e5954db1e136fda8f9e8893d))
