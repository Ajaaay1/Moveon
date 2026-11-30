import React, { useEffect } from "react";
import MapboxMapView from "./MapboxMapView";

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
}) {
  const region = initialRegion || DEFAULT_REGION;

  useEffect(() => {
    mapRef.current?.animateToRegion(region, 350);
  }, [
    mapRef,
    region.latitude,
    region.longitude,
    region.latitudeDelta,
    region.longitudeDelta,
  ]);

  return (
    <MapboxMapView
      mapRef={mapRef}
      initialRegion={region}
      currentLocation={currentLocation}
      currentLocationTitle="Pickup location"
      destination={destination}
      routeCoordinates={routeCoordinates}
      onMapPress={onMapPress}
      style={{ flex: 1 }}
    />
  );
}
