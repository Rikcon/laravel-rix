const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

/**
 * Project files whose changes must invalidate the cache. Rspack follows the
 * `require()`s of JS files listed here (e.g. webpack.mix.js -> webpack.config.js).
 */
const PROJECT_DEPENDENCIES = [
    'package.json',
    'package-lock.json',
    'npm-shrinkwrap.json',
    'yarn.lock',
    'pnpm-lock.yaml',
    'bun.lock',
    'bun.lockb',
    'tsconfig.json',
    '.browserslistrc',
    'browserslist',
    'babel.config.js',
    'babel.config.cjs',
    'babel.config.mjs',
    'babel.config.json',
    '.babelrc',
    '.babelrc.js',
    '.babelrc.cjs',
    '.babelrc.mjs',
    '.babelrc.json',
    'postcss.config.js',
    'postcss.config.cjs',
    'postcss.config.mjs',
    '.postcssrc',
    '.postcssrc.json',
    '.postcssrc.js',
    '.postcssrc.cjs',
    '.postcssrc.mjs'
];

/**
 * Enables Rspack's persistent (filesystem) cache, so repeat builds only
 * redo what changed: on a large Laravel + Vue 2 app an unchanged production
 * build went from ~8.4 s to ~1.8 s, and ~4.2 s after editing one component.
 *
 * Rspack keys cached module builds by a loader's position in the rules, not by
 * its options, so changing e.g. `autoprefixer` would otherwise reuse stale
 * output. `cache.version` is therefore a fingerprint of the final config:
 * any change to rules, loader options, resolve, optimization, mode, plugins or
 * the Mix/Rspack versions starts a fresh cache.
 *
 * Disable with `mix.options({ cache: false })`. A `cache` set by the user via
 * mix.webpackConfig() / mix.override() is left alone.
 */
class PersistentCache {
    /**
     * @param {import('../Mix')} mix
     */
    constructor(mix) {
        this.mix = mix;
    }

    /**
     * @param {import('webpack').Configuration} config
     */
    apply(config) {
        if (this.mix.config.cache === false || config.cache !== undefined) {
            return config;
        }

        // Rspack's persistent cache options aren't in webpack's types.
        config.cache = /** @type {any} */ ({
            type: 'persistent',
            version: PersistentCache.fingerprint(config),
            storage: { type: 'filesystem', directory: this.directory(config) },
            buildDependencies: this.buildDependencies()
        });

        return config;
    }

    /**
     * One directory per kind of build: Rspack keeps a single cache version per
     * directory, so dev and production builds would otherwise evict each other.
     *
     * @param {import('webpack').Configuration} config
     */
    directory(config) {
        const kind = [config.mode || 'none', this.mix.isHot() ? 'hot' : ''].filter(
            Boolean
        );

        return path.join(
            this.mix.paths.root(),
            'node_modules',
            '.cache',
            'laravel-rix',
            kind.join('-')
        );
    }

    buildDependencies() {
        const root = this.mix.paths.root();
        const files = [
            this.mix.paths.mix(),
            ...PROJECT_DEPENDENCIES.map(file => path.join(root, file))
        ];

        return [...new Set(files)].filter(file => fs.existsSync(file));
    }

    /**
     * Stable hash of everything that decides how modules are built.
     *
     * @param {import('webpack').Configuration} config
     */
    static fingerprint(config) {
        const seen = new WeakSet();
        const relevant = {
            mix: require('../../package.json').version,
            rspack: require('@rspack/core/package.json').version,
            mode: config.mode,
            target: config.target,
            devtool: config.devtool,
            context: config.context,
            module: config.module,
            resolve: config.resolve,
            resolveLoader: config.resolveLoader,
            optimization: config.optimization,
            externals: config.externals,
            experiments: config.experiments,
            output: config.output,
            plugins: (config.plugins || []).map(
                plugin => plugin && plugin.constructor && plugin.constructor.name
            )
        };

        const json = JSON.stringify(relevant, (key, value) => {
            if (typeof value === 'function') return `fn:${value.toString()}`;
            if (value instanceof RegExp) return `re:${value.toString()}`;
            if (typeof value === 'bigint') return value.toString();
            if (value && typeof value === 'object') {
                if (seen.has(value)) return '[circular]';
                seen.add(value);
            }

            return value;
        });

        return crypto.createHash('sha256').update(json).digest('hex').slice(0, 16);
    }
}

module.exports = PersistentCache;
