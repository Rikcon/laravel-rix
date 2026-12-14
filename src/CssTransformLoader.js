const fs = require('fs');
const path = require('path');
const PostCssPluginsFactory = require('./PostCssPluginsFactory');

/**
 * Files postcss-loader (postcss-load-config) would pick up as a PostCSS config.
 */
const POSTCSS_CONFIG_FILES = [
    '.postcssrc',
    '.postcssrc.json',
    '.postcssrc.yaml',
    '.postcssrc.yml',
    '.postcssrc.js',
    '.postcssrc.mjs',
    '.postcssrc.cjs',
    '.postcssrc.ts',
    '.postcssrc.mts',
    '.postcssrc.cts',
    'postcss.config.js',
    'postcss.config.mjs',
    'postcss.config.cjs',
    'postcss.config.ts',
    'postcss.config.mts',
    'postcss.config.cts'
];

/**
 * Builds the loader that post-processes compiled CSS (vendor prefixing and,
 * in production, minification via LightningCSS).
 *
 * By default this is Rspack's native `builtin:lightningcss-loader`, which runs
 * in Rust instead of on Node's single JS thread. Mix falls back to
 * `postcss-loader` + `postcss-lightningcss` whenever PostCSS is actually
 * needed: when PostCSS plugins are passed to Mix, when the project has a
 * PostCSS config, or when the user opts out with
 * `mix.options({ nativeCss: false })`.
 */
class CssTransformLoader {
    /**
     * @param {import('./Mix')} context
     */
    constructor(context) {
        this.context = context;
    }

    /**
     * @param {object} [options]
     * @param {import('postcss').AcceptedPlugin[]} [options.plugins] Per-call PostCSS plugins (e.g. mix.postCss(src, dest, plugins)).
     * @param {boolean} [options.sourceMap] Forwarded to postcss-loader; the native loader follows the build's source map setting.
     * @returns {import('webpack').RuleSetUseItem | null}
     */
    loader({ plugins = [], sourceMap } = {}) {
        if (this.usesNative(plugins)) {
            return this.nativeLoader();
        }

        return {
            loader: this.context.resolve('postcss-loader'),
            options: {
                ...(sourceMap === undefined ? {} : { sourceMap }),
                postcssOptions: {
                    plugins: new PostCssPluginsFactory(this.context).load(plugins),
                    hideNothingWarning: true
                }
            }
        };
    }

    /**
     * Whether the native loader can replace postcss-loader.
     *
     * @param {import('postcss').AcceptedPlugin[]} [plugins]
     */
    usesNative(plugins = []) {
        const config = this.context.config;

        if (config.nativeCss === false) {
            return false;
        }

        if ((config.postCss && config.postCss.length) || (plugins && plugins.length)) {
            return false;
        }

        return !CssTransformLoader.hasPostCssConfig(this.context.paths.root());
    }

    /**
     * Native equivalent of postcss-lightningcss with Mix's settings, or null
     * when both prefixing and minification are disabled.
     *
     * @returns {import('webpack').RuleSetUseItem | null}
     */
    nativeLoader() {
        const config = this.context.config;
        const prefix = config.autoprefixer !== false;
        const minify = !!config.production && config.cssNano !== false;

        if (!prefix && !minify) {
            return null;
        }

        /** @type {Record<string, any>} */
        const options = { errorRecovery: true, minify };

        if (prefix) {
            options.targets = '>= .25%';
        }

        return { loader: 'builtin:lightningcss-loader', options };
    }

    /**
     * Whether the project root has a PostCSS config that postcss-loader would load.
     *
     * @param {string} root
     */
    static hasPostCssConfig(root) {
        if (POSTCSS_CONFIG_FILES.some(file => fs.existsSync(path.join(root, file)))) {
            return true;
        }

        try {
            const pkg = JSON.parse(
                fs.readFileSync(path.join(root, 'package.json'), 'utf8')
            );

            return pkg.postcss !== undefined;
        } catch {
            return false;
        }
    }
}

module.exports = CssTransformLoader;
