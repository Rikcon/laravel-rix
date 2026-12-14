const path = require('path');
const { Component } = require('./Component');

module.exports = class Notifications extends Component {
    passive = true;

    /**
     * webpack plugins to be appended to the master config.
     */
    webpackPlugins() {
        if (!this.enabled) {
            return [];
        }

        if (process.env.DISABLE_NOTIFICATIONS === '1') {
            return [];
        }

        const WebpackNotifierPlugin = require('webpack-notifier');

        return [
            new WebpackNotifierPlugin({
                // webpack-notifier bundles node-notifier 9, whose macOS
                // terminal-notifier is Intel-only (needs Rosetta, which
                // macOS 28 drops). Use our node-notifier 12 instead: it
                // ships a universal (arm64 + x86_64) terminal-notifier.
                notifier: require('node-notifier').Notification,
                appID: 'Laravel RIX',
                title: 'Laravel RIX',
                alwaysNotify: this.context.config.notifications.onSuccess,
                timeout: false,
                hint: process.platform === 'linux' ? 'int:transient:1' : undefined,
                contentImage: path.resolve(__dirname, '../../icons/laravel.png')
            })
        ];
    }

    get enabled() {
        const { notifications } = this.context.config;

        return notifications && (notifications.onSuccess || notifications.onFailure);
    }
};
