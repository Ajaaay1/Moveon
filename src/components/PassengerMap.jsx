import React, { useEffect, useRef } from "react";
import { StyleSheet, View } from "react-native";
import Mapbox from "../lib/mapboxConfig";

const DEFAULT_REGION = {
  latitude: 8.4542,
  longitude: 124.6319,
  latitudeDelta: 0.04,
  longitudeDelta: 0.04,
};

const toZoom = (latitudeDelta = 0.04) => {
  const safeDelta = Math.max(0.002, Number(latitudeDelta) || 0.04);
  return Math.max(9, Math.min(18, Math.log2(360 / safeDelta)));
};

export default function PassengerMap({
  mapRef,
  initialRegion,
  currentLocation,
  destination,
  routeCoordinates = [],
  onMapPress,
}) {
  const cameraRef = useRef(null);
  const region = initialRegion || DEFAULT_REGION;

  useEffect(() => {
    mapRef.current = {
      animateToRegion: (nextRegion, duration = 350) => {
        if (!nextRegion || !cameraRef.current) return;
        cameraRef.current.setCamera({
          centerCoordinate: [nextRegion.longitude, nextRegion.latitude],
          zoomLevel: toZoom(nextRegion.latitudeDelta),
          animationDuration: duration,
          animationMode: "easeTo",
        });
      },
    };

    return () => {
      mapRef.current = null;
    };
  }, [mapRef]);

  useEffect(() => {
    mapRef.current?.animateToRegion(region, 350);
  }, [
    mapRef,
    region.latitude,
    region.longitude,
    region.latitudeDelta,
    region.longitudeDelta,
  ]);

  const handleMapPress = (feature) => {
    if (!onMapPress) return;
    const coordinates = feature?.geometry?.coordinates;
    if (!Array.isArray(coordinates) || coordinates.length < 2) return;
    const [longitude, latitude] = coordinates;
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return;

    onMapPress({
      nativeEvent: {
        coordinate: { latitude, longitude },
      },
    });
  };

  const routeShape = routeCoordinates.length > 1
    ? {
        type: "Feature",
        properties: {},
        geometry: {
          type: "LineString",
          coordinates: routeCoordinates.map((point) => [
            point.longitude,
            point.latitude,
          ]),
        },
      }
    : null;

  return (
    <Mapbox.MapView
      style={styles.map}
      styleURL="mapbox://styles/mapbox/streets-v12"
      onPress={handleMapPress}
      compassEnabled
      scaleBarEnabled={false}
      logoEnabled
      attributionEnabled
      onDidFinishLoadingMap={() => {
        mapRef.current?.animateToRegion(region, 350);
      }}
    >
      <Mapbox.Camera
        ref={cameraRef}
        defaultSettings={{
          centerCoordinate: [region.longitude, region.latitude],
          zoomLevel: toZoom(region.latitudeDelta),
        }}
      />

      <Mapbox.UserLocation visible animated />

      {currentLocation && (
        <Mapbox.PointAnnotation
          id="moveon-pickup"
          coordinate={[currentLocation.longitude, currentLocation.latitude]}
          title="Pickup location"
          snippet="Your selected pickup point"
        >
          <View style={styles.pickupMarker} />
        </Mapbox.PointAnnotation>
      )}

      {destination && (
        <Mapbox.PointAnnotation
          id="moveon-destination"
          coordinate={[destination.longitude, destination.latitude]}
          title="Destination"
          snippet="Your selected drop-off point"
        >
          <View style={styles.destinationMarker} />
        </Mapbox.PointAnnotation>
      )}

      {routeShape && (
        <Mapbox.ShapeSource id="moveon-passenger-route" shape={routeShape}>
          <Mapbox.LineLayer
            id="moveon-passenger-route-line"
            style={{
              lineColor: "#0284C7",
              lineWidth: 5,
              lineCap: "round",
              lineJoin: "round",
            }}
          />
        </Mapbox.ShapeSource>
      )}
    </Mapbox.MapView>
  );
}

const styles = StyleSheet.create({
  map: { flex: 1 },
  pickupMarker: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 4,
    borderColor: "#0284C7",
    backgroundColor: "#FFFFFF",
  },
  destinationMarker: {
    width: 17,
    height: 17,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: "#FFFFFF",
    backgroundColor: "#E87936",
  },
});
