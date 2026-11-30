// Expo config for Moveon's native Mapbox Maps SDK.
module.exports = ({ config }) => ({
  ...config,
  plugins: [
    ...(config.plugins || []).filter((plugin) => {
      const name = Array.isArray(plugin) ? plugin[0] : plugin;
      return name !== "@rnmapbox/maps" && name !== "expo-location";
    }),
    [
      "expo-location",
      {
        locationWhenInUsePermission:
          "Moveon uses your location to show your position and set pickup points.",
      },
    ],
    [
      "@rnmapbox/maps",
      {
        RNMapboxMapsVersion: "11.33.0",
      },
    ],
  ],
});
