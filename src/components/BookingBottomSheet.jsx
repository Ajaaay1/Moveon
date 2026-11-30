import React from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

export default function BookingBottomSheet({
  pickupText,
  destinationText,
  hasPickup,
  hasDestination,
  selectionTarget,
  distance,
  estimatedFare,
  isCalculatingRoute,
  routeError,
  isSubmitting,
  onSelectLocation,
  onSwapLocations,
  onConfirmBooking,
  theme,
}) {
  const canBook =
    hasPickup &&
    hasDestination &&
    distance > 0 &&
    !isCalculatingRoute &&
    !routeError &&
    !isSubmitting;

  const locationRowStyle = (target) => [
    styles.locationRow,
    selectionTarget === target && {
      borderColor: theme.accent,
      backgroundColor: theme.accentSoft,
    },
  ];

  return (
    <ScrollView
      style={[
        styles.sheet,
        {
          backgroundColor: theme.surface,
          borderColor: theme.border,
        },
      ]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      bounces={false}
    >
      <View style={[styles.handle, { backgroundColor: theme.border }]} />

      <View style={styles.header}>
        <View style={styles.headingCopy}>
          <Text style={[styles.eyebrow, { color: theme.accent }]}>YOUR NEXT RIDE</Text>
          <Text style={[styles.title, { color: theme.text }]}>Set your locations</Text>
          <Text style={[styles.subtitle, { color: theme.muted }]}>
            Pin both points before you book
          </Text>
        </View>

        <View style={[styles.serviceChip, { backgroundColor: theme.accentSoft }]}>
          <Ionicons name="bicycle-outline" size={18} color={theme.accent} />
          <Text style={[styles.serviceText, { color: theme.accent }]}>Motorcycle</Text>
        </View>
      </View>

      <View style={[styles.locationCard, { borderColor: theme.border, backgroundColor: theme.surface }]}>
        <TouchableOpacity
          style={locationRowStyle("pickup")}
          onPress={() => onSelectLocation("pickup")}
          activeOpacity={0.78}
        >
          <View style={styles.markerColumn}>
            <View style={[styles.marker, styles.pickupMarker]} />
            <View style={[styles.markerLine, { backgroundColor: theme.border }]} />
          </View>
          <View style={styles.locationCopy}>
            <Text style={[styles.locationLabel, { color: theme.muted }]}>PICKUP</Text>
            <Text style={[styles.locationValue, { color: theme.text }]} numberOfLines={2}>
              {pickupText || "Choose your pickup point"}
            </Text>
          </View>
          <View style={styles.rowAction}>
            <Text style={[styles.pinLabel, { color: theme.accent }]}>
              {selectionTarget === "pickup" ? "PINNING" : "CHANGE"}
            </Text>
            <Ionicons name="map-outline" size={17} color={theme.accent} />
          </View>
        </TouchableOpacity>

        <View style={styles.swapRow}>
          <View style={[styles.divider, { backgroundColor: theme.border }]} />
          <TouchableOpacity
            style={[styles.swapButton, { backgroundColor: theme.surface, borderColor: theme.border }]}
            onPress={onSwapLocations}
            activeOpacity={0.75}
            disabled={!hasPickup || !hasDestination}
          >
            <Ionicons name="swap-vertical" size={19} color={theme.accent} />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={locationRowStyle("destination")}
          onPress={() => onSelectLocation("destination")}
          activeOpacity={0.78}
        >
          <View style={styles.markerColumn}>
            <View style={[styles.marker, styles.destinationMarker]} />
          </View>
          <View style={styles.locationCopy}>
            <Text style={[styles.locationLabel, { color: theme.muted }]}>DROP-OFF</Text>
            <Text style={[styles.locationValue, { color: theme.text }]} numberOfLines={2}>
              {destinationText || "Search or tap the map to choose"}
            </Text>
          </View>
          <View style={styles.rowAction}>
            <Text style={[styles.pinLabel, { color: theme.accent }]}>
              {selectionTarget === "destination" ? "PINNING" : "CHANGE"}
            </Text>
            <Ionicons name="map-outline" size={17} color={theme.accent} />
          </View>
        </TouchableOpacity>
      </View>

      <View style={[styles.routeInfo, { backgroundColor: theme.surfaceMuted }]}>
        <View style={styles.routeIcon}>
          {isCalculatingRoute ? (
            <ActivityIndicator size="small" color={theme.accent} />
          ) : (
            <Ionicons name="map-outline" size={18} color={theme.accent} />
          )}
        </View>
        <View style={styles.routeCopy}>
          <Text style={[styles.routeTitle, { color: theme.text }]}>
            {isCalculatingRoute
              ? "Calculating your route"
              : distance > 0
                ? "Road route calculated"
                : "Route distance"}
          </Text>
          <Text style={[styles.routeSubtitle, { color: theme.muted }]}>
            {routeError
              ? "We could not calculate this route."
              : distance > 0
                ? distance.toFixed(2) + " km via Mapbox"
                : "Choose pickup and drop-off points to continue."}
          </Text>
        </View>
        {distance > 0 && !routeError && (
          <Text style={[styles.distance, { color: theme.accent }]}>
            {distance.toFixed(1)} km
          </Text>
        )}
      </View>

      {!!routeError && (
        <View style={styles.errorRow}>
          <Ionicons name="alert-circle-outline" size={17} color="#DC5454" />
          <Text style={styles.errorText}>{routeError}</Text>
        </View>
      )}

      <View style={[styles.paymentCard, { borderColor: theme.border, backgroundColor: theme.surface }]}>
        <View style={styles.paymentMethod}>
          <Text style={[styles.paymentLabel, { color: theme.muted }]}>PAYMENT METHOD</Text>
          <View style={[styles.cashChip, { backgroundColor: theme.surfaceMuted }]}>
            <Ionicons name="cash-outline" size={17} color={theme.accent} />
            <Text style={[styles.cashText, { color: theme.text }]}>Cash after the ride</Text>
          </View>
        </View>
        <View style={[styles.paymentDivider, { backgroundColor: theme.border }]} />
        <Text style={[styles.paymentLabel, { color: theme.muted }]}>ESTIMATED FARE</Text>
        <Text style={[styles.fareAmount, { color: theme.text }]}>
          {distance > 0 && !routeError ? "₱" + estimatedFare.toFixed(2) : "—"}
        </Text>
        <Text style={[styles.fareNote, { color: theme.muted }]}>
          ₱50 base fare + ₱25 per road kilometer
        </Text>
      </View>

      <TouchableOpacity
        style={[
          styles.bookButton,
          { backgroundColor: theme.accent },
          !canBook && styles.disabledButton,
        ]}
        onPress={onConfirmBooking}
        activeOpacity={0.85}
        disabled={!canBook}
      >
        {isSubmitting ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <>
            <Text style={styles.bookButtonText}>
              {isCalculatingRoute ? "Calculating route..." : "Book Motorcycle"}
            </Text>
            <Ionicons name="arrow-forward" size={19} color="#FFFFFF" />
          </>
        )}
      </TouchableOpacity>

      <Text style={[styles.footerNote, { color: theme.muted }]}>
        Check your pinned locations and estimated fare before confirming.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    maxHeight: "64%",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    elevation: 18,
    shadowColor: "#000000",
    shadowOpacity: 0.15,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: -5 },
    zIndex: 10,
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 26,
  },
  handle: {
    width: 42,
    height: 5,
    borderRadius: 5,
    alignSelf: "center",
    marginBottom: 17,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 15,
    gap: 8,
  },
  headingCopy: { flex: 1 },
  eyebrow: { fontSize: 10, fontWeight: "800", letterSpacing: 1.1 },
  title: { fontSize: 20, fontWeight: "800", marginTop: 3 },
  subtitle: { fontSize: 12, marginTop: 3 },
  serviceChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: 14,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  serviceText: { fontSize: 12, fontWeight: "800" },
  locationCard: {
    borderWidth: 1,
    borderRadius: 19,
    padding: 9,
  },
  locationRow: {
    minHeight: 62,
    borderWidth: 1,
    borderColor: "transparent",
    borderRadius: 13,
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 8,
    gap: 10,
  },
  markerColumn: {
    width: 18,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  marker: { width: 13, height: 13, borderRadius: 7, borderWidth: 2, borderColor: "#FFFFFF" },
  pickupMarker: { backgroundColor: "#3287D8" },
  destinationMarker: { backgroundColor: "#EF8A58" },
  markerLine: { width: 2, height: 18, marginTop: 5, borderRadius: 2 },
  locationCopy: { flex: 1, minWidth: 0 },
  locationLabel: { fontSize: 9, letterSpacing: 0.8, fontWeight: "800", marginBottom: 4 },
  locationValue: { fontSize: 13, fontWeight: "700", lineHeight: 18 },
  rowAction: { alignItems: "center", justifyContent: "center", minWidth: 53, gap: 3 },
  pinLabel: { fontSize: 8, fontWeight: "900", letterSpacing: 0.5 },
  swapRow: {
    height: 27,
    alignItems: "flex-end",
    justifyContent: "center",
    paddingRight: 8,
  },
  divider: { position: "absolute", left: 35, right: 9, height: 1 },
  swapButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    elevation: 2,
  },
  routeInfo: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 15,
    paddingHorizontal: 12,
    paddingVertical: 11,
    marginTop: 12,
  },
  routeIcon: { width: 30, alignItems: "center", justifyContent: "center" },
  routeCopy: { flex: 1, marginLeft: 8 },
  routeTitle: { fontSize: 12, fontWeight: "800" },
  routeSubtitle: { fontSize: 10, marginTop: 3, lineHeight: 14 },
  distance: { fontSize: 12, fontWeight: "900", marginLeft: 8 },
  errorRow: { flexDirection: "row", alignItems: "flex-start", gap: 7, marginTop: 8, paddingHorizontal: 3 },
  errorText: { flex: 1, color: "#DC5454", fontSize: 11, lineHeight: 15 },
  paymentCard: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 13,
    marginTop: 12,
  },
  paymentMethod: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  paymentLabel: { fontSize: 9, letterSpacing: 0.8, fontWeight: "900" },
  cashChip: { flexDirection: "row", alignItems: "center", gap: 6, borderRadius: 10, paddingHorizontal: 9, paddingVertical: 6 },
  cashText: { fontSize: 11, fontWeight: "700" },
  paymentDivider: { height: 1, marginVertical: 10 },
  fareAmount: { fontSize: 27, fontWeight: "900", marginTop: 3 },
  fareNote: { fontSize: 10, marginTop: 3 },
  bookButton: {
    minHeight: 54,
    borderRadius: 18,
    marginTop: 12,
    paddingHorizontal: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  bookButtonText: { color: "#FFFFFF", fontSize: 15, fontWeight: "900" },
  disabledButton: { opacity: 0.42 },
  footerNote: { fontSize: 9, textAlign: "center", marginTop: 9, lineHeight: 13 },
});