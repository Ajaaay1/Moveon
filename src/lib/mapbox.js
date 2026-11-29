import Mapbox from "@rnmapbox/maps";

export const MAPBOX_ACCESS_TOKEN = process.env.EXPO_PUBLIC_MAPBOX_TOKEN;

if (MAPBOX_ACCESS_TOKEN) {
  Mapbox.setAccessToken(MAPBOX_ACCESS_TOKEN);
} else {
  console.warn("Missing EXPO_PUBLIC_MAPBOX_TOKEN. Mapbox maps and place search cannot load.");
}

const buildGeocodingUrl = (searchText, options = {}) => {
  const params = new URLSearchParams({
    access_token: MAPBOX_ACCESS_TOKEN || "",
    country: "ph",
    limit: "1",
    autocomplete: "false",
  });

  if (options.proximity) {
    params.set(
      "proximity",
      `${options.proximity.longitude},${options.proximity.latitude}`
    );
  }

  return `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(searchText)}.json?${params.toString()}`;
};

export async function searchMapboxPlace(query, proximity) {
  const searchText = String(query || "").trim().replace(/\s+/g, " ");

  if (!MAPBOX_ACCESS_TOKEN) {
    throw new Error("Mapbox token is missing. Check EXPO_PUBLIC_MAPBOX_TOKEN in your .env file.");
  }

  if (!searchText || searchText.length > 256 || searchText.includes(";")) {
    throw new Error("Enter a valid address or place name (up to 256 characters).");
  }

  const response = await fetch(buildGeocodingUrl(searchText, { proximity }));
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Mapbox could not search for that location.");
  }

  const feature = data.features?.[0];
  if (!feature?.center || feature.center.length < 2) {
    return null;
  }

  return {
    coordinates: {
      longitude: feature.center[0],
      latitude: feature.center[1],
    },
    placeName: feature.place_name || searchText,
  };
}

export async function reverseGeocodeMapbox(coordinates) {
  if (!MAPBOX_ACCESS_TOKEN) {
    return null;
  }

  const longitude = Number(coordinates?.longitude);
  const latitude = Number(coordinates?.latitude);

  if (!Number.isFinite(longitude) || !Number.isFinite(latitude)) {
    return null;
  }

  const response = await fetch(buildGeocodingUrl(`${longitude},${latitude}`));
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Mapbox could not identify that location.");
  }

  return data.features?.[0]?.place_name || null;
}
