import test from 'ava';
import path from 'path';

import { context } from '../helpers/test.js';
import PersistentCache from '../../src/builder/PersistentCache.js';

test.serial('the persistent cache is enabled by default', async t => {
    const { mix, webpack } = context(t);

    mix.js('test/fixtures/app/src/js/app.js', 'js');

    /** @type {any} */
    const config = await webpack.buildConfig();

    t.is(config.cache.type, 'persistent');
    t.regex(config.cache.version, /^[0-9a-f]{16}$/);
    t.is(config.cache.storage.type, 'filesystem');
    t.true(
        config.cache.storage.directory.endsWith(
            path.join('node_modules', '.cache', 'laravel-rix', 'development')
        )
    );
});

test.serial('production builds use their own cache directory', async t => {
    const { mix, webpack } = context(t);

    mix.options({ production: true });
    mix.js('test/fixtures/app/src/js/app.js', 'js');

    /** @type {any} */
    const config = await webpack.buildConfig();

    t.true(
        config.cache.storage.directory.endsWith(path.join('laravel-rix', 'production'))
    );
});

test.serial('existing project config files become build dependencies', async t => {
    const ctx = context(t);

    await ctx
        .fs()
        .stub({ 'package.json': '{"name":"app"}', '.browserslistrc': 'defaults' });
    ctx.mix.js('test/fixtures/app/src/js/app.js', 'js');

    /** @type {any} */
    const config = await ctx.webpack.buildConfig();
    const deps = config.cache.buildDependencies.map((/** @type {string} */ f) =>
        path.basename(f)
    );

    t.true(deps.includes('package.json'));
    t.true(deps.includes('.browserslistrc'));
    // Files that don't exist are not listed.
    t.false(deps.includes('yarn.lock'));
});

test('the fingerprint is stable, and changes when a loader option changes', t => {
    const base = () => ({
        mode: /** @type {const} */ ('production'),
        module: {
            rules: [
                {
                    test: /\.css$/,
                    use: [
                        {
                            loader: 'builtin:lightningcss-loader',
                            options: { targets: '>= .25%', minify: true }
                        }
                    ]
                }
            ]
        }
    });

    t.is(PersistentCache.fingerprint(base()), PersistentCache.fingerprint(base()));

    // Rspack doesn't key cached modules by loader options, so the version must.
    const noPrefix = base();
    // @ts-ignore
    delete noPrefix.module.rules[0].use[0].options.targets;

    t.not(PersistentCache.fingerprint(base()), PersistentCache.fingerprint(noPrefix));
    t.not(
        PersistentCache.fingerprint(base()),
        PersistentCache.fingerprint({ ...base(), mode: 'development' })
    );
});

test.serial('mix.options({ cache: false }) disables the cache', async t => {
    const { mix, webpack } = context(t);

    mix.options({ cache: false });
    mix.js('test/fixtures/app/src/js/app.js', 'js');

    t.is((await webpack.buildConfig()).cache, undefined);
});

test.serial('a cache set by the user is left alone', async t => {
    const { mix, webpack } = context(t);

    mix.js('test/fixtures/app/src/js/app.js', 'js');
    mix.webpackConfig({ cache: false });

    t.is((await webpack.buildConfig()).cache, false);
});
