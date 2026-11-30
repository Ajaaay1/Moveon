import React, { useMemo } from "react";
import {
  ActivityIndicator,
  PanResponder,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

const BLUE = "#0284C7";
const PALE_BLUE = "#E0F2FE";
const DARK_TEXT = "#0F172A";
const MUTED_TEXT = "#475569";

function ActionButton({ icon, label, onPress, loading, theme, secondary }) {
  return (
    <TouchableOpacity
      style={[
        styles.actionButton,
        secondary
          ? { backgroundColor: theme.surface, borderColor: theme.border, borderWidth: 1 }
          : { backgroundColor: theme.accentSoft || PALE_BLUE, borderColor: theme.accentSoft || PALE_BLUE, borderWidth: 1 },
      ]}
      onPress={onPress}
      disabled={loading}
      activeOpacity={0.78}
    >
      {loading ? (
        <ActivityIndicator size="small" color={BLUE} />
      ) : (
        <Ionicons name={icon} size={16} color={BLUE} />
      )}
      <Text style={[styles.actionText, { color: secondary ? theme.text : DARK_TEXT }]}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

function ServiceCard({ icon, title, description, onPress }) {
  return (
    <TouchableOpacity style={styles.serviceCard} onPress={onPress} activeOpacity={0.82}>
      <View style={styles.serviceIcon}>
        <Ionicons name={icon} size={40} color={BLUE} />
      </View>
      <Text style={styles.serviceName}>{title}</Text>
      <Text style={styles.serviceDescription}>{description}</Text>
      <View style={styles.serviceArrow}>
        <Ionicons name="arrow-forward" size={15} color={BLUE} />
      </View>
    </TouchableOpacity>
  );
}

export default function BookingBottomSheet(p) {
  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gesture) => Math.abs(gesture.dy) > 8,
        onPanResponderRelease: (_, gesture) => {
          if (gesture.dy < -24) p.onToggleExpanded(true);
          if (gesture.dy > 24) p.onToggleExpanded(false);
        },
      }),
    [p.onToggleExpanded]
  );

  const canBook =
    p.hasPickup &&
    p.hasDestination &&
    p.distance > 0 &&
    !p.isCalculatingRoute &&
    !p.routeError &&
    !p.isSubmitting;

  return (
    <View
      style={[
        styles.sheet,
        {
          backgroundColor: p.theme.surface,
          borderColor: p.theme.border,
          maxHeight: p.sheetExpanded ? "88%" : 116,
        },
      ]}
    >
      <View {...pan.panHandlers} style={styles.dragArea}>
        <View style={[styles.handle, { backgroundColor: p.theme.muted + "70" }]} />
        <TouchableOpacity
          style={styles.heading}
          activeOpacity={0.85}
          onPress={() => p.onToggleExpanded(!p.sheetExpanded)}
        >
          <View style={styles.headingCopy}>
            <Text style={styles.eyebrow}>MOVEON • PASSENGER</Text>
            <Text style={[styles.title, { color: p.theme.text }]}>
              {p.sheetExpanded
                ? p.bookingStep === "service"
                  ? "Hi! Asa ta padulong?"
                  : "Book a ride"
                : "Choose a ride"}
            </Text>
            {!p.sheetExpanded && (
              <Text style={[styles.headingSubtitle, { color: p.theme.muted }]}>
                Select your service and set your trip
              </Text>
            )}
          </View>
          <View style={styles.expandButton}>
            <Ionicons
              name={p.sheetExpanded ? "chevron-down" : "chevron-up"}
              size={22}
              color={BLUE}
            />
          </View>
        </TouchableOpacity>
      </View>

      {p.sheetExpanded && (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          bounces={false}
        >
          {p.bookingStep === "service" ? (
            <>
              <View style={styles.sectionHeading}>
                <Text style={[styles.sectionTitle, { color: p.theme.text }]}>
                  Select a service type
                </Text>
                <Text style={[styles.sectionSubtitle, { color: p.theme.muted }]}>
                  Choose the ride that fits your trip.
                </Text>
              </View>

              <View style={styles.serviceGrid}>
                <ServiceCard
                  icon="bicycle-outline"
                  title="Motorcycle"
                  description="Quick solo rides"
                  onPress={() => p.onSelectService("Motorcycle")}
                />
                <ServiceCard
                  icon="car-sport-outline"
                  title="Car"
                  description="More room to ride"
                  onPress={() => p.onSelectService("Car")}
                />
              </View>

              <View style={[styles.infoStrip, { backgroundColor: p.theme.surfaceMuted }]}>
                <Ionicons name="shield-checkmark-outline" size={17} color={BLUE} />
                <Text style={[styles.infoText, { color: p.theme.muted }]}>
                  Choose a service to continue to pickup and drop-off.
                </Text>
              </View>
            </>
          ) : (
            <>
              <View style={styles.tripHeading}>
                <View style={styles.headingCopy}>
                  <Text style={[styles.sectionTitle, { color: p.theme.text }]}>
                    Set your trip locations
                  </Text>
                  <Text style={[styles.sectionSubtitle, { color: p.theme.muted }]}>
                    Search an address or pin both points on the map.
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.changeRideButton}
                  onPress={p.onBackToServices}
                  activeOpacity={0.8}
                >
                  <Ionicons name="swap-horizontal" size={14} color={BLUE} />
                  <Text style={styles.changeRideText}>Change ride</Text>
                </TouchableOpacity>
              </View>

              <View
                style={[
                  styles.tripCard,
                  { backgroundColor: p.theme.surface, borderColor: p.theme.border },
                ]}
              >
                <View style={styles.tripLocationRow}>
                  <View style={styles.markerColumn}>
                    <View style={styles.pickupMarker} />
                    <View style={[styles.markerLine, { backgroundColor: p.theme.border }]} />
                  </View>
                  <View style={styles.locationCopy}>
                    <Text style={styles.pickupLabel}>PICKUP</Text>
                    <Text style={[styles.locationValue, { color: p.theme.text }]} numberOfLines={2}>
                      {p.pickupText || "Choose your pickup point"}
                    </Text>
                    <View style={styles.actionRow}>
                      <ActionButton
                        icon="navigate-outline"
                        label="Use current location"
                        onPress={p.onUseCurrentLocation}
                        loading={p.isGettingCurrentLocation}
                        theme={p.theme}
                        secondary
                      />
                      <ActionButton
                        icon="map-outline"
                        label="Pin on map"
                        onPress={() => p.onSelectLocation("pickup")}
                        theme={p.theme}
                      />
                    </View>
                  </View>
                </View>

                <View style={[styles.tripDivider, { backgroundColor: p.theme.border }]} />

                <View style={styles.tripLocationRow}>
                  <View style={styles.markerColumn}>
                    <View style={styles.dropoffMarker} />
                  </View>
                  <View style={styles.locationCopy}>
                    <Text style={styles.dropoffLabel}>DROP-OFF</Text>
                    <Text style={[styles.locationValue, { color: p.theme.text }]} numberOfLines={2}>
                      {p.destinationText || "Search or pin your destination"}
                    </Text>
                    <View style={styles.actionRow}>
                      <ActionButton
                        icon="map-outline"
                        label="Pin on map"
                        onPress={() => p.onSelectLocation("destination")}
                        theme={p.theme}
                      />
                    </View>
                  </View>
                </View>

                <TouchableOpacity
                  style={[styles.swapLocations, { borderTopColor: p.theme.border }]}
                  onPress={p.onSwapLocations}
                  disabled={!p.hasPickup || !p.hasDestination}
                  activeOpacity={0.8}
                >
                  <Ionicons name="swap-vertical" size={17} color={BLUE} />
                  <Text style={styles.swapText}>Swap pickup and drop-off</Text>
                </TouchableOpacity>
              </View>

              <View style={[styles.paymentCard, { backgroundColor: p.theme.surfaceMuted }]}>
                <View style={styles.paymentIcon}>
                  <Ionicons name="cash-outline" size={19} color={BLUE} />
                </View>
                <View style={styles.paymentCopy}>
                  <Text style={[styles.paymentTitle, { color: p.theme.text }]}>
                    Cash
                  </Text>
                  <Text style={[styles.paymentSubtitle, { color: p.theme.muted }]}>
                    Pay the driver after the ride.
                  </Text>
                </View>
                <View style={styles.paymentSelected}>
                  <Ionicons name="checkmark-circle" size={19} color={BLUE} />
                  <Text style={styles.paymentSelectedText}>Selected</Text>
                </View>
              </View>

              <View style={[styles.fareCard, { borderColor: p.theme.border, backgroundColor: p.theme.surface }]}>
                <View style={styles.fareHeader}>
                  <View style={styles.headingCopy}>
                    <Text style={[styles.fareLabel, { color: p.theme.muted }]}>
                      ESTIMATED FARE
                    </Text>
                    <Text style={[styles.fareSubLabel, { color: p.theme.muted }]}>
                      {p.distance > 0
                        ? p.distance.toFixed(2) + " km road distance"
                        : "Calculated from the selected route"}
                    </Text>
                  </View>
                  <Text style={[styles.fareAmount, { color: p.theme.text }]}>
                    {p.distance > 0 && !p.routeError
                      ? "₱" + p.estimatedFare.toFixed(2)
                      : "—"}
                  </Text>
                </View>

                <View style={[styles.fareDivider, { backgroundColor: p.theme.border }]} />
                <View style={styles.fareBreakdownRow}>
                  <Text style={[styles.fareBreakdownText, { color: p.theme.muted }]}>
                    Base fare
                  </Text>
                  <Text style={[styles.fareBreakdownValue, { color: p.theme.text }]}>
                    ₱50.00
                  </Text>
                </View>
                <View style={styles.fareBreakdownRow}>
                  <Text style={[styles.fareBreakdownText, { color: p.theme.muted }]}>
                    Road distance rate
                  </Text>
                  <Text style={[styles.fareBreakdownValue, { color: p.theme.text }]}>
                    ₱25 / km
                  </Text>
                </View>

                {p.isCalculatingRoute && (
                  <View style={styles.routeStatus}>
                    <ActivityIndicator size="small" color={BLUE} />
                    <Text style={[styles.routeStatusText, { color: p.theme.muted }]}>
                      Calculating road route...
                    </Text>
                  </View>
                )}
                {!!p.routeError && (
                  <Text style={styles.routeError}>{p.routeError}</Text>
                )}
              </View>

              <TouchableOpacity
                style={[styles.bookButton, !canBook && styles.bookButtonDisabled]}
                onPress={p.onConfirmBooking}
                disabled={!canBook}
                activeOpacity={0.85}
              >
                {p.isSubmitting ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <>
                    <Text style={styles.bookButtonText}>
                      Book {p.selectedService}
                    </Text>
                    <Ionicons name="arrow-forward" size={19} color="#FFFFFF" />
                  </>
                )}
              </TouchableOpacity>
            </>
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderTopWidth: 1,
    paddingTop: 8,
    paddingBottom: 12,
    elevation: 20,
    shadowColor: "#000000",
    shadowOpacity: 0.16,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: -5 },
    zIndex: 20,
    overflow: "hidden",
  },
  dragArea: { paddingHorizontal: 20, paddingBottom: 12 },
  handle: { width: 44, height: 5, borderRadius: 5, alignSelf: "center", marginBottom: 10 },
  heading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  headingCopy: { flex: 1, minWidth: 0 },
  eyebrow: { fontSize: 9, fontWeight: "900", letterSpacing: 1.1, color: BLUE },
  title: { fontSize: 21, fontWeight: "900", marginTop: 3 },
  headingSubtitle: { fontSize: 11, marginTop: 3 },
  expandButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: PALE_BLUE,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 12,
  },
  scroll: { flexGrow: 0 },
  content: { paddingHorizontal: 18, paddingTop: 4, paddingBottom: 22 },
  sectionHeading: { marginBottom: 4 },
  sectionTitle: { fontSize: 17, fontWeight: "900" },
  sectionSubtitle: { fontSize: 11, lineHeight: 16, marginTop: 4 },
  serviceGrid: { flexDirection: "row", gap: 12, marginTop: 15 },
  serviceCard: {
    flex: 1,
    minHeight: 184,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "#C5E8F8",
    backgroundColor: PALE_BLUE,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 10,
    paddingVertical: 16,
  },
  serviceIcon: {
    width: 76,
    height: 76,
    borderRadius: 24,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  serviceName: { color: DARK_TEXT, fontSize: 15, fontWeight: "900" },
  serviceDescription: { color: MUTED_TEXT, fontSize: 10, marginTop: 4 },
  serviceArrow: {
    position: "absolute",
    right: 12,
    bottom: 12,
    width: 25,
    height: 25,
    borderRadius: 13,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  infoStrip: {
    minHeight: 42,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    borderRadius: 13,
    marginTop: 14,
  },
  infoText: { flex: 1, fontSize: 10, lineHeight: 15 },
  tripHeading: { flexDirection: "row", alignItems: "center", marginBottom: 13 },
  changeRideButton: {
    minHeight: 34,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: PALE_BLUE,
    marginLeft: 8,
  },
  changeRideText: { color: BLUE, fontSize: 10, fontWeight: "900" },
  tripCard: { borderWidth: 1, borderRadius: 20, padding: 14 },
  tripLocationRow: { flexDirection: "row", alignItems: "flex-start", gap: 11 },
  markerColumn: { width: 15, alignItems: "center", paddingTop: 3 },
  pickupMarker: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 3,
    borderColor: BLUE,
    backgroundColor: "#FFFFFF",
  },
  dropoffMarker: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: "#E87936",
    borderWidth: 2,
    borderColor: "#FFFFFF",
  },
  markerLine: { width: 2, height: 38, marginTop: 5 },
  locationCopy: { flex: 1, minWidth: 0 },
  pickupLabel: { color: BLUE, fontSize: 10, fontWeight: "900", letterSpacing: 0.8, marginBottom: 4 },
  dropoffLabel: { color: "#E87936", fontSize: 10, fontWeight: "900", letterSpacing: 0.8, marginBottom: 4 },
  locationValue: { fontSize: 13, lineHeight: 18, fontWeight: "800" },
  actionRow: { flexDirection: "row", flexWrap: "wrap", gap: 7, marginTop: 10 },
  actionButton: {
    minHeight: 36,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 10,
    borderRadius: 11,
  },
  actionText: { fontSize: 10, fontWeight: "800" },
  tripDivider: { height: 1, marginVertical: 13, marginLeft: 26 },
  swapLocations: {
    minHeight: 40,
    borderTopWidth: 1,
    marginTop: 13,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
  },
  swapText: { color: BLUE, fontSize: 11, fontWeight: "900" },
  paymentCard: {
    minHeight: 68,
    borderRadius: 16,
    paddingHorizontal: 13,
    paddingVertical: 11,
    marginTop: 12,
    flexDirection: "row",
    alignItems: "center",
  },
  paymentIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: PALE_BLUE,
  },
  paymentCopy: { flex: 1, marginLeft: 10 },
  paymentTitle: { fontSize: 13, fontWeight: "900" },
  paymentSubtitle: { fontSize: 10, marginTop: 3 },
  paymentSelected: { flexDirection: "row", alignItems: "center", gap: 4 },
  paymentSelectedText: { color: BLUE, fontSize: 9, fontWeight: "800" },
  fareCard: { borderWidth: 1, borderRadius: 17, padding: 14, marginTop: 12 },
  fareHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  fareLabel: { fontSize: 9, fontWeight: "900", letterSpacing: 0.9 },
  fareSubLabel: { fontSize: 10, marginTop: 4 },
  fareAmount: { fontSize: 25, fontWeight: "900", marginLeft: 8 },
  fareDivider: { height: 1, marginVertical: 11 },
  fareBreakdownRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 4 },
  fareBreakdownText: { fontSize: 10 },
  fareBreakdownValue: { fontSize: 10, fontWeight: "800" },
  routeStatus: { flexDirection: "row", alignItems: "center", gap: 7, marginTop: 10 },
  routeStatusText: { fontSize: 10 },
  routeError: { color: "#E05252", fontSize: 10, lineHeight: 15, marginTop: 9 },
  bookButton: {
    minHeight: 52,
    borderRadius: 16,
    backgroundColor: BLUE,
    marginTop: 13,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
  },
  bookButtonText: { color: "#FFFFFF", fontSize: 15, fontWeight: "900" },
  bookButtonDisabled: { opacity: 0.42 },
});
