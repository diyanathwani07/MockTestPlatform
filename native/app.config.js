const appJson = require('./app.json');

module.exports = ({ config }) => {
  const baseExpo = (config && Object.keys(config).length > 0 ? config : appJson.expo) || {};
  const isProduction = process.env.APP_VARIANT === 'production';

  return {
    ...baseExpo,
    name: isProduction ? 'PrepMark Expo' : 'PrepMark Dev',
    scheme: isProduction ? 'prepmark-expo' : 'prepmark-dev',
    android: {
      ...(baseExpo.android || {}),
      package: isProduction ? 'com.prepmark.app2026.expo' : 'com.prepmark.app2026.dev',
    },
  };
};
