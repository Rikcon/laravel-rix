import test from 'ava';
import fs from 'fs-extra';

import { context } from '../helpers/test.js';

const hotFilePath = 'test/fixtures/app/dist/hot';

// Each test's Disk.setup() chdir()s into its own temp disk, and the cwd is
// process-wide, so tests that resolve the relative hot file path must not
// run concurrently.
test.afterEach.always(async () => await fs.unlink(hotFilePath).catch(() => {}));

test.serial('it creates a file to mark a request for hot reloading', async t => {
    const { mix, Mix, assert } = context(t);

    mix.options({ hmr: true });

    assert().file(hotFilePath).absent();

    // Mix should listen for the "init" event before checking
    // if the user desires hot reloading.
    await Mix.init();

    assert().file(hotFilePath).exists();
});

test.serial('it reads HMR details from options', async t => {
    const { mix, Mix, assert } = context(t);

    mix.options({
        hmr: true,
        hmrOptions: {
            https: true,
            host: 'example.com',
            port: 1337
        }
    });

    assert().file(hotFilePath).absent();

    // Mix should listen for the "init" event before checking
    // if the user desires hot reloading.
    await Mix.init();

    assert().file(hotFilePath).exists();
    assert().file(hotFilePath).contains('https://example.com:1337');
});
