import React from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

export default function ActiveRidePanel({
  booking,
  onCancel,
  onMessageDriver,
  onDone,
  theme,
}) {
  const waiting = booking.status === "Waiting for driver";
  const completed = booking.status === "Drop Off / Complete";
  const driver = booking.driverDetails || {};

  const statusTitle = waiting
    ? "Finding your rider"
    : booking.status === "Proceed to Pick Up"
      ? "Your rider is on the way"
      : booking.status === "Arrived at Pick Up"
        ? "Your rider has arrived"
        : booking.status === "Passenger Picked Up"
          ? "Heading to your destination"
          : completed
            ? "Ride completed"
            : "You're on your ride";

  const statusDescription = waiting
    ? "Your request is being shared with available motorcycle riders."
    : booking.status === "Proceed to Pick Up"
      ? "Your rider accepted the request and is heading to your pickup point."
      : booking.status === "Arrived at Pick Up"
        ? "Your rider is waiting at the pickup point."
        : booking.status === "Passenger Picked Up"
          ? "Your rider has picked you up. Follow the route to your drop-off on the map."
          : completed
            ? "Thanks for riding with Moveon."
            : "Your ride is in progress. Follow the route on the map.";

  return (
    <ScrollView
      style={[
        styles.panel,
        { backgroundColor: theme.surface, borderColor: theme.border },
      ]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      bounces={false}
    >
      <View style={[styles.handle, { backgroundColor: theme.border }]} />

      <View style={styles.statusHeader}>
        <View style={[styles.statusIcon, { backgroundColor: theme.accentSoft }]}>
          <Ionicons
            name={completed ? "checkmark-circle" : "bicycle-outline"}
            size={22}
            color={theme.accent}
          />
        </View>
        <View style={styles.statusCopy}>
          <Text style={[styles.eyebrow, { color: theme.accent }]}>
            {completed ? "TRIP FINISHED" : "LIVE RIDE STATUS"}
          </Text>
          <Text style={[styles.title, { color: theme.text }]}>{statusTitle}</Text>
          <Text style={[styles.subtitle, { color: theme.muted }]}>{statusDescription}</Text>
        </View>
      </View>

      <View style={[styles.locationCard, { borderColor: theme.border }]}>
        <View style={styles.locationRow}>
          <View style={[styles.locationDot, styles.pickupDot]} />
          <View style={styles.locationCopy}>
            <Text style={[styles.locationLabel, { color: theme.muted }]}>PICKUP</Text>
            <Text style={[styles.locationValue, { color: theme.text }]} numberOfLines={2}>
              {booking.pickup || "Pickup location"}
            </Text>
          </View>
        </View>
        <View style={[styles.locationDivider, { backgroundColor: theme.border }]} />
        <View style={styles.locationRow}>
          <View style={[styles.locationDot, styles.destinationDot]} />
          <View style={styles.locationCopy}>
            <Text style={[styles.locationLabel, { color: theme.muted }]}>DROP-OFF</Text>
            <Text style={[styles.locationValue, { color: theme.text }]} numberOfLines={2}>
              {booking.destination || "Destination"}
            </Text>
            {!!booking.distance && (
              <Text style={[styles.distance, { color: theme.muted }]}>{booking.distance}</Text>
            )}
          </View>
        </View>
      </View>

      <View style={[styles.fareCard, { backgroundColor: theme.surfaceMuted }]}>
        <Text style={[styles.fareLabel, { color: theme.muted }]}>TOTAL RIDE FARE</Text>
        <Text style={[styles.fareAmount, { color: theme.text }]}>{booking.fare || "—"}</Text>
        <View style={styles.cashRow}>
          <Ionicons name="cash-outline" size={15} color={theme.accent} />
          <Text style={[styles.cashText, { color: theme.muted }]}>
            {booking.payment_method || "Cash"} payment
          </Text>
        </View>
        {!!booking.promo_code && (
          <Text style={[styles.optionInfo, { color: theme.accent }]}>
            Promo {booking.promo_code} applied{Number(booking.promo_discount) > 0
              ? " • saved ₱" + Number(booking.promo_discount).toFixed(2)
              : ""}
          </Text>
        )}
        {booking.raincoat_requested === true && (
          <Text style={[styles.optionInfo, { color: theme.text }]}>
            Raincoat requested • ₱{Number(booking.raincoat_fee || 19).toFixed(2)}
          </Text>
        )}
        {booking.insurance_plus === true && (
          <Text style={[styles.optionInfo, { color: theme.text }]}>
            Insurance Plus requested
          </Text>
        )}
        {Number(booking.rain_tip) > 0 && (
          <Text style={[styles.optionInfo, { color: theme.text }]}>
            Rain tip • ₱{Number(booking.rain_tip).toFixed(2)}
          </Text>
        )}
      </View>

      {!!booking.trip_notes && (
        <View style={[styles.notesCard, { borderColor: theme.border }]}>
          <Ionicons name="document-text-outline" size={17} color={theme.accent} />
          <View style={styles.notesCopy}>
            <Text style={[styles.notesLabel, { color: theme.muted }]}>PASSENGER NOTE</Text>
            <Text style={[styles.notesValue, { color: theme.text }]}>{booking.trip_notes}</Text>
          </View>
        </View>
      )}

      {!waiting && !completed && (
        <View style={[styles.driverCard, { borderColor: theme.border }]}>
          <View style={[styles.driverAvatar, { backgroundColor: theme.accentSoft }]}>
            <Ionicons name="person" size={23} color={theme.accent} />
          </View>
          <View style={styles.driverCopy}>
            <Text style={[styles.driverName, { color: theme.text }]}>
              {driver.name || "Loading rider details..."}
            </Text>
            <Text style={[styles.driverMeta, { color: theme.muted }]}>
              {(driver.vehicleType || "Motorcycle") +
                " • " +
                (driver.plateNumber || "Plate not provided")}
            </Text>
            {!!driver.phone && (
              <Text style={[styles.driverMeta, { color: theme.muted }]}>
                {driver.phone}
              </Text>
            )}
            {!!driver.ratingCount && (
              <View style={styles.ratingLine}>
                <Ionicons name="star" size={13} color="#E9A23B" />
                <Text style={[styles.ratingText, { color: theme.muted }]}>
                  {Number(driver.averageRating || 0).toFixed(1) +
                    " (" + driver.ratingCount + " ratings)"}
                </Text>
              </View>
            )}
          </View>
        </View>
      )}

      {booking.driver_id && !completed && (
        <TouchableOpacity
          style={[styles.secondaryButton, { borderColor: theme.accent }]}
          onPress={onMessageDriver}
          activeOpacity={0.82}
        >
          <Ionicons name="chatbubble-ellipses-outline" size={18} color={theme.accent} />
          <Text style={[styles.secondaryButtonText, { color: theme.accent }]}>Message rider</Text>
        </TouchableOpacity>
      )}

      {waiting && (
        <TouchableOpacity
          style={styles.cancelButton}
          onPress={onCancel}
          activeOpacity={0.82}
        >
          <Text style={styles.cancelButtonText}>Cancel ride request</Text>
        </TouchableOpacity>
      )}

      {completed && (
        <TouchableOpacity
          style={[styles.doneButton, { backgroundColor: theme.accent }]}
          onPress={onDone}
          activeOpacity={0.82}
        >
          <Text style={styles.doneButtonText}>Done</Text>
          <Ionicons name="checkmark" size={18} color="#FFFFFF" />
        </TouchableOpacity>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  panel: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    maxHeight: "63%",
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
  content: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 26 },
  handle: { width: 42, height: 5, borderRadius: 5, alignSelf: "center", marginBottom: 17 },
  statusHeader: { flexDirection: "row", alignItems: "center", marginBottom: 16 },
  statusIcon: { width: 44, height: 44, borderRadius: 15, alignItems: "center", justifyContent: "center" },
  statusCopy: { flex: 1, marginLeft: 12 },
  eyebrow: { fontSize: 10, fontWeight: "900", letterSpacing: 1 },
  title: { fontSize: 18, fontWeight: "900", marginTop: 3 },
  subtitle: { fontSize: 12, lineHeight: 16, marginTop: 4 },
  locationCard: { borderWidth: 1, borderRadius: 17, padding: 14 },
  locationRow: { flexDirection: "row", alignItems: "center", minHeight: 43 },
  locationDot: { width: 13, height: 13, borderRadius: 7, borderWidth: 2, borderColor: "#FFFFFF", marginRight: 12 },
  pickupDot: { backgroundColor: "#3287D8" },
  destinationDot: { backgroundColor: "#EF8A58" },
  locationCopy: { flex: 1 },
  locationLabel: { fontSize: 10, fontWeight: "900", letterSpacing: 0.8, marginBottom: 3 },
  locationValue: { fontSize: 14, lineHeight: 18, fontWeight: "700" },
  locationDivider: { height: 1, marginVertical: 8, marginLeft: 25 },
  distance: { fontSize: 11, marginTop: 3 },
  fareCard: { borderRadius: 16, padding: 15, marginTop: 12 },
  optionInfo: { fontSize: 11, marginTop: 6, fontWeight: "700" },
  notesCard: { flexDirection: "row", alignItems: "flex-start", gap: 9, borderWidth: 1, borderRadius: 14, padding: 12, marginTop: 11 },
  notesCopy: { flex: 1 },
  notesLabel: { fontSize: 10, fontWeight: "900", letterSpacing: 0.7 },
  notesValue: { fontSize: 13, lineHeight: 17, marginTop: 4, fontWeight: "600" },
  fareLabel: { fontSize: 10, letterSpacing: 0.9, fontWeight: "900" },
  fareAmount: { fontSize: 24, fontWeight: "900", marginTop: 4 },
  cashRow: { flexDirection: "row", alignItems: "center", marginTop: 5, gap: 6 },
  cashText: { fontSize: 11, fontWeight: "700" },
  driverCard: { flexDirection: "row", alignItems: "center", borderWidth: 1, borderRadius: 16, padding: 12, marginTop: 12 },
  driverAvatar: { width: 44, height: 44, borderRadius: 15, alignItems: "center", justifyContent: "center" },
  driverCopy: { flex: 1, marginLeft: 11 },
  driverName: { fontSize: 14, fontWeight: "900" },
  driverMeta: { fontSize: 11, marginTop: 3 },
  ratingLine: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 4 },
  ratingText: { fontSize: 11, fontWeight: "700" },
  secondaryButton: { minHeight: 47, borderWidth: 1.5, borderRadius: 15, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, marginTop: 13 },
  secondaryButtonText: { fontSize: 14, fontWeight: "900" },
  cancelButton: { minHeight: 47, borderRadius: 15, backgroundColor: "#FFF0EF", alignItems: "center", justifyContent: "center", marginTop: 13 },
  cancelButtonText: { color: "#CC4D46", fontSize: 14, fontWeight: "900" },
  doneButton: { minHeight: 50, borderRadius: 16, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, marginTop: 13 },
  doneButtonText: { color: "#FFFFFF", fontSize: 14, fontWeight: "900" },
});