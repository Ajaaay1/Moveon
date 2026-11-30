// Expo config for the native Mapbox Maps SDK.
// The public Mapbox access token is loaded at runtime from EXPO_PUBLIC_MAPBOX_TOKEN.
module.exports = ({ config }) => ({
  ...config,
  plugins: [
    ...(config.plugins || []).filter((plugin) => {
      const name = Array.isArray(plugin) ? plugin[0] : plugin;
      return name !== "@rnmapbox/maps";
    }),
    "@rnmapbox/maps",
  ],
});
