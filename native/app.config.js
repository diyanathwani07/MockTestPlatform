const appJson = require('./app.json');

module.exports = ({ config }) => {
  const baseExpo = (config && Object.keys(config).length > 0 ? config : appJson.expo) || {};
  const isProduction = process.env.APP_VARIANT === 'production';
  const existingPlugins = Array.isArray(baseExpo.plugins) ? baseExpo.plugins : [];

  return {
    ...baseExpo,
    name: isProduction ? 'PrepMarks' : 'PrepMark Dev',
    scheme: isProduction ? 'prepmark-expo' : 'prepmark-dev',
    icon: './assets/icon.png',
    plugins: [
      ...existingPlugins,
      [
        'expo-splash-screen',
        {
          image: './assets/splash-icon.png',
          imageWidth: 190,
          resizeMode: 'contain',
          backgroundColor: '#121212',
        },
      ],
    ],
    android: {
      ...(baseExpo.android || {}),
      package: isProduction ? 'com.prepmark.app2026.expo' : 'com.prepmark.app2026.dev',
      adaptiveIcon: {
        ...(baseExpo.android?.adaptiveIcon || {}),
        foregroundImage: './assets/adaptive-icon.png',
        backgroundColor: '#121212',
      },
    },
  };
};
