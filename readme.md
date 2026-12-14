# Laravel Rix

<p align="center">
<a href="https://www.npmjs.com/package/@rikcon/laravel-rix"><img src="https://img.shields.io/node/v/@rikcon/laravel-rix.svg" alt="Node"></a>
<a href="https://www.npmjs.com/package/@rikcon/laravel-rix"><img src="https://img.shields.io/npm/v/@rikcon/laravel-rix.svg" alt="NPM"></a>
<a href="https://www.npmjs.com/package/@rikcon/laravel-rix"><img src="https://img.shields.io/npm/l/@rikcon/laravel-rix.svg" alt="License"></a>
</p>

## Introduction

Laravel Rix provides a clean, fluent API for defining asset build steps for your
applications, powered by [Rspack](https://rspack.rs). It supports the common CSS
and JavaScript pre-processors out of the box and aims to be a fast, drop-in
successor to the webpack-based [Laravel Mix](https://github.com/laravel-mix/laravel-mix).

The power of Rspack, distilled for the rest of us.

### Highlights

- **Rspack 2.3** under the hood instead of webpack — significantly faster builds.
- **Native JavaScript compilation**: Rspack's `builtin:swc-loader` compiles to ES5 instead of Babel, about 2.6× faster production builds in our measurements. Mix falls back to Babel automatically when your project has a Babel config or uses `mix.react()`/`mix.babelConfig()`; `mix.options({ nativeJs: false })` opts out, and **oxc** (`mix.oxc()`) is available as an alternative. See [How JavaScript Is Compiled](docs/javascript.md#how-javascript-is-compiled).
- **Persistent build cache**: repeat builds only redo what changed (an unchanged production build of a large app: 8.4 s → 1.8 s). Invalidated automatically when your config or dependencies change. See [Build Cache](docs/build-cache.md).
- **LightningCSS** for vendor prefixing and CSS minification, run natively by Rspack's `builtin:lightningcss-loader` (no PostCSS on the hot path). Mix falls back to PostCSS automatically when you use PostCSS plugins or a PostCSS config, and `mix.options({ nativeCss: false })` opts out. See [CSS post-processing](docs/css.md#post-processing-prefixing-and-minification).
- The familiar Mix fluent API — `mix.js()`, `mix.sass()`, `mix.vue()`, etc.

## Requirements

- **Node.js >= 24.15**

## Installation

```bash
npm install --save-dev @rikcon/laravel-rix
```

Your `webpack.mix.js` and the `mix` CLI command work as before — only the
import changes:

```js
const mix = require('@rikcon/laravel-rix');

mix.js('resources/js/app.js', 'public/js')
    .vue({ version: 2 })
    .sass('resources/sass/app.scss', 'public/css')
    .version();
```

## Upgrading from 7.x

8.0 is a major release. Most projects need no changes, but check these:

- **Node.js 24.15+** is required.
- **Babel 8**: Mix now uses Babel only when your project needs it (a Babel config, `mix.react()`, `mix.babelConfig()`). If it does, your Babel plugins and options must be Babel 8 compatible.
- **New defaults**: JavaScript is compiled with Rspack's native swc loader, CSS is post-processed with its native LightningCSS loader, and builds are cached in `node_modules/.cache/laravel-rix`. Opt out with `mix.options({ nativeJs: false, nativeCss: false, cache: false })`.

See the [CHANGELOG](CHANGELOG.md) for details and migration notes.

## Documentation

This project is a fork of Laravel Mix; the original
[Laravel Mix documentation](https://laravel-mix.com) remains a useful reference
for the shared fluent API. Rix-specific differences (Rspack, oxc, LightningCSS)
are noted in this repository.

## License

Laravel Rix is open-sourced software licensed under the
[MIT license](http://opensource.org/licenses/MIT). It is a fork of
[Laravel Mix](https://github.com/laravel-mix/laravel-mix) by Jeffrey Way.
