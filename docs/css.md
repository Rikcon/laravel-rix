# General CSS Compilation

-   [Basic Usage](#basic-usage)
-   [Post-processing: Prefixing and Minification](#post-processing-prefixing-and-minification)
-   [Advanced Usage](#advanced-usage)

### Basic Usage

Mix provides the `mix.css()` command for basic CSS compilation. Here's an example that imports the Normalize CSS library and adds a single rule.

```css
/* src/app.css */

@import '~normalize.css/normalize.css';

body {
    color: red;
}
```

We can now add CSS compilation to our `webpack.mix.js` file, like so:

```js
// webpack.mix.js
let mix = require('laravel-mix');

mix.css('src/app.css', 'dist');
```

Run webpack with `npx mix` and you'll find a `/dist/app.css` file that contains the full Normalize library, as well as your `body` rule.

Easy!

### Post-processing: Prefixing and Minification

After your CSS (or Sass, Less, Stylus) is compiled, Mix runs it through [LightningCSS](https://lightningcss.dev) to add vendor prefixes and, in production, to minify it. This applies to `mix.css()`/`mix.postCss()`, `mix.sass()`/`mix.less()`/`mix.stylus()`, stylesheets imported from JavaScript, and Vue `<style>` blocks.

By default, Mix uses Rspack's native [`builtin:lightningcss-loader`](https://rspack.rs/guide/builtin-loaders/lightningcss-loader), which runs in Rust instead of on Node's single JavaScript thread. On a large Laravel + Vue 2 app this made production builds about 6% faster than the PostCSS route.

| Setting | Effect |
| --- | --- |
| Vendor prefixes | For browsers with `>= 0.25%` usage. Disable with `mix.options({ autoprefixer: false })`. |
| Minification | In production only. Disable with `mix.options({ cssNano: false })`. |

#### When Mix uses PostCSS instead

Mix automatically falls back to `postcss-loader` (with the `postcss-lightningcss` plugin, so prefixing and minification stay the same) when PostCSS is actually needed:

-   you pass PostCSS plugins to Mix, globally with `mix.options({ postCss: [...] })` or per call with `mix.postCss(src, dest, [...])` / `mix.sass(src, dest, {}, [...])`, or
-   your project root has a PostCSS config: `postcss.config.*`, `.postcssrc*`, or a `"postcss"` key in `package.json`.

The fallback is decided per stylesheet, so plugins passed to one `mix.postCss()` call don't slow down the others.

#### Opting out

To always use `postcss-loader`, as Mix did before 8.0:

```js
mix.options({ nativeCss: false });
```

The two routes produce equivalent CSS, but not always byte-identical output: they're different builds of LightningCSS. For example, the native loader may wrap a selector list containing `:has()` in `:is(...)`.

### Advanced Usage

As you'll find in the next section, `mix.css()` is an alias for `mix.postCss()`. This means you have full access to the entire PostCSS plugin ecosystem as part of your compilation.

