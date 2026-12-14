import test from 'ava';
import fs from 'fs-extra';

import { context } from '../helpers/test.js';

/**
 * The loader used by Mix's JavaScript rule.
 *
 * @param {any} config
 * @returns {any}
 */
function jsLoader(config) {
    const rule = config.module.rules.find(
        (/** @type {any} */ r) => r && r.test instanceof RegExp && r.test.test('app.js')
    );
    const uses = Array.isArray(rule.use) ? rule.use : [rule.use];

    return uses[0];
}

test.serial('it compiles JavaScript with native swc (ES5) by default', async t => {
    const { mix, webpack } = context(t);

    mix.js('test/fixtures/app/src/js/app.js', 'js');

    const loader = jsLoader(await webpack.buildConfig());

    t.is(loader.loader, 'builtin:swc-loader');
    t.is(loader.options.jsc.target, 'es5');
    t.is(loader.options.detectSyntax, 'auto');
});

test.serial('the native output is ES5, like the Babel setup', async t => {
    const { mix, webpack } = context(t);

    await context(t)
        .fs()
        .stub({
            'stubs/modern.js': `
                export class Greeter { greet(name = 'you') { return \`hi \${name}\`; } }
                const twice = x => x * 2;
                window.__probe = [new Greeter().greet(), twice(21), { ...{ a: 1 } }];
            `
        });

    mix.setPublicPath('./');
    mix.js('stubs/modern.js', 'js');

    await webpack.compile();

    const out = await fs.readFile('js/modern.js', 'utf8');

    t.false(/class Greeter/.test(out), 'class syntax is compiled away');
    t.false(/`hi /.test(out), 'template literals are compiled away');
    t.false(/x => x \* 2/.test(out), 'arrow functions are compiled away');
    t.true(out.includes('function Greeter'));
});

// Note: the mix API is thenable (`mix.then()`), so setups must not return it.
/** @type {[string, (ctx: any) => unknown][]} */
const fallbacks = [
    [
        'a babel.config.cjs',
        ctx => ctx.fs().stub({ 'babel.config.cjs': 'module.exports = {};' })
    ],
    ['a .babelrc', ctx => ctx.fs().stub({ '.babelrc': '{}' })],
    [
        'a "babel" key in package.json',
        ctx =>
            ctx.fs().stub({ 'package.json': JSON.stringify({ name: 'app', babel: {} }) })
    ],
    [
        'mix.babelConfig()',
        ctx => {
            ctx.mix.babelConfig({ plugins: ['@babel/plugin-transform-sticky-regex'] });
        }
    ],
    [
        'mix.options({ nativeJs: false })',
        ctx => {
            ctx.mix.options({ nativeJs: false });
        }
    ]
];

for (const [label, prepare] of fallbacks) {
    test.serial(`it falls back to babel-loader for ${label}`, async t => {
        const ctx = context(t);

        await prepare(ctx);
        ctx.mix.js('test/fixtures/app/src/js/app.js', 'js');

        t.true(jsLoader(await ctx.webpack.buildConfig()).loader.includes('babel-loader'));
    });
}

test.serial(
    'it falls back to babel-loader when a component adds Babel config (React)',
    async t => {
        const { mix, webpack } = context(t);

        mix.js('test/fixtures/app/src/js/app.js', 'js').react();

        t.true(jsLoader(await webpack.buildConfig()).loader.includes('babel-loader'));
    }
);

test.serial('mix.oxc() still replaces the JS loader with oxc', async t => {
    const { mix, webpack } = context(t);

    mix.js('test/fixtures/app/src/js/app.js', 'js').oxc();

    t.true(jsLoader(await webpack.buildConfig()).loader.includes('oxc-webpack-loader'));
});
