const fs = require('fs');
const path = require('path');

/**
 * Files @babel/core would pick up as project or file-relative Babel config.
 */
const BABEL_CONFIG_FILES = [
    'babel.config.js',
    'babel.config.cjs',
    'babel.config.mjs',
    'babel.config.cts',
    'babel.config.ts',
    'babel.config.mts',
    'babel.config.json',
    '.babelrc',
    '.babelrc.js',
    '.babelrc.cjs',
    '.babelrc.mjs',
    '.babelrc.cts',
    '.babelrc.json'
];

/**
 * Builds the loader that compiles JavaScript for mix.js()/mix.ts().
 *
 * By default this is Rspack's native `builtin:swc-loader`, compiling down to
 * ES5 like Mix's Babel setup (`forceAllTransforms`) but in Rust and in
 * parallel: on a large Laravel + Vue 2 app a production build took ~8.3 s
 * instead of ~22 s (cold) with Babel. Mix falls back to `babel-loader`
 * whenever Babel is actually needed: a project Babel config, Babel options
 * from `mix.babelConfig()` or a component (React, Preact, extensions),
 * `mix.oxc()` (which swaps out babel-loader itself), or
 * `mix.options({ nativeJs: false })`.
 */
class JsTransformLoader {
    /**
     * @param {import('./Mix')} context
     */
    constructor(context) {
        this.context = context;
    }

    /**
     * @returns {import('webpack').RuleSetUseItem}
     */
    loader() {
        if (this.usesNative()) {
            return {
                loader: 'builtin:swc-loader',
                options: {
                    // Parse .js/.jsx/.ts/.tsx by extension, like Babel with its presets.
                    detectSyntax: 'auto',
                    jsc: { target: 'es5' },
                    isModule: 'unknown'
                }
            };
        }

        return {
            loader: this.context.resolve('babel-loader'),
            options: this.context.config.babel()
        };
    }

    /**
     * Whether the native loader can replace babel-loader.
     */
    usesNative() {
        const config = this.context.config;

        if (config.nativeJs === false) {
            return false;
        }

        // mix.oxc() replaces babel-loader with oxc-webpack-loader later on.
        if (this.context.components.has('oxc')) {
            return false;
        }

        // mix.babelConfig() or a component's babelConfig() (React, Preact, ...).
        if (JsTransformLoader.hasOptions(config.babelConfig)) {
            return false;
        }

        return !JsTransformLoader.hasBabelConfig(this.context.paths.root());
    }

    /**
     * @param {any} options
     */
    static hasOptions(options) {
        if (!options || typeof options !== 'object') {
            return false;
        }

        return Object.values(options).some(value =>
            Array.isArray(value) ? value.length > 0 : value !== undefined
        );
    }

    /**
     * Whether the project root has a Babel config that babel-loader would load.
     *
     * @param {string} root
     */
    static hasBabelConfig(root) {
        if (BABEL_CONFIG_FILES.some(file => fs.existsSync(path.join(root, file)))) {
            return true;
        }

        try {
            const pkg = JSON.parse(
                fs.readFileSync(path.join(root, 'package.json'), 'utf8')
            );

            return pkg.babel !== undefined;
        } catch {
            return false;
        }
    }
}

module.exports = JsTransformLoader;
