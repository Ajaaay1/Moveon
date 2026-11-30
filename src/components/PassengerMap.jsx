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
  currentLocationTitle = "Pickup location",
  pickupLocation = null,
  destination,
  routeCoordinates,
  followTarget = null,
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

  useEffect(() => {
    if (!currentLocation || !followTarget) return;

    const latitude = (Number(currentLocation.latitude) + Number(followTarget.latitude)) / 2;
    const longitude = (Number(currentLocation.longitude) + Number(followTarget.longitude)) / 2;
    const latitudeDelta = Math.max(0.008, Math.min(0.12, Math.abs(Number(currentLocation.latitude) - Number(followTarget.latitude)) * 2.2));
    const longitudeDelta = Math.max(0.008, Math.min(0.12, Math.abs(Number(currentLocation.longitude) - Number(followTarget.longitude)) * 2.2));

    mapRef.current?.animateToRegion({
      latitude,
      longitude,
      latitudeDelta,
      longitudeDelta,
    }, 450);
  }, [
    mapRef,
    currentLocation?.latitude,
    currentLocation?.longitude,
    followTarget?.latitude,
    followTarget?.longitude,
  ]);

  return (
    <MapboxMapView
      mapRef={mapRef}
      initialRegion={region}
      currentLocation={currentLocation}
      currentLocationTitle={currentLocationTitle}
      pickupLocation={pickupLocation}
      destination={destination}
      routeCoordinates={routeCoordinates}
      onMapPress={onMapPress}
      style={{ flex: 1 }}
    />
  );
}
