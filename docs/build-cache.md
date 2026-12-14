# Build Cache

-   [How It Works](#how-it-works)
-   [When the Cache Is Invalidated](#when-the-cache-is-invalidated)
-   [CI](#ci)
-   [Disable the Cache](#disable-the-cache)
-   [Clearing the Cache](#clearing-the-cache)

Laravel Rix enables Rspack's [persistent cache](https://rspack.rs/config/cache) by default. Repeat builds then only redo the work for what changed, including the first build of a `mix watch` session.

On a large Laravel + Vue 2 app (~2,900 single-file components):

| Build | Without cache | With cache |
| --- | --- | --- |
| Production, nothing changed | 8.4 s | **1.8 s** |
| Production, one component edited | 8.4 s | **4.2–4.8 s** |
| `mix watch` start-up | 12.9 s | **4.0 s** |

### How It Works

The cache lives in `node_modules/.cache/laravel-rix/`, with one directory per kind of build (`production`, `development`, `development-hot`), so switching between `npx mix`, `npx mix --production` and `npx mix watch --hot` doesn't throw the other caches away. Expect a few hundred MB on disk for a large app.

### When the Cache Is Invalidated

You don't need to clear the cache yourself. A build starts from scratch when any of these change:

-   **The build config Mix generates**: rules and loader options, resolve and optimization settings, mode, plugins, and the Mix and Rspack versions. Changing an option such as `mix.options({ autoprefixer: false })` is therefore picked up.
-   **Project files**: `webpack.mix.js` (and the files it `require`s, such as `webpack.config.js`), `package.json`, your lockfile, `tsconfig.json`, and Babel, PostCSS and Browserslist configs.

Changes to your source files and to `MIX_*` environment values only rebuild the affected modules.

### CI

To benefit in CI, persist `node_modules/.cache/laravel-rix` between runs. For example, with GitHub Actions:

```yaml
- uses: actions/cache@v4
  with:
      path: node_modules/.cache/laravel-rix
      key: rix-${{ runner.os }}-${{ hashFiles('package-lock.json', 'webpack.mix.js') }}
      restore-keys: rix-${{ runner.os }}-
```

### Disable the Cache

```js
mix.options({ cache: false });
```

If you set Rspack's `cache` option yourself (through `mix.webpackConfig()` or `mix.override()`), Mix leaves it alone.

### Clearing the Cache

If you suspect stale output, for example after changing a plugin's options in a way Mix can't see, delete the cache directory:

```bash
rm -rf node_modules/.cache/laravel-rix
```
