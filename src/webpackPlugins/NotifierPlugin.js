// strip-ansi 7 is pure ESM; require(esm) returns the namespace.
const stripAnsi = require('strip-ansi').default;

// OS notification daemons take the message as a command-line argument:
// Windows rejects command lines over 32767 characters and SnoreToast hangs
// on very long messages, so keep notifications short.
const MAX_MESSAGE_LENGTH = 5000;

/**
 * @typedef {object} NotifierPluginOptions
 * @property {string} title
 * @property {string} [appID] Windows toast app ID
 * @property {string} [contentImage] absolute path to the notification image
 * @property {boolean} [alwaysNotify] notify on every successful build, not just the first one and recoveries
 */

/**
 * Shows an OS notification when a build has errors or warnings, and when it succeeds (always if
 * `alwaysNotify`, otherwise only on the first build and after a failure).
 *
 * Replaces webpack-notifier, which is stuck on node-notifier 9 and its
 * Intel-only terminal-notifier (it needs Rosetta, which macOS 28 removes).
 * node-notifier 12 ships a universal arm64 + x86_64 binary.
 */
class NotifierPlugin {
    /**
     * @param {NotifierPluginOptions} options
     */
    constructor(options) {
        this.options = options;
        this.lastBuildSucceeded = false;

        /** @type {any} */
        this.notifier = null;
    }

    /**
     * @param {import('webpack').Compiler} compiler
     */
    apply(compiler) {
        compiler.hooks.done.tap('NotifierPlugin', stats => {
            const notification = this.notificationFor(stats);

            if (notification) {
                this.notify(notification);
            }
        });
    }

    /**
     * Decide what (if anything) to show for a finished build.
     *
     * @param {import('webpack').Stats} stats
     * @returns {{ message: string } | null}
     */
    notificationFor(stats) {
        const error = findFirst(stats.compilation, 'errors');
        const warning = error ? undefined : findFirst(stats.compilation, 'warnings');

        if (error || warning) {
            this.lastBuildSucceeded = false;

            return {
                message: error ? describe('Error', error) : describe('Warning', warning)
            };
        }

        if (this.lastBuildSucceeded && !this.options.alwaysNotify) {
            return null;
        }

        this.lastBuildSucceeded = true;

        return { message: 'Build successful' };
    }

    /**
     * @param {{ message: string }} notification
     */
    notify({ message }) {
        const { title, appID, contentImage } = this.options;
        const platform = process.platform;

        try {
            if (!this.notifier) {
                const { Notification } = require('node-notifier');

                this.notifier = new Notification({ withFallback: true });
            }

            this.notifier.notify(
                {
                    title,
                    message: truncate(message),
                    appID,
                    // macOS shows `contentImage`; Windows and Linux use `icon`.
                    contentImage,
                    icon:
                        platform === 'win32' || platform === 'linux'
                            ? contentImage
                            : undefined,
                    // Linux: keep build notifications out of the notification history.
                    transient: platform === 'linux' ? true : undefined
                },
                () => {}
            );
        } catch {
            // A missing or broken notifier must never fail the build.
        }
    }
}

/**
 * Find the first error/warning in a compilation or any of its children.
 *
 * @param {any} compilation
 * @param {'errors' | 'warnings'} key
 * @returns {any}
 */
function findFirst(compilation, key) {
    if (compilation[key] && compilation[key][0]) {
        return compilation[key][0];
    }

    for (const child of compilation.children || []) {
        const match = findFirst(child, key);

        if (match) {
            return match;
        }
    }

    return undefined;
}

/**
 * @param {string} label
 * @param {any} error
 */
function describe(label, error) {
    const request = error.module && error.module.rawRequest;
    const details = String(error.message || error);

    return stripAnsi(`${label}: ${request ? request + '\n' : ''}${details}`);
}

/**
 * @param {string} message
 */
function truncate(message) {
    if (message.length <= MAX_MESSAGE_LENGTH) {
        return message;
    }

    const extra = message.length - MAX_MESSAGE_LENGTH;

    return `${message.slice(0, MAX_MESSAGE_LENGTH)}\n(message truncated: ${extra} characters)`;
}

module.exports = NotifierPlugin;
