# JavaScript

-   [Basic Usage](#basic-usage)
-   [Faster Builds with oxc](#faster-builds-with-oxc)
-   [TypeScript Support](#typescript-support)

### Basic Usage

```js
mix.js('src/app.js', 'dist/app.js');
```

With a single method call, Laravel Mix allows you to trigger a variety of powerful actions.

-   Compile the [latest JavaScript syntax](https://babeljs.io/docs/en/babel-preset-env).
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

### Faster Builds with oxc

By default, `mix.js()` compiles your scripts with Babel. Babel is flexible, but it is by far the slowest part of a typical build. Calling `mix.oxc()` swaps Babel for [oxc](https://oxc.rs), a native compiler, and is the single biggest speed-up available:

```js
mix.js('resources/js/app.js', 'public/js').vue({ version: 2 });

mix.oxc();
```

On a large Laravel + Vue 2 app (~2,900 single-file components), a production build took **23.6 s** with Babel and **8.9 s** with `mix.oxc()`, with lower peak memory.

Things to know before switching:

-   **Your Babel config is ignored.** `.babelrc`, `babel.config.*`, `mix.babelConfig()` and extensions' `babelConfig()` don't apply while oxc is active. If you rely on custom Babel plugins, stay on Babel.
-   **Output targets ES2015** by default (Babel builds, by contrast, compile everything down to ES5). Pass a different target if you need one: `mix.oxc({ target: 'es2020' })`.
-   **React and Preact JSX** are detected automatically. TypeScript is handled natively, so `ts-loader` isn't used.

### Typescript Support

Laravel Mix also ships with basic Typescript support. Simply update your `mix.js()` call to `mix.ts()`, and then use the exact same set of arguments.

```js
mix.ts('src/app.ts', 'dist');
```

Of course, you'll still want to handle any TypeScript-specific tweaks like creating a `tsconfig.json` file and installing [DefinitelyTyped](https://github.com/DefinitelyTyped/DefinitelyTyped), but everything else should be taken care of.
