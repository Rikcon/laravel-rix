import test from 'ava';
import fs from 'fs-extra';

import { context as baseContext } from '../helpers/test.js';

/**
 * The shared test context disables autoprefixer to save time; restore Mix's
 * real default (prefixing on) so these tests see production behaviour.
 *
 * @param {import('ava').ExecutionContext} t
 */
function context(t) {
    const ctx = baseContext(t);

    ctx.mix.options({ autoprefixer: {} });

    return ctx;
}

/**
 * Loader names used by the rule whose `test` mentions `file`.
 *
 * @param {any} config
 * @param {string} file
 * @returns {string[]}
 */
function loadersFor(config, file) {
    const rule = config.module.rules.find(
        (/** @type {any} */ r) => r && String(r.test).includes(file)
    );

    if (!rule) {
        throw new Error(`No rule found for ${file}`);
    }

    return (rule.use || []).map((/** @type {any} */ use) =>
        typeof use === 'string' ? use : use.loader
    );
}

/** @param {string[]} loaders */
const usesNative = loaders => loaders.includes('builtin:lightningcss-loader');
/** @param {string[]} loaders */
const usesPostCss = loaders => loaders.some(name => /postcss-loader/.test(name));

/**
 * Compile `input` through mix.postCss() and return the emitted CSS.
 *
 * @param {import('ava').ExecutionContext} t
 * @param {string} input
 * @param {(mix: any) => void} [prepare]
 */
async function compileCss(t, input, prepare) {
    const ctx = context(t);

    ctx.mix.setPublicPath('./');
    if (prepare) prepare(ctx.mix);

    await ctx.fs().stub({ 'stubs/native.css': input });

    ctx.mix.postCss('stubs/native.css', 'css');

    const config = await ctx.webpack.buildConfig();
    const loaders = loadersFor(config, 'native.css');

    await ctx.webpack.compile();

    return { loaders, css: await fs.readFile('css/native.css', 'utf8') };
}

test.serial('it uses the native LightningCSS loader by default', async t => {
    const { loaders, css } = await compileCss(t, 'div { user-select: none; }', mix =>
        mix.options({ production: true })
    );

    t.true(usesNative(loaders));
    t.false(usesPostCss(loaders));

    // Prefixed for ">= .25%" and minified in production, like the PostCSS path.
    t.is(css.trim(), 'div{-webkit-user-select:none;user-select:none}');
});

test.serial('the native loader minifies in production', async t => {
    const { css } = await compileCss(
        t,
        '.hello { color: blue; font-weight: bold; }',
        mix => mix.options({ production: true })
    );

    t.is(css.trim(), '.hello{color:#00f;font-weight:700}');
});

test.serial(
    'the native loader respects autoprefixer: false (no targets, still minifies)',
    async t => {
        const { mix, webpack } = context(t);

        mix.options({ production: true, autoprefixer: false });
        mix.postCss('stubs/a.css', 'css');
        /** @type {any} */
        const noPrefix = /** @type {any} */ (await webpack.buildConfig()).module.rules;
        const loader = noPrefix
            .find((/** @type {any} */ r) => r && String(r.test).includes('a.css'))
            .use.find(
                (/** @type {any} */ u) => u.loader === 'builtin:lightningcss-loader'
            );

        t.is(loader.options.targets, undefined);
        t.true(loader.options.minify);
    }
);

test.serial(
    'no transform loader is added when prefixing and minifying are off',
    async t => {
        const { mix, webpack } = context(t);

        mix.options({ production: true, autoprefixer: false, cssNano: false });
        mix.postCss('stubs/a.css', 'css');

        const loaders = loadersFor(await webpack.buildConfig(), 'a.css');

        t.false(usesNative(loaders));
        t.false(usesPostCss(loaders));
    }
);

test.serial('mix.options({ nativeCss: false }) opts out', async t => {
    const { mix, webpack } = context(t);

    mix.options({ nativeCss: false });
    mix.postCss('stubs/a.css', 'css');

    const loaders = loadersFor(await webpack.buildConfig(), 'a.css');

    t.true(usesPostCss(loaders));
    t.false(usesNative(loaders));
});

test.serial('it falls back to postcss-loader for global PostCSS plugins', async t => {
    const { mix, webpack } = context(t);

    mix.options({ postCss: [{ postcssPlugin: 'stub' }] });
    mix.postCss('stubs/a.css', 'css');

    t.true(usesPostCss(loadersFor(await webpack.buildConfig(), 'a.css')));
});

test.serial('it falls back to postcss-loader for per-call PostCSS plugins', async t => {
    const { mix, webpack } = context(t);

    mix.postCss('stubs/a.css', 'css', [{ postcssPlugin: 'stub' }]);
    mix.postCss('stubs/b.css', 'css');

    /** @type {any} */
    const config = await webpack.buildConfig();

    t.true(usesPostCss(loadersFor(config, 'a.css')));
    // Only the call with plugins needs PostCSS.
    t.true(usesNative(loadersFor(config, 'b.css')));
});

for (const [label, files] of /** @type {[string, Record<string, string>][]} */ ([
    ['postcss.config.cjs', { 'postcss.config.cjs': 'module.exports = { plugins: [] };' }],
    ['.postcssrc.json', { '.postcssrc.json': '{ "plugins": {} }' }],
    [
        'a "postcss" key in package.json',
        { 'package.json': JSON.stringify({ name: 'app', postcss: { plugins: {} } }) }
    ]
])) {
    test.serial(
        `it falls back to postcss-loader when the project has ${label}`,
        async t => {
            const { mix, webpack } = context(t);

            await context(t).fs().stub(files);
            mix.postCss('stubs/a.css', 'css');

            t.true(usesPostCss(loadersFor(await webpack.buildConfig(), 'a.css')));
        }
    );
}

test.serial(
    'Sass entries and generic stylesheet rules use the native loader too',
    async t => {
        const { mix, webpack } = context(t);

        mix.sass('test/fixtures/app/src/sass/app.scss', 'css');

        /** @type {any} */
        /** @type {any} */
        const config = await webpack.buildConfig();
        const sassEntry = loadersFor(config, 'app.scss');

        t.true(usesNative(sassEntry));

        // Generic .scss rule (used for imports and Vue <style lang="scss">).
        const generic = config.module.rules.find(
            (/** @type {any} */ r) => r && String(r.test) === String(/\.scss$/)
        );
        const genericLoaders = generic.oneOf.flatMap((/** @type {any} */ r) =>
            (r.use || []).map((/** @type {any} */ u) =>
                typeof u === 'string' ? u : u.loader
            )
        );

        t.true(usesNative(genericLoaders));
        t.false(usesPostCss(genericLoaders));
    }
);
