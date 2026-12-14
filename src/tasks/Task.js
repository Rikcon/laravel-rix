let chokidar = require('chokidar');
let FileCollection = require('../FileCollection');

/** @typedef {import('../File')} File */

/**
 * @template {object} TData
 */
class Task {
    /**
     * Create a new task instance.
     *
     * @param {TData} data
     */
    constructor(data) {
        /** @type {TData} */
        this.data = data;

        /** @type {File[]} */
        this.assets = [];

        /** @type {FileCollection} */
        this.files = new FileCollection();

        this.isBeingWatched = false;
    }

    /**
     * Watch all relevant files for changes.
     *
     * @param {boolean} usePolling
     */
    watch(usePolling = false) {
        if (this.isBeingWatched) return;

        // chokidar 6 handles atomic (write temp file + rename) saves itself
        // via its default `atomic` option, so the old `raw`/`rename`
        // re-watch workaround (paulmillr/chokidar#591) is no longer needed.
        chokidar
            .watch(this.files.get(), {
                backend: usePolling ? 'polling' : 'auto',
                persistent: true
            })
            .on('change', this.onChange.bind(this));

        this.isBeingWatched = true;
    }

    /**
     */
    run() {
        throw new Error('Task.run is an abstract method. Please override it.');
    }

    /**
     *
     * @abstract
     * @param {string} filepath
     */
    onChange(filepath) {
        throw new Error('Task.onChange is an abstract method. Please override it.');
    }
}

module.exports = Task;
