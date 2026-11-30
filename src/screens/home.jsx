import React, { useContext, useMemo, useRef, useState, useEffect } from "react";
import { View, StyleSheet } from "react-native";
import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { AuthContext } from "./AuthContext";
import DestinationSearch from "../components/DestinationSearch";
import PassengerMap from "../components/PassengerMap";
import MapSelectionHint from "../components/MapSelectionHint";
import BookingBottomSheet from "../components/BookingBottomSheet";
import ActiveRidePanel from "../components/ActiveRidePanel";
import RatingModal from "../components/ratingModal";
import BookingConfirmModal from "../components/BookingConfirmModal";
import usePassengerBooking from "../hooks/usePassengerBooking";
import { supabase } from "../lib/supabase";

const MAPBOX_ACCESS_TOKEN = process.env.EXPO_PUBLIC_MAPBOX_TOKEN;

export default function HomeScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const mapRef = useRef(null);
  const [bookingStep, setBookingStep] = useState("service");
  const [selectedService, setSelectedService] = useState("Motorcycle");
  const [recentTrips, setRecentTrips] = useState([]);
  const [searchFocusRequest, setSearchFocusRequest] = useState(0);
  const [searchOnMapActive, setSearchOnMapActive] = useState(false);
  const [liveRideRouteCoordinates, setLiveRideRouteCoordinates] = useState([]);
  const { currentUser, authLoading, activeBooking, createBooking, clearBooking, submitRiderRating, theme } = useContext(AuthContext);

  useEffect(() => {
    const passengerId = currentUser?.id;
    if (!passengerId || currentUser?.role !== "passenger") {
      setRecentTrips([]);
      return undefined;
    }

    let mounted = true;
    const loadRecentTrips = async () => {
      const { data, error } = await supabase
        .from("bookings")
        .select("id, service, pickup, destination, pickup_coords, destination_coords, created_at")
        .eq("passenger_id", passengerId)
        .eq("status", "completed")
        .order("created_at", { ascending: false })
        .limit(5);

      if (error) {
        console.warn("Recent trips could not be loaded:", error.message);
        return;
      }

      if (mounted) setRecentTrips(data || []);
    };

    loadRecentTrips();
    return () => {
      mounted = false;
    };
  }, [currentUser?.id, currentUser?.role]);

  const screenTheme = useMemo(() => ({ ...theme }), [theme]);

  const ride = usePassengerBooking({
    mapRef, params, currentUser, activeBooking, createBooking, clearBooking,
    submitRiderRating, selectedService, setBookingStep, setSearchOnMapActive,
  });

  useEffect(() => {
    if (!activeBooking) {
      setLiveRideRouteCoordinates([]);
      return undefined;
    }

    const driver = activeBooking.driverCoords;
    const target = activeBooking.status === "Passenger Picked Up"
      ? activeBooking.destinationCoords
      : ["Proceed to Pick Up", "Arrived at Pick Up"].includes(activeBooking.status)
        ? activeBooking.pickupCoords
        : null;

    if (
      !MAPBOX_ACCESS_TOKEN ||
      !driver ||
      !target ||
      !Number.isFinite(Number(driver.latitude)) ||
      !Number.isFinite(Number(driver.longitude)) ||
      !Number.isFinite(Number(target.latitude)) ||
      !Number.isFinite(Number(target.longitude))
    ) {
      setLiveRideRouteCoordinates([]);
      return undefined;
    }

    let active = true;
    const fetchLiveRideRoute = async () => {
      try {
        const url =
          "https://api.mapbox.com/directions/v5/mapbox/driving/" +
          Number(driver.longitude) + "," + Number(driver.latitude) + ";" +
          Number(target.longitude) + "," + Number(target.latitude) +
          "?geometries=geojson&access_token=" + MAPBOX_ACCESS_TOKEN;
        const response = await fetch(url);
        const data = await response.json();

        if (!active) return;
        if (response.ok && data.routes?.length) {
          setLiveRideRouteCoordinates(
            data.routes[0].geometry.coordinates.map((coordinate) => ({
              latitude: coordinate[1],
              longitude: coordinate[0],
            }))
          );
        } else {
          setLiveRideRouteCoordinates([]);
        }
      } catch (error) {
        if (active) {
          console.warn("Passenger live route could not be loaded:", error.message);
          setLiveRideRouteCoordinates([]);
        }
      }
    };

    fetchLiveRideRoute();
    return () => {
      active = false;
    };
  }, [
    activeBooking?.id,
    activeBooking?.status,
    activeBooking?.driverCoords?.latitude,
    activeBooking?.driverCoords?.longitude,
    activeBooking?.pickupCoords?.latitude,
    activeBooking?.pickupCoords?.longitude,
    activeBooking?.destinationCoords?.latitude,
    activeBooking?.destinationCoords?.longitude,
  ]);




  if (authLoading) return null;
  if (!currentUser) return <Redirect href="/login" />;
  if (currentUser?.role === "driver") return <Redirect href="/(tabs)/driverHome" />;

  return (
    <View style={[styles.container, { backgroundColor: screenTheme.background }]}>
      <PassengerMap
        mapRef={mapRef}
        initialRegion={ride.initialRegion}
        currentLocation={activeBooking ? activeBooking.driverCoords : ride.currentLocation}
        currentLocationTitle={activeBooking ? "Rider location" : "Pickup location"}
        pickupLocation={activeBooking?.pickupCoords || null}
        destination={
          activeBooking
            ? activeBooking.status === "Passenger Picked Up" || activeBooking.status === "Drop Off / Complete"
              ? activeBooking.destinationCoords
              : null
            : ride.destination
        }
        routeCoordinates={activeBooking ? liveRideRouteCoordinates : ride.routeCoordinates}
        followTarget={
          activeBooking
            ? activeBooking.status === "Passenger Picked Up"
              ? activeBooking.destinationCoords
              : activeBooking.pickupCoords
            : null
        }
        onMapPress={ride.handleMapPress}
        theme={screenTheme}
      />

      {!activeBooking && !ride.selectionTarget && (
        <DestinationSearch
          value={ride.searchQuery}
          onChangeText={ride.setSearchQuery}
          onSearch={ride.handleSearchDestination}
          loading={ride.isSearchingDestination}
          disabled={false}
          searchTarget={ride.searchTarget}
          focusRequest={searchOnMapActive ? searchFocusRequest : 0}
          onCancel={() => setSearchOnMapActive(false)}
          onTargetChange={(target) => {
            ride.setSearchTarget(target);
            ride.setSearchQuery("");
          }}
          theme={screenTheme}
        />
      )}

      {!activeBooking && (
        <>
          <MapSelectionHint target={ride.selectionTarget} onCancel={ride.handleCloseSelection} theme={screenTheme} />
          <BookingBottomSheet
            pickupText={ride.pickupText}
            destinationText={ride.destinationText}
            hasPickup={!!ride.currentLocation}
            hasDestination={!!ride.destination}
            selectionTarget={ride.selectionTarget}
            searchOnMapActive={searchOnMapActive}
            distance={ride.distance}
            estimatedFare={ride.estimatedFare}
            totalFare={ride.totalFare}
            paymentMethod={ride.paymentMethod}
            onSelectPaymentMethod={ride.setPaymentMethod}
            tripNotes={ride.tripNotes}
            onChangeTripNotes={ride.setTripNotes}
            promoCodeInput={ride.promoCodeInput}
            onChangePromoCode={ride.setPromoCodeInput}
            appliedPromo={ride.appliedPromo}
            promoDiscount={ride.promoDiscount}
            promoStatus={ride.promoStatus}
            isApplyingPromo={ride.isApplyingPromo}
            onApplyPromo={ride.handleApplyPromo}
            onRemovePromo={ride.handleRemovePromo}
            insurancePlus={ride.insurancePlus}
            onToggleInsurancePlus={() => ride.setInsurancePlus((value) => !value)}
            raincoatRequested={ride.raincoatRequested}
            onToggleRaincoat={() => ride.setRaincoatRequested((value) => !value)}
            raincoatFee={ride.raincoatFee}
            rainTip={ride.rainTip}
            onSelectRainTip={ride.setRainTip}
            isCalculatingRoute={ride.isCalculatingRoute}
            routeError={ride.routeError}
            isSubmitting={ride.isSubmittingBooking}
            isGettingCurrentLocation={ride.isGettingCurrentLocation}
            bookingStep={bookingStep}
            selectedService={selectedService}
            recentTrips={recentTrips}
            onRebookTrip={(trip) => {
              setSelectedService(trip.service === "Car" ? "Car" : "Motorcycle");
              ride.handleRebookTrip(trip);
            }}
            onSelectService={(service) => {
              setSelectedService(service);
              if (service === "Car") ride.setRaincoatRequested(false);
              setBookingStep("locations");
            }}
            onBackToServices={() => {
              setBookingStep("service");
            }}
            onSelectLocation={ride.handleSelectLocation}
            onSearchLocation={(target) => {
              ride.setSearchTarget(target);
              ride.setSearchQuery("");
              setSearchOnMapActive(true);
              setSearchFocusRequest((value) => value + 1);
            }}
            onUseCurrentLocation={ride.handleUseCurrentLocation}
            onSwapLocations={ride.handleSwapLocations}
            onConfirmBooking={ride.handleConfirmBooking}
            theme={screenTheme}
          />
        </>
      )}

      {activeBooking && (
        <ActiveRidePanel
          booking={activeBooking}
          onCancel={ride.handleCancelBooking}
          onMessageDriver={() => router.push({ pathname: "/chat", params: { bookingId: activeBooking.id } })}
          onDone={ride.handleCancelBooking}
          theme={screenTheme}
        />
      )}

      <BookingConfirmModal
        visible={ride.isConfirmBookingOpen}
        service={selectedService}
        pickup={ride.pickupText}
        destination={ride.destinationText}
        distance={ride.distance}
        fare={ride.estimatedFare}
        discount={ride.promoDiscount}
        raincoat={ride.raincoatFee}
        rainTip={ride.rainTip}
        total={ride.totalFare}
        theme={screenTheme}
        onReviewAgain={ride.closeConfirmBooking}
        onBookRide={ride.confirmBooking}
      />
      <RatingModal visible={ride.isRatingModalOpen} isSubmitting={ride.isSubmittingRating} onSubmit={ride.handleSubmitRating} theme={screenTheme} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
});
