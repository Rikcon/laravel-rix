# Autoprefixer

- [Basic Usage](#basic-usage)
- [Which Browsers Are Targeted](#which-browsers-are-targeted)
- [Disable Vendor Prefixing](#disable-vendor-prefixing)

By default, Mix adds any vendor prefixes your CSS needs, so you can write standard CSS and leave the browser-specific variants to the build. Laravel Rix does this with [LightningCSS](https://lightningcss.dev) rather than the Autoprefixer PostCSS plugin (the option is still called `autoprefixer` for compatibility). It normally runs as Rspack's native `builtin:lightningcss-loader`; see [CSS post-processing](css.md#post-processing-prefixing-and-minification).

### Basic Usage

Assuming your CSS entry file is:

```css
/* src/app.css */

.card {
    user-select: none;
}
```

If you add CSS compilation to your `webpack.mix.js` file...

```js
// webpack.mix.js

mix.css('src/app.css', 'dist');
```

The generated file includes the prefixes needed by the targeted browsers:

```css
/* dist/app.css */

.card {
  -webkit-user-select: none;
  user-select: none;
}
```

### Which Browsers Are Targeted

Prefixes are added for browsers with at least 0.25% global usage (the Browserslist query `>= .25%`).

Unlike the original Laravel Mix, Autoprefixer options passed through `mix.options({ autoprefixer: { ... } })` are **not read**. Any object value simply means "prefixing on".

### Disable Vendor Prefixing

If you wish to disable prefixing entirely, set `autoprefixer` to `false`. Production minification is controlled separately, with `cssNano`.

```js
mix.postCss('src/app.css', 'dist')
   .options({ autoprefixer: false });
```
