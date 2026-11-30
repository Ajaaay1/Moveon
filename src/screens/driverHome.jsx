import React, { useState, useEffect, useContext, useRef } from "react";
import {
  Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View,
} from "react-native";
import { Redirect, useRouter } from "expo-router";
import MapboxMapView from "../components/MapboxMapView";
import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AuthContext } from "./AuthContext";
import { supabase } from "../lib/supabase";

const MAPBOX_ACCESS_TOKEN = process.env.EXPO_PUBLIC_MAPBOX_TOKEN;

const DEFAULT_REGION = {
  latitude: 8.4542,
  longitude: 124.6319,
  latitudeDelta: 0.025,
  longitudeDelta: 0.025,
};

if (!MAPBOX_ACCESS_TOKEN) {
  console.warn("Missing EXPO_PUBLIC_MAPBOX_TOKEN. Driver road-route lines will be unavailable.");
}

const STATUS_STEPS = [
  "Proceed to Pick Up",
  "Arrived at Pick Up",
  "Passenger Picked Up",
  "Drop Off / Complete",
];

export default function DriverHomeScreen() {
  const router = useRouter();
  const {
    currentUser, activeBooking, incomingBookings, acceptBooking,
    updateBookingStatus, isDark, theme,
  } = useContext(AuthContext);
  const insets = useSafeAreaInsets();
  const styles = createStyles(isDark, insets);

  const [isOnline, setIsOnline] = useState(currentUser?.driverProfile?.is_online === true);
  const [autoAccept, setAutoAccept] = useState(currentUser?.driverProfile?.auto_accept === true);

  useEffect(() => {
    setIsOnline(currentUser?.driverProfile?.is_online === true);
    setAutoAccept(currentUser?.driverProfile?.auto_accept === true);
  }, [currentUser?.driverProfile?.is_online, currentUser?.driverProfile?.auto_accept]);

  useEffect(() => {
    if (!isOnline || !autoAccept || activeBooking || !incomingBookings?.length) return;
    handleAcceptBooking(incomingBookings[0].id);
  }, [isOnline, autoAccept, activeBooking?.id, incomingBookings?.[0]?.id]);
  const [hasLocationPermission, setHasLocationPermission] = useState(false);
  const mapCameraRef = useRef(null);
  const latestRegionRef = useRef(DEFAULT_REGION);
  const didCenterOnFirstFix = useRef(false);
  const [mapReady, setMapReady] = useState(false);
  const [region, setRegion] = useState(DEFAULT_REGION);
  const [routeCoordinates, setRouteCoordinates] = useState([]);
  const lastDriverLocationWriteRef = useRef(0);

  useEffect(() => {
    lastDriverLocationWriteRef.current = 0;
  }, [activeBooking?.id]);

  useEffect(() => {
    const activeStatuses = [
      "Proceed to Pick Up",
      "Arrived at Pick Up",
      "Passenger Picked Up",
    ];
    if (
      !activeBooking?.id ||
      !activeStatuses.includes(activeBooking.status) ||
      !hasLocationPermission ||
      !currentUser?.id ||
      !Number.isFinite(Number(region.latitude)) ||
      !Number.isFinite(Number(region.longitude))
    ) {
      return;
    }

    const now = Date.now();
    if (now - lastDriverLocationWriteRef.current < 8000) return;
    lastDriverLocationWriteRef.current = now;

    supabase
      .from("bookings")
      .update({
        driver_latitude: Number(region.latitude),
        driver_longitude: Number(region.longitude),
        driver_location_updated_at: new Date().toISOString(),
      })
      .eq("id", activeBooking.id)
      .eq("driver_id", currentUser.id)
      .in("status", ["accepted", "arrived", "in_progress"])
      .select("id")
      .maybeSingle()
      .then(({ data, error }) => {
        if (error) {
          console.warn("Driver location could not be shared:", error.message);
        } else if (!data) {
          console.warn("Driver location was not saved because no assigned active booking row was updated.");
        }
      });
  }, [
    activeBooking?.id,
    activeBooking?.status,
    currentUser?.id,
    hasLocationPermission,
    region.latitude,
    region.longitude,
  ]);

  const updateDriverRegion = (nextRegion) => {
    latestRegionRef.current = nextRegion;
    setRegion(nextRegion);
  };

  const centerOnDriver = () => {
    if (!hasLocationPermission) {
      Alert.alert(
        "Location unavailable",
        "Allow location access to center the map on your current position."
      );
      return;
    }

    mapCameraRef.current?.animateToRegion(
      {
        ...latestRegionRef.current,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      },
      450
    );
  };

  useEffect(() => {
    let mounted = true;
    let locationSubscription;

    const startLocationTracking = async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== "granted") {
          if (mounted) {
            setHasLocationPermission(false);
            Alert.alert("Location Permission", "Allow location access so Moveon can show your position and guide you to the passenger.");
          }
          return;
        }

        const location = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        if (mounted) {
          const nextRegion = {
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
            latitudeDelta: 0.01,
            longitudeDelta: 0.01,
          };
          setHasLocationPermission(true);
          updateDriverRegion(nextRegion);

        }

        const subscription = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.Balanced,
            timeInterval: 5000,
            distanceInterval: 10,
          },
          (nextLocation) => {
            if (!mounted) return;
            const nextRegion = {
              ...latestRegionRef.current,
              latitude: nextLocation.coords.latitude,
              longitude: nextLocation.coords.longitude,
            };
            updateDriverRegion(nextRegion);
          }
        );

        if (!mounted) {
          subscription.remove();
          return;
        }
        locationSubscription = subscription;
      } catch (error) {
        if (mounted) {
          setHasLocationPermission(false);
          Alert.alert("Location Error", error.message || "Moveon could not read your current location.");
        }
      }
    };

    startLocationTracking();

    return () => {
      mounted = false;
      locationSubscription?.remove();
    };
  }, []);

  useEffect(() => {
    if (!mapReady || !hasLocationPermission || didCenterOnFirstFix.current) return;
    mapCameraRef.current?.animateToRegion(
      {
        ...latestRegionRef.current,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      },
      550
    );
    didCenterOnFirstFix.current = true;
  }, [mapReady, hasLocationPermission]);

  // Before pickup, route to the passenger. After pickup, route to the destination.
  useEffect(() => {
    let active = true;

    const fetchDriverRoute = async (start, end) => {
      if (!MAPBOX_ACCESS_TOKEN) {
        if (active) setRouteCoordinates([]);
        return;
      }

      try {
        const url = `https://api.mapbox.com/directions/v5/mapbox/driving/${start.longitude},${start.latitude};${end.longitude},${end.latitude}?geometries=geojson&access_token=${MAPBOX_ACCESS_TOKEN}`;
        const response = await fetch(url);
        const data = await response.json();

        if (!active) return;

        if (response.ok && data.routes && data.routes.length > 0) {
          const coords = data.routes[0].geometry.coordinates.map((coord) => ({
            latitude: coord[1],
            longitude: coord[0],
          }));
          setRouteCoordinates(coords);
        } else {
          setRouteCoordinates([]);
        }
      } catch (error) {
        if (active) {
          console.warn("Error fetching driver route:", error.message);
          setRouteCoordinates([]);
        }
      }
    };

    // Before pickup, route to the passenger. After pickup, route to the destination.
    const passengerPickedUp = activeBooking?.status === "Passenger Picked Up";
    const routeTarget = passengerPickedUp
      ? activeBooking?.destinationCoords
      : activeBooking?.pickupCoords;

    if (activeBooking && routeTarget) {
      const driverStart = { latitude: region.latitude, longitude: region.longitude };
      fetchDriverRoute(driverStart, routeTarget);
    } else {
      setRouteCoordinates([]);
    }

    return () => {
      active = false;
    };
  }, [activeBooking, region]);

  const handleBookingStatus = async () => {
    const currentIndex = STATUS_STEPS.indexOf(activeBooking.status);
    if (currentIndex === -1 || currentIndex >= STATUS_STEPS.length - 1) return;

    const nextStatus = STATUS_STEPS[currentIndex + 1];
    const result = await updateBookingStatus(nextStatus);
    if (!result?.success) {
      Alert.alert("Update Failed", result?.message || "Could not update this booking.");
      return;
    }
    if (nextStatus === "Drop Off / Complete") {
      Alert.alert("Ride Completed", "The passenger has been dropped off.");
    }
  };

  const handleAcceptBooking = async (bookingId) => {
    const result = await acceptBooking(bookingId);
    if (!result?.success) {
      Alert.alert("Unable to Accept", result?.message || "This booking is no longer available.");
    }
  };

  if (currentUser && currentUser.role !== "driver") {
    return <Redirect href="/(tabs)/passengerHome" />;
  }

  return (
    <View style={styles.container}>
      <MapboxMapView
        mapRef={mapCameraRef}
        initialRegion={DEFAULT_REGION}
        currentLocation={hasLocationPermission ? region : null}
        currentLocationTitle="Driver location"
        pickupLocation={activeBooking?.pickupCoords || null}
        destination={
          activeBooking?.status === "Passenger Picked Up"
            ? activeBooking.destinationCoords
            : null
        }
        routeCoordinates={activeBooking ? routeCoordinates : []}
        onMapReady={() => setMapReady(true)}
        style={styles.map}
      />

      {!MAPBOX_ACCESS_TOKEN && (
        <View style={styles.mapSetupNotice}>
          <Ionicons name="map-outline" size={17} color="#FFFFFF" />
          <Text style={styles.mapSetupNoticeText}>
            Add EXPO_PUBLIC_MAPBOX_TOKEN to your .env file to load the Mapbox map.
          </Text>
        </View>
      )}

      <TouchableOpacity
        style={styles.myLocationButton}
        onPress={centerOnDriver}
        activeOpacity={0.82}
      >
        <Ionicons name="locate" size={23} color="#0284c7" />
      </TouchableOpacity>

      {/* Driver Bottom Panel for Accepting/Managing Booking */}
      <ScrollView style={[styles.bottomPanel, activeBooking && styles.activeBottomPanel]} contentContainerStyle={styles.bottomPanelContent} showsVerticalScrollIndicator={false}>
        {activeBooking ? (
          <>
            <View style={styles.bookingHeader}>
              <View>
                <Text style={styles.panelTitle}>Active Booking</Text>
                <Text style={styles.panelSubtitle}>{activeBooking.passenger}</Text>
              </View>
              <Text style={styles.fare}>{activeBooking.fare}</Text>
            </View>
            <Text style={styles.bookingLine} numberOfLines={2}>Pickup: {activeBooking.pickup}</Text>
            {activeBooking.status === "Passenger Picked Up" && (
              <Text style={styles.bookingLine} numberOfLines={2}>Destination: {activeBooking.destination}</Text>
            )}
            <Text style={styles.bookingLine}>Payment: {activeBooking.payment_method || "Cash"}</Text>
            {activeBooking.raincoat_requested === true && (
              <Text style={styles.bookingLine}>Raincoat requested • ₱{Number(activeBooking.raincoat_fee || 19).toFixed(2)}</Text>
            )}
            {activeBooking.insurance_plus === true && (
              <Text style={styles.bookingLine}>Insurance Plus requested</Text>
            )}
            {Number(activeBooking.rain_tip) > 0 && (
              <Text style={styles.bookingLine}>Rain tip: ₱{Number(activeBooking.rain_tip).toFixed(2)}</Text>
            )}
            {!!activeBooking.promo_code && (
              <Text style={styles.bookingLine}>Promo applied: {activeBooking.promo_code}</Text>
            )}
            {!!activeBooking.trip_notes && (
              <Text style={styles.bookingLine}>Passenger note: {activeBooking.trip_notes}</Text>
            )}
            <View style={styles.statusBox}>
              <Text style={styles.statusText}>Status: {activeBooking.status}</Text>
            </View>
            <TouchableOpacity
              style={styles.bookButton}
              onPress={() => router.push({ pathname: "/chat", params: { bookingId: activeBooking.id } })}
              activeOpacity={0.8}
            >
              <Text style={styles.bookButtonText}>Message Passenger</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.bookButton} onPress={handleBookingStatus}>
              <Text style={styles.bookButtonText}>
                {activeBooking.status === "Proceed to Pick Up"
                  ? "Arrived at Pick Up"
                  : activeBooking.status === "Arrived at Pick Up"
                    ? "Passenger Picked Up"
                    : "Complete Ride"}
              </Text>
            </TouchableOpacity>
          </>
        ) : isOnline ? (
          <>
            <View style={styles.incomingHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.panelTitle}>Incoming Ride Requests</Text>
                <Text style={styles.incomingSubtitle}>Review the trip before accepting</Text>
              </View>
              <View style={styles.requestCountBadge}>
                <Text style={styles.requestCountText}>{incomingBookings?.length || 0}</Text>
              </View>
            </View>
            {incomingBookings?.length ? incomingBookings.map((booking) => (
              <View key={booking.id} style={styles.requestCard}>
                <View style={styles.requestTopRow}>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.requestPassenger} numberOfLines={1}>{booking.passenger || "Passenger"}</Text>
                    <Text style={styles.requestType}>New ride request</Text>
                  </View>
                  <View style={styles.requestFareBadge}>
                    <Text style={styles.requestFare}>{booking.fare}</Text>
                  </View>
                </View>

                <View style={styles.requestDetails}>
                  <View style={styles.requestDetailRow}>
                    <Ionicons name="location-outline" size={16} color={isDark ? "#8AB3C7" : "#0284c7"} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.requestDetailLabel}>PICKUP</Text>
                      <Text style={styles.requestDetailText} numberOfLines={2}>{booking.pickup}</Text>
                    </View>
                  </View>
                  <View style={styles.requestDetailRow}>
                    <Ionicons name="flag-outline" size={16} color={isDark ? "#8AB3C7" : "#0284c7"} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.requestDetailLabel}>DROP-OFF</Text>
                      <Text style={styles.requestDetailText} numberOfLines={2}>{booking.destination}</Text>
                    </View>
                  </View>
                </View>

                <View style={styles.requestMetaRow}>
                  <Ionicons name="cash-outline" size={15} color={isDark ? "#A1ADB9" : "#64748b"} />
                  <Text style={styles.requestMetaText}>{booking.payment_method || "Cash"}</Text>
                  {Number(booking.rain_tip) > 0 && (
                    <Text style={styles.requestMetaText}>• Rain tip ₱{Number(booking.rain_tip).toFixed(2)}</Text>
                  )}
                  {booking.raincoat_requested === true && (
                    <Text style={styles.requestMetaText}>• Raincoat</Text>
                  )}
                </View>
                {(booking.insurance_plus === true || !!booking.trip_notes || !!booking.promo_code) && (
                  <View style={styles.requestExtras}>
                    {booking.insurance_plus === true && <Text style={styles.requestExtraText}>Insurance Plus</Text>}
                    {!!booking.promo_code && <Text style={styles.requestExtraText}>Promo: {booking.promo_code}</Text>}
                    {!!booking.trip_notes && <Text style={styles.requestExtraText}>Note: {booking.trip_notes}</Text>}
                  </View>
                )}

                <TouchableOpacity style={styles.acceptRequestButton} onPress={() => handleAcceptBooking(booking.id)} activeOpacity={0.85}>
                  <Ionicons name="checkmark-circle-outline" size={18} color="#FFFFFF" />
                  <Text style={styles.acceptRequestButtonText}>Accept Booking</Text>
                </TouchableOpacity>
              </View>
            )) : (
              <View style={styles.emptyRequests}>
                <Ionicons name="time-outline" size={22} color={isDark ? "#A1ADB9" : "#64748b"} />
                <Text style={styles.panelSubtitle}>Waiting for incoming passenger bookings...</Text>
              </View>
            )}
          </>
        ) : (
          <>
            <Text style={styles.panelTitle}>You are offline</Text>
            <Text style={styles.panelSubtitle}>Open Profile > Driver Controls to change your availability.</Text>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const createStyles = (isDark, insets) => StyleSheet.create({
  container: { flex: 1, backgroundColor: isDark ? "#151c24" : "#e2e8f0" },
  map: { ...StyleSheet.absoluteFillObject, width: "100%", height: "100%" },
  pickupMapMarker: {
    width: 19,
    height: 19,
    borderRadius: 10,
    borderWidth: 4,
    borderColor: "#0284c7",
    backgroundColor: "#ffffff",
  },
  destinationMapMarker: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: "#ffffff",
    backgroundColor: "#ef4444",
  },
  mapSetupNotice: {
    position: "absolute",
    top: Math.max(insets.top, 34) + 8,
    left: 16,
    right: 68,
    zIndex: 5,
    elevation: 5,
    backgroundColor: "#B45309",
    borderRadius: 12,
    paddingHorizontal: 11,
    paddingVertical: 9,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  mapSetupNoticeText: { color: "#FFFFFF", fontSize: 11, lineHeight: 14, fontWeight: "700", flex: 1 },
  myLocationButton: {
    position: "absolute",
    top: Math.max(insets.top, 34) + 8,
    right: 16,
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    elevation: 7,
    shadowColor: "#000000",
    shadowOpacity: 0.17,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    zIndex: 6,
  },
  bottomPanelContent: { paddingBottom: 10 },
  bottomPanel: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: isDark ? "#202b36" : "#ffffff",
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderTopWidth: 1,
    borderColor: isDark ? "#3a4653" : "#e2e8f0",
    paddingHorizontal: 15,
    paddingTop: 13,
    paddingBottom: 16,
    elevation: 9,
    maxHeight: "40%",
  },
  activeBottomPanel: { maxHeight: "35%" },
  incomingHeader: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 10 },
  incomingSubtitle: { color: isDark ? "#A1ADB9" : "#64748b", fontSize: 11, marginTop: 3 },
  requestCountBadge: { minWidth: 30, height: 30, borderRadius: 15, backgroundColor: isDark ? "#354450" : "#e0f2fe", alignItems: "center", justifyContent: "center", paddingHorizontal: 8 },
  requestCountText: { color: isDark ? "#E2E8ED" : "#0369a1", fontSize: 12, fontWeight: "800" },
  requestCard: {
    backgroundColor: isDark ? "#26323E" : "#f8fafc",
    borderColor: isDark ? "#3a4653" : "#e2e8f0",
    borderWidth: 1,
    borderRadius: 16,
    padding: 12,
    marginBottom: 10,
  },
  requestTopRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 10 },
  requestPassenger: { color: isDark ? "#E2E8ED" : "#0f172a", fontSize: 14, fontWeight: "800" },
  requestType: { color: isDark ? "#A1ADB9" : "#64748b", fontSize: 10, marginTop: 2 },
  requestFareBadge: { backgroundColor: isDark ? "#354450" : "#e0f2fe", borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6 },
  requestFare: { color: isDark ? "#8AB3C7" : "#0284c7", fontSize: 15, fontWeight: "900" },
  requestDetails: { borderTopWidth: 1, borderTopColor: isDark ? "#3a4653" : "#e2e8f0", borderBottomWidth: 1, borderBottomColor: isDark ? "#3a4653" : "#e2e8f0", paddingVertical: 8, gap: 8 },
  requestDetailRow: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  requestDetailLabel: { color: isDark ? "#8AB3C7" : "#0369a1", fontSize: 9, fontWeight: "800", letterSpacing: 0.7, marginBottom: 2 },
  requestDetailText: { color: isDark ? "#D4DCE3" : "#334155", fontSize: 11, lineHeight: 15 },
  requestMetaRow: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 6, paddingTop: 8 },
  requestMetaText: { color: isDark ? "#B8C3CC" : "#475569", fontSize: 10, fontWeight: "600" },
  requestExtras: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 7 },
  requestExtraText: { color: isDark ? "#A1ADB9" : "#64748b", backgroundColor: isDark ? "#202B36" : "#eef2f6", borderRadius: 7, paddingHorizontal: 7, paddingVertical: 4, fontSize: 9 },
  acceptRequestButton: { minHeight: 41, borderRadius: 11, backgroundColor: isDark ? "#4A819B" : "#0284c7", alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 7, marginTop: 11 },
  acceptRequestButtonText: { color: "#FFFFFF", fontSize: 13, fontWeight: "800" },
  emptyRequests: { minHeight: 55, borderRadius: 12, backgroundColor: isDark ? "#26323E" : "#f8fafc", alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 8, padding: 10 },
  bookingHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 5 },
  panelTitle: { color: isDark ? "#e2e8ed" : "#0f172a", fontSize: 14, fontWeight: "800" },
  panelSubtitle: { color: isDark ? "#a1adb9" : "#64748b", fontSize: 11, marginTop: 2 },
  bookingLine: { color: isDark ? "#c1cbd5" : "#334155", fontSize: 11, lineHeight: 15, marginTop: 4 },
  fare: { color: isDark ? "#38bdf8" : "#0284c7", fontSize: 16, fontWeight: "bold" },
  statusBox: { backgroundColor: isDark ? "#12354a" : "#e0f2fe", borderRadius: 8, paddingHorizontal: 10, paddingVertical: 7, marginTop: 7 },
  statusText: { color: isDark ? "#7dd3fc" : "#0369a1", fontSize: 11, fontWeight: "800" },
  bookButton: { backgroundColor: "#0284c7", minHeight: 42, paddingHorizontal: 12, paddingVertical: 9, borderRadius: 12, alignItems: "center", justifyContent: "center", marginTop: 8 },
  bookButtonText: { color: "#ffffff", fontSize: 12, fontWeight: "800" },
});