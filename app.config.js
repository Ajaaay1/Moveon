import appJson from "./app.json";

export default ({ config }) => ({
  ...appJson.expo,
  ...config,
  android: {
    ...appJson.expo.android,
    ...config.android,
    config: {
      ...appJson.expo.android?.config,
      ...config.android?.config,
      googleMaps: {
        ...appJson.expo.android?.config?.googleMaps,
        ...config.android?.config?.googleMaps,
        apiKey: process.env.GOOGLE_MAPS_ANDROID_API_KEY || "",
      },
    },
  },
});
