import React, { useEffect } from "react";
import MapView, { Marker, Polyline } from "react-native-maps";

const DEFAULT_REGION = {
  latitude: 8.4542,
  longitude: 124.6319,
  latitudeDelta: 0.04,
  longitudeDelta: 0.04,
};

export default function PassengerMap({
  mapRef,
  initialRegion,
  currentLocation,
  destination,
  routeCoordinates,
  onMapPress,
  theme,
}) {
  useEffect(() => {
    if (!initialRegion) return;
    mapRef.current?.animateToRegion(initialRegion, 350);
  }, [initialRegion, mapRef]);

  return (
    <MapView
      ref={mapRef}
      style={{ flex: 1 }}
      initialRegion={initialRegion || DEFAULT_REGION}
      onMapPress={onMapPress}
      onMapReady={() => {
        if (initialRegion) {
          mapRef.current?.animateToRegion(initialRegion, 350);
        }
      }}
      showsUserLocation={!!currentLocation}
      showsMyLocationButton={!!currentLocation}
    >
      {currentLocation && (
        <Marker
          coordinate={currentLocation}
          title="Pickup location"
          description="Your selected pickup point"
          pinColor="#3287D8"
        />
      )}

      {destination && (
        <Marker
          coordinate={destination}
          title="Destination"
          description="Your selected drop-off point"
          pinColor="#EF8A58"
        />
      )}

      {routeCoordinates.length > 0 && (
        <Polyline
          coordinates={routeCoordinates}
          strokeWidth={5}
          strokeColor={theme.accent}
        />
      )}
    </MapView>
  );
}