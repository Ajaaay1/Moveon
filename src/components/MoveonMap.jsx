import React, { forwardRef, useMemo } from "react";
import { StyleSheet, View } from "react-native";
import "../lib/mapbox";
import Mapbox, {
  Camera,
  PointAnnotation,
  ShapeSource,
  LineLayer,
  UserLocation,
} from "@rnmapbox/maps";

const DEFAULT_CENTER = [124.6319, 8.4542];

const MoveonMap = forwardRef(function MoveonMap(
  {
    initialCenter = DEFAULT_CENTER,
    pickupCoords,
    destinationCoords,
    routeCoordinates = [],
    routeColor = "#0284c7",
    showUserLocation = true,
    onPress,
    onMapReady,
    onMapError,
  },
  cameraRef
) {
  const routeShape = useMemo(() => {
    if (!Array.isArray(routeCoordinates) || routeCoordinates.length < 2) {
      return null;
    }

    const coordinates = routeCoordinates
      .filter((point) => Number.isFinite(point?.longitude) && Number.isFinite(point?.latitude))
      .map((point) => [point.longitude, point.latitude]);

    if (coordinates.length < 2) return null;

    return {
      type: "Feature",
      properties: {},
      geometry: {
        type: "LineString",
        coordinates,
      },
    };
  }, [routeCoordinates]);

  return (
    <Mapbox.MapView
      style={styles.map}
      styleURL={Mapbox.StyleURL.Street}
      logoEnabled={true}
      attributionEnabled={true}
      compassEnabled={true}
      onPress={onPress}
      onDidFinishLoadingMap={onMapReady}
      onMapLoadingError={onMapError}
    >
      <Camera
        ref={cameraRef}
        defaultSettings={{
          centerCoordinate: initialCenter,
          zoomLevel: 12,
          animationMode: "easeTo",
        }}
      />

      {showUserLocation && (
        <UserLocation visible={true} androidRenderMode="gps" />
      )}

      {pickupCoords && (
        <PointAnnotation
          id="moveon-pickup-marker"
          coordinate={[pickupCoords.longitude, pickupCoords.latitude]}
          title="Pickup Location"
        >
          <View style={[styles.marker, styles.pickupMarker]} />
        </PointAnnotation>
      )}

      {destinationCoords && (
        <PointAnnotation
          id="moveon-destination-marker"
          coordinate={[destinationCoords.longitude, destinationCoords.latitude]}
          title="Destination"
        >
          <View style={[styles.marker, styles.destinationMarker]} />
        </PointAnnotation>
      )}

      {routeShape && (
        <ShapeSource id="moveon-route-source" shape={routeShape}>
          <LineLayer
            id="moveon-route-line"
            style={{
              lineColor: routeColor,
              lineWidth: 4,
              lineCap: "round",
              lineJoin: "round",
            }}
          />
        </ShapeSource>
      )}
    </Mapbox.MapView>
  );
});

export default MoveonMap;

const styles = StyleSheet.create({
  map: {
    flex: 1,
  },
  marker: {
    width: 23,
    height: 23,
    borderRadius: 12,
    borderWidth: 4,
    borderColor: "#ffffff",
    elevation: 5,
  },
  pickupMarker: {
    backgroundColor: "#0284c7",
  },
  destinationMarker: {
    backgroundColor: "#ef4444",
  },
});
