import test from 'ava';

import NotifierPlugin from '../../../src/webpackPlugins/NotifierPlugin.js';

/**
 * @param {{ errors?: any[], warnings?: any[], children?: any[] }} [compilation]
 */
function stats({ errors = [], warnings = [], children = [] } = {}) {
    return { compilation: { errors, warnings, children } };
}

/**
 * Run builds through the plugin and collect what was sent to the notifier.
 *
 * @param {import('../../../src/webpackPlugins/NotifierPlugin.js')} plugin
 * @param {any[]} builds
 */
function run(plugin, builds) {
    /** @type {any[]} */
    const sent = [];
    plugin.notifier = { notify: (/** @type {any} */ options) => sent.push(options) };

    /** @type {(stats: any) => void} */
    let done = () => {};
    const compiler = /** @type {any} */ ({
        hooks: {
            done: {
                tap: (/** @type {string} */ _name, /** @type {any} */ fn) => (done = fn)
            }
        }
    });
    plugin.apply(compiler);
    builds.forEach(build => done(build));

    return sent;
}

const options = { title: 'Laravel RIX', appID: 'Laravel RIX', contentImage: '/icon.png' };

test('it notifies on the first successful build only, unless alwaysNotify', t => {
    const quiet = run(new NotifierPlugin({ ...options, alwaysNotify: false }), [
        stats(),
        stats()
    ]);
    t.deepEqual(
        quiet.map(n => n.message),
        ['Build successful']
    );

    const always = run(new NotifierPlugin({ ...options, alwaysNotify: true }), [
        stats(),
        stats()
    ]);
    t.deepEqual(
        always.map(n => n.message),
        ['Build successful', 'Build successful']
    );
});

test('it notifies about errors, then about the recovery', t => {
    const sent = run(new NotifierPlugin({ ...options, alwaysNotify: false }), [
        stats(),
        stats({
            errors: [
                {
                    message: '\u001b[31mUnexpected token\u001b[39m',
                    module: { rawRequest: './src/app.js' }
                }
            ]
        }),
        stats()
    ]);

    t.deepEqual(
        sent.map(n => n.message),
        ['Build successful', 'Error: ./src/app.js\nUnexpected token', 'Build successful']
    );
    t.is(sent[1].title, 'Laravel RIX');
    t.is(sent[1].contentImage, '/icon.png');
});

test('it reports warnings, preferring errors, and looks into child compilations', t => {
    const sent = run(new NotifierPlugin(options), [
        stats({ warnings: [{ message: 'Big bundle' }] }),
        stats({
            warnings: [{ message: 'Big bundle' }],
            children: [
                { errors: [{ message: 'Child broke' }], warnings: [], children: [] }
            ]
        })
    ]);

    t.deepEqual(
        sent.map(n => n.message),
        ['Warning: Big bundle', 'Error: Child broke']
    );
});

test('it truncates very long messages', t => {
    const [sent] = run(new NotifierPlugin(options), [
        stats({ errors: [{ message: 'x'.repeat(6000) }] })
    ]);

    t.true(sent.message.length < 5100);
    t.true(sent.message.endsWith('(message truncated: 1007 characters)'));
});

test('a failing notifier never breaks the build', t => {
    const plugin = new NotifierPlugin(options);
    plugin.notifier = {
        notify() {
            throw new Error('no notification daemon');
        }
    };

    t.notThrows(() => plugin.notify({ message: 'Build successful' }));
});
