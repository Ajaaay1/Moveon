import React, { useState, useEffect, useContext, useRef } from "react";
import { 
  AppState,
  StyleSheet, 
  Text,
  TouchableOpacity, 
  View, 
  Alert, 
  BackHandler,
  Platform,
} from "react-native";
import { Redirect, useRouter, useLocalSearchParams } from "expo-router";
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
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
  const [mapReady, setMapReady] = useState(false);
  const pickupWasManuallySet = useRef(false);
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
  const [pinMode, setPinMode] = useState(null);
  const [locationSelectionMethod, setLocationSelectionMethod] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [promoCode, setPromoCode] = useState("");
  const [tripNotes, setTripNotes] = useState("");
  const [rainTip, setRainTip] = useState(0);
  const [insurancePlus, setInsurancePlus] = useState(false);


  useEffect(() => {
    let isMounted = true;
    let locationRequestInProgress = false;

    const refreshDeviceLocation = async (askForPermission = false) => {
      if (locationRequestInProgress || activeBooking || pickupWasManuallySet.current) return;
      locationRequestInProgress = true;

      try {
        const permission = askForPermission
          ? await Location.requestForegroundPermissionsAsync()
          : await Location.getForegroundPermissionsAsync();

        if (!permission.granted) {
          if (isMounted && !currentLocation) {
            setPickupText(
              permission.canAskAgain
                ? "Enable location access or choose a pickup location"
                : "Enable location in phone settings or choose a pickup location"
            );
          }
          return;
        }

        // Use a recent cached position first so the map can center quickly.
        const lastKnown = await Location.getLastKnownPositionAsync({
          maxAge: 120000,
          requiredAccuracy: 1000,
        });

        if (lastKnown && isMounted && !pickupWasManuallySet.current) {
          const cachedCoords = {
            latitude: lastKnown.coords.latitude,
            longitude: lastKnown.coords.longitude,
          };
          setCurrentLocation(cachedCoords);
          setPickupText("Current Location");
        }

        // Then request a fresh position from the phone's location provider.
        const location = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
          mayShowUserSettingsDialog: true,
        });

        if (!isMounted || activeBooking || pickupWasManuallySet.current) return;

        const coords = {
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
        };

        setCurrentLocation(coords);
        setInitialRegion({
          ...coords,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        });

        try {
          const [address] = await Location.reverseGeocodeAsync(coords);
          if (!isMounted || pickupWasManuallySet.current) return;

          const pickupAddress = address
            ? [address.name, address.street, address.district, address.city]
                .filter((part, index, items) => part && items.indexOf(part) === index)
                .join(", ")
            : "";
          setPickupText(pickupAddress || "Current Location");
        } catch (error) {
          if (isMounted && !pickupWasManuallySet.current) {
            setPickupText("Current Location");
          }
        }
      } catch (error) {
        console.warn("Moveon could not refresh the device location:", error);
        if (isMounted && !currentLocation) {
          setPickupText("Unable to get location. Search or pin your pickup.");
        }
      } finally {
        locationRequestInProgress = false;
      }
    };

    // Ask once when the passenger screen opens.
    refreshDeviceLocation(true);

    // Re-check permissions and refresh GPS when the user returns from phone Settings.
    const appStateSubscription = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        refreshDeviceLocation(false);
      }
    });

    return () => {
      isMounted = false;
      appStateSubscription.remove();
    };
  }, [activeBooking?.id]);

  // initialRegion only sets the map's first viewport. Move the camera when GPS
  // or a manually selected pickup becomes available after the map has mounted.
  useEffect(() => {
    if (!mapReady || !currentLocation || activeBooking) return;

    mapRef.current?.animateToRegion(
      {
        ...currentLocation,
        latitudeDelta: 0.012,
        longitudeDelta: 0.012,
      },
      650
    );
  }, [
    mapReady,
    currentLocation?.latitude,
    currentLocation?.longitude,
    activeBooking?.id,
  ]);

  // Request the road distance and route so the fare uses the calculated route.
  useEffect(() => {
    let active = true;

    const fetchMapboxRoute = async (start, end) => {
      if (!MAPBOX_ACCESS_TOKEN) {
        setRouteError("");
        setRouteNotice("Mapbox is unavailable. Fare uses an approximate road-distance estimate.");
        setDistance(getEstimatedRoadDistanceKm(start, end));
        setRouteCoordinates([start, end]);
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
          const estimatedDistance = getEstimatedRoadDistanceKm(start, end);
          setRouteCoordinates([start, end]);
          setDistance(estimatedDistance);
          setRouteError("");
          setRouteNotice("Mapbox route unavailable. Showing an approximate fare based on estimated road distance.");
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

  const startLocationSearch = (target) => {
    setPinMode(target);
    setLocationSelectionMethod("search");
    setSearchQuery("");
  };

  const startLocationPin = (target) => {
    setPinMode(target);
    setLocationSelectionMethod("pin");
    setSearchQuery("");
  };

  const handleCloseBookingForm = () => {
    setIsFormOpen(false);
    setPinMode(null);
    setLocationSelectionMethod(null);
  };

  const handleMapPress = async (e) => {
    // Map taps only set a location after the passenger chooses "Pin on Map".
    if (activeBooking || locationSelectionMethod !== "pin" || !pinMode) return;

    const pinnedCoords = e.nativeEvent.coordinate;
    const target = pinMode;
    const fallbackText = `${pinnedCoords.latitude.toFixed(5)}, ${pinnedCoords.longitude.toFixed(5)}`;
    let readableText = fallbackText;

    try {
      const [address] = await Location.reverseGeocodeAsync(pinnedCoords);
      readableText = address
        ? [address.name, address.street, address.district, address.city]
            .filter((part, index, items) => part && items.indexOf(part) === index)
            .join(", ") || fallbackText
        : fallbackText;
    } catch (error) {
      console.log("Pinned location reverse geocoding error:", error);
    }

    if (target === "pickup") {
      pickupWasManuallySet.current = true;
      setCurrentLocation(pinnedCoords);
      setPickupText(readableText);
    } else {
      setDestination(pinnedCoords);
      setDestinationText(readableText);
    }
    setPinMode(null);
    setLocationSelectionMethod(null);
    setSearchQuery("");
  };

  const handleSearchDestination = async () => {
    const query = searchQuery.trim();
    if (!query || isSearchingDestination || activeBooking) return;

    if (locationSelectionMethod !== "search" || !pinMode) {
      Alert.alert("Choose a Location", "Tap Search beside Pickup or Drop-off before entering a place.");
      return;
    }

    setIsSearchingDestination(true);
    try {
      const matches = await Location.geocodeAsync(query);
      if (!matches?.length) {
        Alert.alert("Place Not Found", "Try a more complete address or nearby landmark.");
        return;
      }

      const coords = { latitude: matches[0].latitude, longitude: matches[0].longitude };
      const target = pinMode;
      if (target === "pickup") {
        pickupWasManuallySet.current = true;
        setCurrentLocation(coords);
        setPickupText(query);
      } else {
        setDestination(coords);
        setDestinationText(query);
      }

      setPinMode(null);
      setLocationSelectionMethod(null);
      setSearchQuery("");
      mapRef.current?.animateToRegion({ ...coords, latitudeDelta: 0.01, longitudeDelta: 0.01 }, 500);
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

    const result = await createBooking({
      passenger: currentUser?.full_name || "Passenger",
      service: selectedService || "Motorcycle",
      pickupCoords: currentLocation,
      destinationCoords: destination,
      destinationText,
      pickup: pickupText || "Current Location",
      distance: `${distance.toFixed(2)} km`,
      fare: `₱${(estimatedFare + rainTip).toFixed(2)}`,
      paymentMethod,
      promoCode: paymentMethod === "Promo" ? promoCode.trim() : "",
      notes: tripNotes.trim(),
      rainTip,
      insurancePlus,
    });

    setIsSubmittingBooking(false);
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
      Alert.alert("Destination Required", "Pin your drop-off location on the map first.");
      return;
    }
    if (!pickupText || pickupText === "Getting current location...") {
      Alert.alert("Pickup Required", "Wait for your current location or pin a pickup point.");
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
    const result = await submitRiderRating(activeBooking.id, rating);
    setIsSubmittingRating(false);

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
        provider={Platform.OS === "android" ? PROVIDER_GOOGLE : undefined}
        style={styles.map}
        showsUserLocation={true}
        showsMyLocationButton={true}
        initialRegion={initialRegion || { latitude: 8.4542, longitude: 124.6319, latitudeDelta: 0.04, longitudeDelta: 0.04 }}
        onMapReady={() => setMapReady(true)}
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
        selectionMethod={locationSelectionMethod}
        pinMode={pinMode}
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
          onCloseForm={handleCloseBookingForm}
          onConfirmBooking={handleConfirmBooking}
          onSearchPickup={() => startLocationSearch("pickup")}
          onPinPickup={() => startLocationPin("pickup")}
          onSearchDestination={() => startLocationSearch("destination")}
          onPinDestination={() => startLocationPin("destination")}
          hasPickup={!!currentLocation}
          pinMode={pinMode}
          selectionMethod={locationSelectionMethod}
          paymentMethod={paymentMethod}
          onPaymentChange={setPaymentMethod}
          promoCode={promoCode}
          onPromoChange={setPromoCode}
          notes={tripNotes}
          onNotesChange={setTripNotes}
          rainTip={rainTip}
          onRainTipChange={setRainTip}
          insurance={insurancePlus}
          onInsuranceChange={setInsurancePlus}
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