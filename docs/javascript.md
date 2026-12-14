# JavaScript

-   [Basic Usage](#basic-usage)
-   [How JavaScript Is Compiled](#how-javascript-is-compiled)
-   [TypeScript Support](#typescript-support)

### Basic Usage

```js
mix.js('src/app.js', 'dist/app.js');
```

With a single method call, Laravel Mix allows you to trigger a variety of powerful actions.

-   Compile the latest JavaScript syntax down to ES5 (with Rspack's native swc, or Babel when your project needs it).
-   Trigger hot module replacement (via the `npx mix watch --hot` command).
-   Enable tree-shaking (where supported) for smaller builds.
-   Automatically optimizate and minify, when building for production (`npx mix --production`).

```js
let mix = require('laravel-mix');

// 1. Compile src/app.js to dist/app.js
mix.js('src/app.js', 'dist');

// 2. Compile src/app.js to dist/foo.js
mix.js('src/app.js', 'dist/foo.js');

// 3. Merge and compile multiple scripts to dist/app.js
mix.js(['src/app.js', 'src/another.js'], 'dist/app.js');

// 4. Compile src/app.js to dist/app.js and src/forum.js to dist/forum.js
mix.js('src/app.js', 'dist/').js('src/forum.js', 'dist/');
```

### How JavaScript Is Compiled

By default, Mix compiles your scripts with Rspack's native [`builtin:swc-loader`](https://rspack.rs/guide/builtin-loaders/swc-loader) down to **ES5**, the same output level as Mix's Babel setup. It runs in Rust and in parallel, so it's much faster than Babel: on a large Laravel + Vue 2 app (~2,900 single-file components) a production build took **about 8.3 s instead of about 22 s** with Babel, using less than half the JavaScript heap.

#### When Mix uses Babel instead

Mix automatically falls back to `babel-loader` when Babel is actually needed:

-   your project has a Babel config: `babel.config.*`, `.babelrc*`, or a `"babel"` key in `package.json`,
-   you pass Babel options with `mix.babelConfig()`, or
-   a component or extension adds Babel config. For example, `mix.react()` and `mix.preact()` set up JSX and fast refresh through Babel.

To always use Babel, as Mix did before 8.0:

```js
mix.options({ nativeJs: false });
```

#### oxc

`mix.oxc()` swaps the JavaScript loader for [oxc](https://oxc.rs), another native compiler. It's about as fast as the default, and it outputs **ES2015** (so smaller bundles) unless you pass a different target: `mix.oxc({ target: 'es2020' })`. Your Babel config is ignored while oxc is active, and React/Preact JSX is detected automatically.

```js
mix.js('resources/js/app.js', 'public/js').vue({ version: 2 });

mix.oxc();
```

### Typescript Support

Laravel Mix also ships with basic Typescript support. Simply update your `mix.js()` call to `mix.ts()`, and then use the exact same set of arguments.

```js
mix.ts('src/app.ts', 'dist');
```

Of course, you'll still want to handle any TypeScript-specific tweaks like creating a `tsconfig.json` file and installing [DefinitelyTyped](https://github.com/DefinitelyTyped/DefinitelyTyped), but everything else should be taken care of.
