module.exports = function (api) {
  api.cache(true);
  return {
    presets: [
      [
        'babel-preset-expo',
        {
          // SDK 54 Hermes: use @react-native/babel-preset transforms for private
          // class fields (#foo). Do not use babel-preset-expo 56's hermes-v1 profile.
          unstable_transformProfile: 'hermes-stable',
          worklets: true,
          reanimated: true,
        },
      ],
    ],
  };
};
