// Expo native configuration for the Moveon Android and iOS builds.
// Keep the Google Maps key in the local .env file or EAS environment variables.
module.exports = ({ config }) => {
  const googleMapsApiKey =
    process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY ||
    process.env.GOOGLE_MAPS_API_KEY;

  const plugins = (config.plugins || []).filter((plugin) => {
    const pluginName = Array.isArray(plugin) ? plugin[0] : plugin;
    return pluginName !== "react-native-maps";
  });

  plugins.push(
    googleMapsApiKey
      ? [
          "react-native-maps",
          {
            androidGoogleMapsApiKey: googleMapsApiKey,
          },
        ]
      : "react-native-maps"
  );

  if (!googleMapsApiKey) {
    console.warn(
      "Moveon: EXPO_PUBLIC_GOOGLE_MAPS_API_KEY is missing. " +
        "Android Google Maps tiles will remain blank until a valid Maps SDK key is configured and the app is rebuilt."
    );
  }

  return {
    ...config,
    plugins,
  };
};
