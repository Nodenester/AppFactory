// Learn more https://docs.expo.io/guides/customizing-metro
const { getDefaultConfig } = require("expo/metro-config");

const { withNativeWind } = require("nativewind/metro");

/** @type {import('expo/metro-config').MetroConfig} */
// eslint-disable-next-line no-undef
const config = getDefaultConfig(__dirname);

// Fix for tslib module resolution
config.resolver = config.resolver || {};
config.resolver.alias = {
  tslib: require.resolve('tslib'),
};

module.exports = withNativeWind(config, { input: "./global.css" });
