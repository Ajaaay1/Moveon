import Mapbox from "@rnmapbox/maps";

export const MAPBOX_ACCESS_TOKEN = process.env.EXPO_PUBLIC_MAPBOX_TOKEN;

if (MAPBOX_ACCESS_TOKEN) {
  Mapbox.setAccessToken(MAPBOX_ACCESS_TOKEN);
} else {
  console.warn(
    "Moveon: EXPO_PUBLIC_MAPBOX_TOKEN is missing. Mapbox maps and directions will not load."
  );
}

export default Mapbox;
