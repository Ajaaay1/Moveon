import React, { useContext, useMemo, useRef, useState, useCallback } from "react";
import { View, StyleSheet } from "react-native";
import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { AuthContext } from "./AuthContext";
import DestinationSearch from "../components/DestinationSearch";
import PassengerMap from "../components/PassengerMap";
import MapSelectionHint from "../components/MapSelectionHint";
import BookingBottomSheet from "../components/BookingBottomSheet";
import ActiveRidePanel from "../components/ActiveRidePanel";
import RatingModal from "../components/ratingModal";
import usePassengerBooking from "../hooks/usePassengerBooking";

export default function HomeScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const mapRef = useRef(null);
  const [sheetExpanded, setSheetExpanded] = useState(false);
  const [bookingStep, setBookingStep] = useState("service");
  const [selectedService, setSelectedService] = useState("Motorcycle");
  const { currentUser, authLoading, activeBooking, createBooking, clearBooking, submitRiderRating, theme } = useContext(AuthContext);

  const screenTheme = useMemo(() => ({
    ...theme,
    accent: "#0284C7",
    accentSoft: "#E0F2FE",
  }), [theme]);

  const ride = usePassengerBooking({
    mapRef, params, currentUser, activeBooking, createBooking, clearBooking,
    submitRiderRating, selectedService, setSheetExpanded,
  });

  const toggleSheet = useCallback((expanded) => setSheetExpanded(expanded), []);

  if (authLoading) return null;
  if (!currentUser) return <Redirect href="/login" />;
  if (currentUser?.role === "driver") return <Redirect href="/(tabs)/driverHome" />;

  return (
    <View style={[styles.container, { backgroundColor: screenTheme.background }]}>
      <PassengerMap
        mapRef={mapRef}
        initialRegion={ride.initialRegion}
        currentLocation={ride.currentLocation}
        destination={ride.destination}
        routeCoordinates={ride.routeCoordinates}
        onMapPress={ride.handleMapPress}
        theme={screenTheme}
      />

      {!activeBooking && bookingStep === "locations" && sheetExpanded && !ride.selectionTarget && (
        <DestinationSearch
          value={ride.searchQuery}
          onChangeText={ride.setSearchQuery}
          onSearch={ride.handleSearchDestination}
          loading={ride.isSearchingDestination}
          disabled={false}
          searchTarget={ride.searchTarget}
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
            distance={ride.distance}
            estimatedFare={ride.estimatedFare}
            isCalculatingRoute={ride.isCalculatingRoute}
            routeError={ride.routeError}
            isSubmitting={ride.isSubmittingBooking}
            isGettingCurrentLocation={ride.isGettingCurrentLocation}
            sheetExpanded={sheetExpanded}
            onToggleExpanded={toggleSheet}
            bookingStep={bookingStep}
            selectedService={selectedService}
            onSelectService={(service) => {
              setSelectedService(service);
              setBookingStep("locations");
              setSheetExpanded(true);
            }}
            onBackToServices={() => {
              setBookingStep("service");
              setSheetExpanded(true);
            }}
            onSelectLocation={ride.handleSelectLocation}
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

      <RatingModal visible={ride.isRatingModalOpen} isSubmitting={ride.isSubmittingRating} onSubmit={ride.handleSubmitRating} theme={screenTheme} />
    </View>
  );
}

const styles = StyleSheet.create({ container: { flex: 1 } });
