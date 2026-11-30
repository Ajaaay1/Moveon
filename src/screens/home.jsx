import React, { useContext, useMemo, useRef } from "react";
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

  const {
    currentUser,
    activeBooking,
    createBooking,
    clearBooking,
    submitRiderRating,
    isDark,
    theme,
  } = useContext(AuthContext);

  const screenTheme = useMemo(
    () => ({
      ...theme,
      accent: isDark ? "#AA9BFF" : "#6758D8",
      accentSoft: isDark ? "#302B50" : "#F0EDFF",
    }),
    [theme, isDark]
  );

  const ride = usePassengerBooking({
    mapRef,
    params,
    currentUser,
    activeBooking,
    createBooking,
    clearBooking,
    submitRiderRating,
  });

  if (currentUser?.role === "driver") {
    return <Redirect href="/(tabs)/driverHome" />;
  }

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

      <DestinationSearch
        value={ride.searchQuery}
        onChangeText={ride.setSearchQuery}
        onSearch={ride.handleSearchDestination}
        loading={ride.isSearchingDestination}
        disabled={!!activeBooking}
        theme={screenTheme}
      />

      {!activeBooking && (
        <>
          <MapSelectionHint
            target={ride.selectionTarget}
            onCancel={ride.handleCloseSelection}
            theme={screenTheme}
          />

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
            onSelectLocation={ride.handleSelectLocation}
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
          onMessageDriver={() =>
            router.push({
              pathname: "/chat",
              params: { bookingId: activeBooking.id },
            })
          }
          onDone={ride.handleCancelBooking}
          theme={screenTheme}
        />
      )}

      <RatingModal
        visible={ride.isRatingModalOpen}
        isSubmitting={ride.isSubmittingRating}
        onSubmit={ride.handleSubmitRating}
        theme={screenTheme}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});