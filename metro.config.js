const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
// expo-file-system comes with expo, which is the copy the app builds already contain. Listing it
// in package.json would move it, and builds already out would then refuse over-the-air updates.
config.resolver.extraNodeModules = {
  'expo-file-system': path.join(__dirname, 'node_modules/expo/node_modules/expo-file-system'),
};

module.exports = config;
