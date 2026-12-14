const PATCHED = Symbol.for('laravel-rix.releaseScriptAsts');

/**
 * Vue 2.7's `compileScript()` returns the script block together with its full
 * Babel AST (`scriptAst` / `scriptSetupAst`). vue-loader 15 caches every
 * result for the lifetime of the build (its descriptor cache is never
 * cleared), but never reads the ASTs again, so they pile up: on a project with
 * ~2,900 SFCs they held ~220 MB of the JS heap until the build ended.
 *
 * Wrap `compileScript()` so the returned block drops those two fields. The
 * compiled code, bindings and source map are untouched, so output is
 * byte-identical.
 *
 * @param {any} compilerSfc The `vue/compiler-sfc` module object.
 * @returns {boolean} Whether `compileScript` is (now) wrapped.
 */
function releaseScriptAsts(compilerSfc) {
    if (!compilerSfc || typeof compilerSfc.compileScript !== 'function') {
        return false;
    }

    if (compilerSfc.compileScript[PATCHED]) {
        return true;
    }

    const compileScript = compilerSfc.compileScript;

    /** @this {any} */
    function compileScriptWithoutAsts(/** @type {any[]} */ ...args) {
        const block = compileScript.apply(this, args);

        if (block && typeof block === 'object') {
            delete block.scriptAst;
            delete block.scriptSetupAst;
        }

        return block;
    }

    Object.defineProperty(compileScriptWithoutAsts, PATCHED, { value: true });

    compilerSfc.compileScript = compileScriptWithoutAsts;

    return true;
}

/**
 * Apply {@link releaseScriptAsts} to the `vue/compiler-sfc` that vue-loader 15
 * will load: it resolves `vue/compiler-sfc` from the webpack context (the
 * project root), and Node's module cache hands both of us the same object.
 *
 * @param {string} projectRoot
 * @returns {boolean}
 */
function releaseScriptAstsFor(projectRoot) {
    let compilerSfc;

    try {
        compilerSfc = require(
            require.resolve('vue/compiler-sfc', { paths: [projectRoot] })
        );
    } catch {
        // Vue < 2.7 (no compiler-sfc) or Vue not installed: nothing to do.
        return false;
    }

    return releaseScriptAsts(compilerSfc);
}

module.exports = { releaseScriptAsts, releaseScriptAstsFor };
