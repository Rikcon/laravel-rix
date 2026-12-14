# Changelog

## 8.0.0 (2026-12-14)

### Changed (breaking)

- **Node.js >= 24.15** is required (was >= 24.0), for `node-notifier` 12.
- Upgraded to **Babel 8** (`@babel/core`, `@babel/preset-env`, `@babel/preset-react` 8). Babel 8 is ESM-only and requires Node.js 22.18+ / 24.11+ (Mix already requires 24.15+).
- Mix's default Babel config is now just `@babel/preset-env` (`modules: false`, `forceAllTransforms: true`). Removed from the defaults:
    - `@babel/plugin-syntax-dynamic-import` and `@babel/plugin-proposal-object-rest-spread`: the parser and `preset-env` already handle `import()` and object rest/spread, and both plugins refuse to load on Babel 8.
    - `@babel/plugin-transform-runtime` (`helpers: false`): Babel 8 removed that option. Helpers (including the async/generator runtime) are still inlined, so compiled output is equivalent (only helper variable names differ).
- `mix.react()` now auto-installs `@babel/preset-react@^8` and asks you to upgrade an existing 7.x preset.
- The `@babel/plugin-syntax-dynamic-import` peer dependency was removed.
- TypeScript: Babel option types now come from Babel 8's own `InputOptions` (Babel 7's `TransformOptions` no longer exists).
- **JavaScript is compiled with Rspack's native `builtin:swc-loader` by default** (new `nativeJs` option, default `true`), down to ES5 like Mix's Babel setup. Mix falls back to `babel-loader` automatically when the project has a Babel config (`babel.config.*`, `.babelrc*`, or a `"babel"` key in `package.json`), when Babel options come from `mix.babelConfig()` or a component (`mix.react()`, `mix.preact()`, extensions), or when `mix.oxc()` is used. Output is equivalent but not byte-identical to Babel's. Set `mix.options({ nativeJs: false })` to keep the previous behaviour.
- **Rspack's persistent build cache is enabled by default** (new `cache` option, default `true`), stored in `node_modules/.cache/laravel-rix/<mode>`. `cache.version` is a fingerprint of the final build config, because Rspack doesn't key cached modules by loader options (otherwise e.g. toggling `autoprefixer` served stale CSS). Disable with `mix.options({ cache: false })`; a `cache` you set yourself is left alone. See [Build Cache](docs/build-cache.md).
- **CSS post-processing uses the native LightningCSS loader by default** (new `nativeCss` option, default `true`). Mix falls back to `postcss-loader` automatically when PostCSS plugins are passed to Mix or the project root has a PostCSS config (`postcss.config.*`, `.postcssrc*`, or a `"postcss"` key in `package.json`). Output is equivalent but not always byte-identical (e.g. a selector list containing `:has()` may be wrapped in `:is(...)`). Set `mix.options({ nativeCss: false })` to keep the previous behaviour.

### Changed

- Rspack 2.0 → **2.3** (`@rspack/core` and `@rspack/cli` 2.3.7, `@rspack/dev-server` 2.2.3). The `@rspack/core`/`@rspack/cli` peer range is now `^2.3.0`.
- OS notifications now use a built-in plugin on `node-notifier` 12, whose `terminal-notifier` runs natively on Apple Silicon. `webpack-notifier` bundled an Intel-only build that needs Rosetta, which macOS 28 removes. The notification icon, broken since the rename, is fixed too.
- File watching for tasks (`mix.copy()`, `mix.combine()`, ...) uses chokidar 6. Editors that save through a temp file and rename are handled natively; polling uses chokidar's `backend: 'polling'`.
- Dependencies refreshed, including oxc-transform 0.138, sass-embedded 1.109, lightningcss 1.33, dotenv 18, glob 15 and chalk 6.

### Removed

- The `webpack-notifier` dependency (replaced by the built-in notifier).

### Performance

- CSS is now prefixed and minified by Rspack's native `builtin:lightningcss-loader` instead of `postcss-loader` + `postcss-lightningcss`, taking that work off Node's single JS thread: about 6% faster production builds on a large Laravel + Vue 2 app (~2,900 SFCs). See [CSS post-processing](docs/css.md#post-processing-prefixing-and-minification).
- Vue 2.7: Mix no longer keeps every single-file component's Babel AST alive for the whole build. vue-loader 15 caches each `compileScript()` result (including the script's AST) and never releases it; Mix now drops the unused ASTs. On a project with ~2,900 SFCs this cut the build's JS heap by about 23% (1,079 → 835 MB) and lowered peak memory, with byte-identical output. Vue 2.6 and Vue 3 are unaffected.
- Native JavaScript compilation: a production build of a large Laravel + Vue 2 app (~2,900 SFCs) took about 8.3 s instead of about 22 s with Babel (cold), with less than half the JS heap. See [How JavaScript Is Compiled](docs/javascript.md#how-javascript-is-compiled).
- Persistent cache on the same app: an unchanged production build took 1.8 s instead of 8.4 s, 4.2–4.8 s after editing one component, and `mix watch` started in 4.0 s instead of 12.9 s.
- Upstream upgrades (Rspack 2.3, oxc 0.138 and others) made that app's production build about 19% faster than 7.3.1 with `mix.oxc()`, and about 21% faster on the Babel path.

### Migrating your own Babel config

Your `.babelrc` / `babel.config.js` / `mix.babelConfig()` is merged into Mix's config, so it must be Babel 8 compatible:

- Babel 7 plugins that call `api.assertVersion(7)` (most `@babel/plugin-proposal-*` and `@babel/plugin-syntax-*` packages) fail to load. Remove them if their syntax is now standard, or upgrade them to v8.
- `@babel/preset-env`: `useBuiltIns` / `corejs` are removed (use `babel-plugin-polyfill-corejs3`), as are `loose` / `spec` (use top-level `assumptions`) and `bugfixes` (always on).
- `@babel/plugin-transform-runtime`: `helpers`, `regenerator`, `corejs` and `useESModules` are removed.
- If your own config replaces Mix's `@babel/preset-env` entry without `forceAllTransforms`, note that Babel 8's default `targets` is `defaults` (Babel 7 compiled for all browsers). Set `targets` or add a `.browserslistrc`.
- See the [Babel 8 migration guide](https://babeljs.io/docs/v8-migration).

## 7.2.0

### Changed

- Replaced **cssnano + autoprefixer** with **LightningCSS** via `postcss-lightningcss` — significantly faster CSS processing, autoprefixing, and minification in a single native pass
- Replaced **sass** (Dart Sass JS) with **sass-embedded** — native binary compilation, much faster for large projects
- Upgraded **sass-loader** from v12 to v16 for sass-embedded support
- `autoprefixer: false` and `cssNano: false` config options continue to work (they control LightningCSS behavior)

### Notes

- LightningCSS may produce slightly different CSS output than cssnano (e.g., color normalization `black` → `#000`, quoted URLs)

## 7.1.0

### Added

- New `mix.oxc()` command — opt-in replacement for `babel-loader` using [oxc-transform](https://oxc.rs/docs/guide/usage/transformer.html) for significantly faster JS/TS compilation
- Auto-detects `mix.react()` and `mix.preact()` and configures JSX transformation automatically
- Removes `ts-loader` when active — oxc handles TypeScript natively
- Added `oxc-webpack-loader`, `oxc-transform`, and `@oxc-project/runtime` as dependencies
- TypeScript type definitions for `mix.oxc()` and `OxcConfig`

### Usage

```js
// Basic — replaces babel-loader with oxc across all JS rules
mix.js('src/app.js', 'dist').oxc();

// With React
mix.js('src/app.js', 'dist').react().oxc();

// With custom options
mix.js('src/app.js', 'dist').oxc({ target: 'es2020' });
```

### Notes

- `mix.babelConfig()`, `.babelrc`, and component `babelConfig()` methods are bypassed when oxc is active — oxc uses its own configuration format
- This is an opt-in feature; existing babel-loader behavior is unchanged unless `mix.oxc()` is called

## 7.0.0

### Changed

- Transitioned to Rspack-compatible architecture

## 6.0.14

- `BabelConfig.fetchBabelRc` / `static BabelConfig.default` / `static BabelConfig.generate` have all been deprecated. They are no longer used by Mix itself but remain for backwards compatability.
- `MixDefinitionsPlugin.getDefinitions` and `static MixDefinitionsPlugin.build` have been deprecated. They are no longer used by Mix itself but remain for backwards compatability.
- `static Chunks._instance` / `static Chunks.instance()` / `static Chunks.reset()` are now deprecated and will be removed in a future release.
- The static methods on `HotReloading` are now deprecated. They have been replaced with instance methods.
- The use of the globals `Mix`, `Config`, and `webpackConfig` are now deprecated and will warn on use in Mix v7.

We are working toward an API for access to `Mix` for extensions that does not assume that it is a global or that it is the same instance in all cases.

In the mean time:

- Uses of `Chunks.instance()` may be replaced with `Mix.chunks`
- Uses of `Config` may be replaced with `Mix.config`
- Uses of `webpackConfig` may be replaced with `Mix.webpackConfig`
- Uses of `HotReloading.*` methods `Mix.hot.*`

## 6.0

[View upgrade guide.](https://github.com/JeffreyWay/laravel-mix/blob/master/UPGRADE.md)

### Added

- Support for webpack 5
- New `npx mix` executable for triggering your build
- Support for Vue 3 applications
- Support for PostCSS 8
- New `mix.vue()` and `mix.react()` commands
- New `mix.alias()` command ([Learn More](https://github.com/JeffreyWay/laravel-mix/blob/master/docs/aliases.md))
- Support for changing the webpack manifest output path ([Learn More](https://github.com/JeffreyWay/laravel-mix/blob/master/docs/extract.md#customizing-the-runtime-chunk-manifestjs-path))
- New `mix.before()` hook ([Learn More](https://github.com/JeffreyWay/laravel-mix/blob/master/docs/event-hooks.md#run-a-function-before-webpack-compiles))
- Improved `mix.combine()` wildcard support
- Improved `mix.extract()` priority and tree-shaking logic

### Changed

- Fixed "empty CSS file" extraction bug when using dynamic imports
- Fixed `mix.ts()` TypeScript bug that skipped Babel transformation in certain cases
- Fixed and improved PostCSS plugin autoloading and merging
- Fixed an issue related to hot module reloading when versioning is enabled
- Added TypeScript types for API
