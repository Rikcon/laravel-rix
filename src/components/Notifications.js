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

        const NotifierPlugin = require('../webpackPlugins/NotifierPlugin');

        return [
            new NotifierPlugin({
                appID: 'Laravel RIX',
                title: 'Laravel RIX',
                alwaysNotify: this.context.config.notifications.onSuccess,
                contentImage: path.resolve(__dirname, '../../icons/laravel.png')
            })
        ];
    }

    get enabled() {
        const { notifications } = this.context.config;

        return notifications && (notifications.onSuccess || notifications.onFailure);
    }
};
