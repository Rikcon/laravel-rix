import test from 'ava';
import path from 'path';

import releaseScriptAstsModule from '../../src/vue/releaseScriptAsts.js';

const { releaseScriptAsts, releaseScriptAstsFor } = releaseScriptAstsModule;

// `npm test` runs AVA from test/, so the repository root is its parent.
const repoRoot = path.resolve(process.cwd(), '..');

/** A stand-in for Vue 2.7's `vue/compiler-sfc`. */
function fakeCompilerSfc() {
    /** @type {{ self: any, args: any[] }[]} */
    const calls = [];

    return {
        calls,
        /** @this {any} */
        compileScript(/** @type {any[]} */ ...args) {
            calls.push({ self: this, args });

            return {
                type: 'script',
                content: 'export default {}',
                bindings: { a: 'data' },
                map: { mappings: 'AAAA' },
                scriptAst: [{ type: 'ExportDefaultDeclaration' }],
                scriptSetupAst: [{ type: 'VariableDeclaration' }]
            };
        }
    };
}

test('it drops the Babel ASTs from compileScript results and keeps everything else', t => {
    const sfc = fakeCompilerSfc();

    t.true(releaseScriptAsts(sfc));

    const descriptor = { filename: 'App.vue' };
    const block = sfc.compileScript(descriptor, { id: 'abc' });

    t.false('scriptAst' in block);
    t.false('scriptSetupAst' in block);
    t.deepEqual(block, {
        type: 'script',
        content: 'export default {}',
        bindings: { a: 'data' },
        map: { mappings: 'AAAA' }
    });

    // The original receives the same receiver and arguments.
    t.is(sfc.calls.length, 1);
    t.is(sfc.calls[0].self, sfc);
    t.deepEqual(sfc.calls[0].args, [descriptor, { id: 'abc' }]);
});

test('it wraps compileScript only once', t => {
    const sfc = fakeCompilerSfc();

    releaseScriptAsts(sfc);
    const wrapped = sfc.compileScript;

    t.true(releaseScriptAsts(sfc));
    t.is(sfc.compileScript, wrapped);

    sfc.compileScript({}, {});
    t.is(sfc.calls.length, 1);
});

test('it passes through null results (compile errors)', t => {
    const sfc = { compileScript: () => null };

    releaseScriptAsts(sfc);

    t.is(sfc.compileScript(), null);
});

test('it is a no-op without compileScript (Vue < 2.7) or without Vue', t => {
    t.false(releaseScriptAsts({}));
    t.false(releaseScriptAsts(undefined));

    // The test fixtures use Vue 2.6, which has no vue/compiler-sfc.
    t.false(releaseScriptAstsFor(repoRoot));
    t.false(releaseScriptAstsFor('/nonexistent-project-root'));
});
