// Entry for the native JS (builtin:swc-loader, ES5) browser test: Vue plus
// modern syntax that must survive the ES5 down-compile. No React, so Mix
// doesn't fall back to Babel.
import { setupVueApp } from './app-vue.js';

console.log('loaded: app.js');

class Greeter {
    #count = 1;

    greet(name = 'native') {
        return `hi ${name} ${this.#count}`;
    }
}

const data = { ...{ a: 1 }, b: [1, 2].map(x => x * 2) };

(async () => {
    await Promise.resolve();
    console.log(`native: ${new Greeter().greet()} ${JSON.stringify(data)}`);
})();

setupVueApp();
