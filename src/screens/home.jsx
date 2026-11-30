import React, { useState, useEffect, useContext, useRef } from "react";
import { 
  StyleSheet, 
  Text,
  TouchableOpacity, 
  View, 
  Alert, 
  BackHandler,
} from "react-native";
import { Redirect, useRouter, useLocalSearchParams } from "expo-router";
import MapView, { Marker, Polyline } from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import DestinationSearch from "../components/DestinationSearch";
import BookingBottomSheet from "../components/BookingBottomSheet";
import RatingModal from "../components/ratingModal";
import { AuthContext } from "./AuthContext";

const MAPBOX_ACCESS_TOKEN = process.env.EXPO_PUBLIC_MAPBOX_TOKEN;

if (!MAPBOX_ACCESS_TOKEN) {
  console.warn("Missing EXPO_PUBLIC_MAPBOX_TOKEN. Passenger fares will use the approximate-distance fallback.");
}

const getEstimatedRoadDistanceKm = (start, end) => {
  const toRadians = (degrees) => degrees * Math.PI / 180;
  const lat1 = toRadians(start.latitude);
  const lat2 = toRadians(end.latitude);
  const deltaLat = toRadians(end.latitude - start.latitude);
  const deltaLng = toRadians(end.longitude - start.longitude);
  const a = Math.sin(deltaLat / 2) ** 2
    + Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLng / 2) ** 2;
  const straightLineKm = 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return straightLineKm * 1.3;
};

export default function HomeScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const mapRef = useRef(null);
  
  // Connect AuthContext
  const { currentUser, activeBooking, createBooking, clearBooking, submitRiderRating, isDark, theme } = useContext(AuthContext);
  const styles = createStyles(isDark);
  
  // Location States
  const [initialRegion, setInitialRegion] = useState(null);
  const [currentLocation, setCurrentLocation] = useState(null);
  const [destination, setDestination] = useState(null);
  const [destinationText, setDestinationText] = useState("");
  const [pickupText, setPickupText] = useState("Getting current location...");
  const [isCalculatingRoute, setIsCalculatingRoute] = useState(false);
  const [routeError, setRouteError] = useState("");
  const [routeNotice, setRouteNotice] = useState("");
  const [isSubmittingBooking, setIsSubmittingBooking] = useState(false);
  const [isRatingModalOpen, setIsRatingModalOpen] = useState(false);
  const [isSubmittingRating, setIsSubmittingRating] = useState(false);

  // Distance & Route Coordinates States
  const [distance, setDistance] = useState(0);
  const [routeCoordinates, setRouteCoordinates] = useState([]);

  // UI States
  const [isServiceModalOpen, setIsServiceModalOpen] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedService, setSelectedService] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchingDestination, setIsSearchingDestination] = useState(false);


  useEffect(() => {
    let mounted = true;

    const loadCurrentLocation = async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== "granted") {
          if (mounted) {
            setPickupText("Location permission required");
            Alert.alert("Permission Denied", "Allow location access so Moveon can set your pickup point.");
          }
          return;
        }

        const location = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        const coords = {
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
        };

        if (!mounted) return;
        setCurrentLocation(coords);
        setInitialRegion({
          ...coords,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        });

        try {
          const [address] = await Location.reverseGeocodeAsync(coords);
          const pickupAddress = address
            ? [address.name, address.street, address.district, address.city]
                .filter((part, index, items) => part && items.indexOf(part) === index)
                .join(", ")
            : "";
          if (mounted) setPickupText(pickupAddress || "Current Location");
        } catch (error) {
          if (mounted) setPickupText("Current Location");
        }
      } catch (error) {
        if (mounted) {
          setPickupText("Unable to get current location");
          Alert.alert("Location Error", error.message || "Moveon could not read your current location.");
        }
      }
    };

    loadCurrentLocation();
    return () => {
      mounted = false;
    };
  }, []);

  // Request the road distance and route so the fare uses the calculated route.
  useEffect(() => {
    let active = true;

    const fetchMapboxRoute = async (start, end) => {
      if (!MAPBOX_ACCESS_TOKEN) {
        setRouteError("Mapbox is not configured. Add EXPO_PUBLIC_MAPBOX_TOKEN before requesting a ride.");
        setRouteNotice("");
        setDistance(0);
        setRouteCoordinates([]);
        return;
      }

      setIsCalculatingRoute(true);
      setRouteError("");
      setRouteNotice("");

      try {
        const url = `https://api.mapbox.com/directions/v5/mapbox/driving/${start.longitude},${start.latitude};${end.longitude},${end.latitude}?geometries=geojson&access_token=${MAPBOX_ACCESS_TOKEN}`;
        const response = await fetch(url);
        const data = await response.json();

        if (!response.ok || !data.routes?.length) {
          throw new Error(data.message || "A driving route could not be calculated.");
        }

        const route = data.routes[0];
        if (active) {
          setRouteCoordinates(route.geometry.coordinates.map((coord) => ({
            latitude: coord[1],
            longitude: coord[0],
          })));
          setDistance(route.distance / 1000);
        }
      } catch (error) {
        if (active) {
          setRouteCoordinates([]);
          setDistance(0);
          setRouteError(error.message || "A road route could not be calculated. Please try another destination.");
          setRouteNotice("");
        }
      } finally {
        if (active) setIsCalculatingRoute(false);
      }
    };

    if (currentLocation && destination) {
      fetchMapboxRoute(currentLocation, destination);
    } else {
      setRouteCoordinates([]);
      setDistance(0);
      setRouteError("");
      setRouteNotice("");
      setIsCalculatingRoute(false);
    }

    return () => {
      active = false;
    };
  }, [currentLocation, destination]);

  // Restore the saved pickup and destination pins when a passenger reopens the app.
  useEffect(() => {
    if (!activeBooking) return;

    if (activeBooking.pickupCoords) {
      setCurrentLocation(activeBooking.pickupCoords);
      setPickupText(activeBooking.pickup || "Current Location");
    }
    if (activeBooking.destinationCoords) {
      setDestination(activeBooking.destinationCoords);
      setDestinationText(activeBooking.destination || "Selected Destination");
    }
  }, [activeBooking?.id]);

  useEffect(() => {
    const handleBackPress = () => {
      if (isFormOpen) {
        setIsFormOpen(false);
        return true;
      }
      if (isServiceModalOpen) {
        setIsServiceModalOpen(false);
        return true;
      }
      if (activeBooking) return true;

      Alert.alert("Exit Moveon", "Are you sure you want to exit the app?", [
        { text: "Stay", style: "cancel" },
        { text: "Exit", style: "destructive", onPress: () => BackHandler.exitApp() },
      ]);
      return true;
    };

    const backSubscription = BackHandler.addEventListener("hardwareBackPress", handleBackPress);
    return () => backSubscription.remove();
  }, [isFormOpen, isServiceModalOpen, activeBooking?.id]);

  const handleSelectService = (serviceName) => {
    setSelectedService(serviceName);
    setIsServiceModalOpen(false);
    setIsFormOpen(true);
  };

  const handleMapPress = async (e) => {
    if (activeBooking) return;

    const pinnedCoords = e.nativeEvent.coordinate;
    setDestination(pinnedCoords);
    setDestinationText(`${pinnedCoords.latitude.toFixed(4)}, ${pinnedCoords.longitude.toFixed(4)}`);

    try {
      const [address] = await Location.reverseGeocodeAsync(pinnedCoords);
      const readableAddress = address
        ? [address.name, address.street, address.district, address.city]
            .filter((part, index, items) => part && items.indexOf(part) === index)
            .join(", ")
        : "";
      if (readableAddress) setDestinationText(readableAddress);
    } catch (error) {
      console.log("Destination reverse geocoding error:", error);
    }

    if (!isFormOpen) setIsServiceModalOpen(true);
  };

  const handleSearchDestination = async () => {
    const query = searchQuery.trim();
    if (!query || isSearchingDestination || activeBooking) return;

    setIsSearchingDestination(true);
    try {
      const matches = await Location.geocodeAsync(query);
      if (!matches?.length) {
        Alert.alert("Place Not Found", "Try a more complete address or nearby landmark.");
        return;
      }

      const coords = {
        latitude: matches[0].latitude,
        longitude: matches[0].longitude,
      };
      setDestination(coords);
      setDestinationText(query);
      mapRef.current?.animateToRegion({
        ...coords,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      }, 500);
      setIsFormOpen(false);
      setIsServiceModalOpen(true);
    } catch (error) {
      Alert.alert("Search Failed", "Moveon could not find that place. Check the spelling and try again.");
    } finally {
      setIsSearchingDestination(false);
    }
  };

  useEffect(() => {
    if (params.savedLat == null || params.savedLng == null) return;

    const latitude = Number(params.savedLat);
    const longitude = Number(params.savedLng);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return;

    const coords = { latitude, longitude };
    setDestination(coords);
    setDestinationText(String(params.savedName || "Saved destination"));
    setSearchQuery(String(params.savedName || ""));
    setIsFormOpen(false);
    setIsServiceModalOpen(true);
    mapRef.current?.animateToRegion({
      ...coords,
      latitudeDelta: 0.01,
      longitudeDelta: 0.01,
    }, 500);
  }, [params.savedLat, params.savedLng, params.savedName, params.selectionId]);

  const estimatedFare = distance > 0 ? 50 + (distance * 25) : 0;

  const handleSubmitBooking = async () => {
    if (isSubmittingBooking) return;
    setIsSubmittingBooking(true);
    let result;
    try {
      result = await createBooking({
        passenger: currentUser?.full_name || "Passenger",
        service: selectedService || "Motorcycle",
        pickupCoords: currentLocation,
        destinationCoords: destination,
        destinationText,
        pickup: pickupText || "Current Location",
        distance: `${distance.toFixed(2)} km`,
        fare: `₱${estimatedFare.toFixed(2)}`,
      });
    } catch (error) {
      result = { success: false, message: error.message || "Unexpected booking error." };
    } finally {
      setIsSubmittingBooking(false);
    }
    if (!result?.success) {
      Alert.alert("Booking Failed", result?.message || "Your ride request could not be sent. Please try again.");
      return;
    }

    setIsFormOpen(false);
  };

  const handleConfirmBooking = () => {
    if (!currentLocation) {
      Alert.alert("Pickup Required", "Allow location access so Moveon can set your pickup point.");
      return;
    }
    if (!destination) {
      Alert.alert("Destination Required", "Tap the map to set your destination.");
      return;
    }
    if (isCalculatingRoute) {
      Alert.alert("Calculating Fare", "Please wait while the route and fare are being calculated.");
      return;
    }
    if (routeError || distance <= 0) {
      Alert.alert("Route Not Available", routeError || "A valid route is required before booking.");
      return;
    }

    Alert.alert(
      "Confirm Your Ride",
      `Pickup: ${pickupText}\nDestination: ${destinationText}\nDistance: ${distance.toFixed(2)} km\nEstimated fare: ₱${estimatedFare.toFixed(2)}`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Book Ride", onPress: handleSubmitBooking },
      ]
    );
  };

  const handleCancelBooking = async () => {
    const result = await clearBooking();
    if (!result?.success) {
      Alert.alert("Unable to Cancel", result?.message || "Please try again.");
      return;
    }
    setDestination(null);
    setDestinationText("");
    setDistance(0);
    setRouteCoordinates([]);
  };

  const handleSubmitRating = async (rating) => {
    if (!activeBooking?.id || rating < 1) return { success: false };
    setIsSubmittingRating(true);
    let result;
    try {
      result = await submitRiderRating(activeBooking.id, rating);
    } catch (error) {
      result = { success: false, message: error.message || "Unexpected rating error." };
    } finally {
      setIsSubmittingRating(false);
    }

    if (!result?.success) {
      Alert.alert("Rating Failed", result?.message || "Your rating could not be saved.");
      return { success: false, message: result?.message };
    }

    setIsRatingModalOpen(false);
    return { success: true };
  };

  useEffect(() => {
    if (
      activeBooking?.status === "Drop Off / Complete" &&
      !activeBooking.passengerRating
    ) {
      setIsRatingModalOpen(true);
    } else {
      setIsRatingModalOpen(false);
    }
  }, [activeBooking?.id, activeBooking?.status, activeBooking?.passengerRating]);

  if (currentUser && currentUser.role === "driver") {
    return <Redirect href="/(tabs)/driverHome" />;
  }

  return (
    <View style={styles.container}>
      {/* 2. MAP VIEW */}
      <MapView
        ref={mapRef}
        style={styles.map}
        showsUserLocation={!!currentLocation}
        showsMyLocationButton={!!currentLocation}
        initialRegion={initialRegion || { latitude: 8.4542, longitude: 124.6319, latitudeDelta: 0.04, longitudeDelta: 0.04 }}
        onPress={handleMapPress}
      >
        {/* Passenger Pickup Marker */}
        {(activeBooking?.pickupCoords || currentLocation) && (
          <Marker
            coordinate={activeBooking?.pickupCoords || currentLocation}
            title="Pickup Location"
            pinColor="#0284c7"
          />
        )}

        {/* Destination Marker */}
        {destination && (
          <Marker coordinate={destination} title="Destination" pinColor="#ef4444" />
        )}

        {/* Calculated road route to the passenger destination */}
        {routeCoordinates.length > 0 && (
          <Polyline
            coordinates={routeCoordinates}
            strokeWidth={4}
            strokeColor="#0284c7"
          />
        )}

      </MapView>

      <DestinationSearch
        value={searchQuery}
        onChangeText={setSearchQuery}
        onSearch={handleSearchDestination}
        loading={isSearchingDestination}
        disabled={!!activeBooking}
        theme={theme}
      />

      {!activeBooking && (
        <BookingBottomSheet
          isServiceOpen={isServiceModalOpen}
          isFormOpen={isFormOpen}
          selectedService={selectedService}
          pickupText={pickupText}
          destinationText={destinationText}
          hasDestination={!!destination}
          distance={distance}
          estimatedFare={estimatedFare}
          isCalculatingRoute={isCalculatingRoute}
          routeError={routeError}
          routeNotice={routeNotice}
          isSubmitting={isSubmittingBooking}
          onOpenService={() => setIsServiceModalOpen(true)}
          onCloseService={() => setIsServiceModalOpen(false)}
          onSelectService={handleSelectService}
          onCloseForm={() => setIsFormOpen(false)}
          onConfirmBooking={handleConfirmBooking}
          theme={theme}
        />
      )}

      {/* Live booking status and registered driver information */}
      {activeBooking && activeBooking.status !== "Drop Off / Complete" && (
        <View style={styles.riderCardContainer}>
          <Text style={styles.riderStatusHeader}>
            {activeBooking.status === "Waiting for driver"
              ? "Finding your rider..."
              : activeBooking.status === "Proceed to Pick Up"
                ? "Your rider is on the way"
                : activeBooking.status === "Arrived at Pick Up"
                  ? "Your rider has arrived"
                  : "Passenger picked up"}
          </Text>
          {activeBooking.status === "Arrived at Pick Up" && (
            <Text style={styles.bookingHelpText}>
              Your driver is waiting at the pickup point. Meet your driver; the destination route will appear after the driver confirms pickup.
            </Text>
          )}

          <View style={styles.fareRow}>
            <View>
              <Text style={styles.smallLabel}>Pickup</Text>
              <Text style={styles.bookingValue}>{activeBooking.pickup}</Text>
            </View>
            <Text style={styles.bookingFare}>{activeBooking.fare}</Text>
          </View>
          {activeBooking.driver_id && activeBooking.status !== "Drop Off / Complete" && (
            <TouchableOpacity
              style={styles.chatButton}
              onPress={() => router.push({ pathname: "/chat", params: { bookingId: activeBooking.id } })}
              activeOpacity={0.8}
            >
              <Ionicons name="chatbubble-ellipses-outline" size={18} color="#ffffff" />
              <Text style={styles.chatButtonText}>Message Driver</Text>
            </TouchableOpacity>
          )}

          <View style={styles.bookingDestination}>
            <Text style={styles.smallLabel}>Destination</Text>
            <Text style={styles.bookingValue}>{activeBooking.destination}</Text>
            <Text style={styles.distanceText}>{activeBooking.distance}</Text>
          </View>

          {activeBooking.status !== "Waiting for driver" && (
            <View style={styles.riderInfoRow}>
              <View style={styles.riderAvatar}>
                <Ionicons name="person" size={28} color="#0284c7" />
              </View>
              <View style={styles.riderDetails}>
                <Text style={styles.riderName}>
                  {activeBooking.driverDetails?.name || "Loading driver details..."}
                </Text>
                <Text style={styles.riderSubtext}>
                  {activeBooking.driverDetails?.vehicleType || "Vehicle details loading"}
                  {" • "}
                  {activeBooking.driverDetails?.plateNumber || "Plate not provided"}
                </Text>
                {!!activeBooking.driverDetails?.phone && (
                  <Text style={styles.riderSubtext}>Contact: {activeBooking.driverDetails.phone}</Text>
                )}
                <View style={styles.ratingRow}>
                  {Array.from({ length: 5 }, (_, index) => (
                    <Ionicons
                      key={index}
                      name={Math.round(activeBooking.driverDetails?.averageRating || 0) >= index + 1 ? "star" : "star-outline"}
                      size={14}
                      color="#f59e0b"
                    />
                  ))}
                  <Text style={styles.riderRating}>
                    {activeBooking.driverDetails?.ratingCount
                      ? `${activeBooking.driverDetails.averageRating.toFixed(1)} (${activeBooking.driverDetails.ratingCount})`
                      : "No ratings yet"}
                  </Text>
                </View>
              </View>
            </View>
          )}

          {activeBooking.status === "Waiting for driver" && (
            <TouchableOpacity
              style={styles.cancelRideButton}
              onPress={handleCancelBooking}
              activeOpacity={0.8}
            >
              <Text style={styles.cancelRideText}>Cancel Request</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {activeBooking?.status === "Drop Off / Complete" && activeBooking.passengerRating && (
        <View style={styles.riderCardContainer}>
          <Text style={styles.riderStatusHeader}>Ride completed</Text>
          <Text style={styles.bookingValue}>You rated your rider {activeBooking.passengerRating} out of 5.</Text>
          <TouchableOpacity style={styles.cancelRideButton} onPress={handleCancelBooking}>
            <Text style={styles.cancelRideText}>Done</Text>
          </TouchableOpacity>
        </View>
      )}

      <RatingModal
        visible={isRatingModalOpen}
        isSubmitting={isSubmittingRating}
        onSubmit={handleSubmitRating}
        theme={theme}
      />
    </View>
  );
}

const createStyles = (isDark) => StyleSheet.create({
  container: { flex: 1 },
  map: { ...StyleSheet.absoluteFillObject },
  loadingContainer: {
    flex: 1,
    backgroundColor: isDark ? "#111c2e" : "#ffffff",
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  loadingTitle: { fontSize: 20, fontWeight: 'bold', color: isDark ? "#f8fafc" : "#0f172a", marginTop: 20 },
  loadingSubtext: { fontSize: 14, color: isDark ? "#9caec2" : "#64748b", textAlign: 'center', marginTop: 8, marginBottom: 30 },
  cancelButton: { backgroundColor: '#fee2e2', paddingVertical: 14, paddingHorizontal: 28, borderRadius: 25 },
  cancelButtonText: { color: '#ef4444', fontSize: 15, fontWeight: 'bold' },
  riderMarker: { backgroundColor: '#10b981', padding: 8, borderRadius: 20, borderWidth: 2, borderColor: '#ffffff' },
  riderCardContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: isDark ? "#111c2e" : "#ffffff",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 40,
    elevation: 15,
  },
  riderStatusHeader: { fontSize: 18, fontWeight: 'bold', color: '#10b981', marginBottom: 12 },
  bookingHelpText: { color: isDark ? "#9caec2" : "#64748b", fontSize: 12, lineHeight: 17, marginBottom: 10 },
  fareRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  smallLabel: { fontSize: 11, color: isDark ? "#9caec2" : "#64748b", fontWeight: '600' },
  bookingValue: { color: isDark ? "#f8fafc" : "#0f172a", fontSize: 13, fontWeight: '600', marginTop: 3 },
  bookingFare: { color: isDark ? "#38bdf8" : "#0284c7", fontSize: 20, fontWeight: 'bold' },
  bookingDestination: { borderTopWidth: 1, borderTopColor: isDark ? "#2b3a4f" : "#e2e8f0", paddingTop: 8, marginBottom: 10 },
  distanceText: { fontSize: 11, color: isDark ? "#9caec2" : "#64748b", marginTop: 2 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 2, marginTop: 4 },
  riderInfoRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  riderAvatar: { width: 50, height: 50, borderRadius: 25, backgroundColor: isDark ? "#12354a" : "#e0f2fe", justifyContent: 'center', alignItems: 'center' },
  riderDetails: { flex: 1, marginLeft: 14 },
  riderName: { fontSize: 16, fontWeight: 'bold', color: isDark ? "#f8fafc" : "#0f172a" },
  riderSubtext: { fontSize: 13, color: isDark ? "#9caec2" : "#64748b", marginTop: 2 },
  riderRating: { fontSize: 12, fontWeight: 'bold', color: '#f59e0b', marginTop: 2 },
  callButton: { backgroundColor: '#10b981', padding: 12, borderRadius: 25 },
  cancelRideButton: { backgroundColor: isDark ? "#1e293b" : "#f1f5f9", paddingVertical: 14, borderRadius: 25, alignItems: 'center' },
  cancelRideText: { color: '#ef4444', fontSize: 15, fontWeight: 'bold' },
  chatButton: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: "#0284c7", paddingVertical: 12, borderRadius: 12, marginBottom: 12 },
  chatButtonText: { color: "#ffffff", fontSize: 14, fontWeight: "700" },
  textInput: { flex: 1, fontSize: 15, color: isDark ? "#f8fafc" : "#0f172a" },
});