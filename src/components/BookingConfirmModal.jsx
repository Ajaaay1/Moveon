import React from "react";
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

export default function BookingConfirmModal({
  visible,
  service,
  pickup,
  destination,
  distance,
  fare,
  discount,
  raincoat,
  rainTip,
  total,
  theme,
  onReviewAgain,
  onBookRide,
}) {
  if (!theme) return null;

  const money = (value) => "₱" + Number(value || 0).toFixed(2);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onReviewAgain}
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={[styles.title, { color: theme.text }]}>
            Confirm {service} Ride
          </Text>

          <ScrollView style={styles.details} showsVerticalScrollIndicator={false}>
            <Text style={[styles.label, { color: theme.muted }]}>Pickup</Text>
            <Text style={[styles.value, { color: theme.text }]}>{pickup}</Text>

            <Text style={[styles.label, { color: theme.muted }]}>Destination</Text>
            <Text style={[styles.value, { color: theme.text }]}>{destination}</Text>

            <View style={[styles.divider, { backgroundColor: theme.border }]} />
            <View style={styles.row}>
              <Text style={[styles.label, { color: theme.muted }]}>Distance</Text>
              <Text style={[styles.value, { color: theme.text }]}>{Number(distance || 0).toFixed(2)} km</Text>
            </View>
            <View style={styles.row}>
              <Text style={[styles.label, { color: theme.muted }]}>Ride fare</Text>
              <Text style={[styles.value, { color: theme.text }]}>{money(fare)}</Text>
            </View>
            {discount > 0 && (
              <View style={styles.row}>
                <Text style={[styles.label, { color: theme.muted }]}>Promo discount</Text>
                <Text style={[styles.value, { color: theme.text }]}>-{money(discount)}</Text>
              </View>
            )}
            {raincoat > 0 && (
              <View style={styles.row}>
                <Text style={[styles.label, { color: theme.muted }]}>Raincoat</Text>
                <Text style={[styles.value, { color: theme.text }]}>{money(raincoat)}</Text>
              </View>
            )}
            {rainTip > 0 && (
              <View style={styles.row}>
                <Text style={[styles.label, { color: theme.muted }]}>Rain tip</Text>
                <Text style={[styles.value, { color: theme.text }]}>{money(rainTip)}</Text>
              </View>
            )}
            <View style={[styles.divider, { backgroundColor: theme.border }]} />
            <View style={styles.row}>
              <Text style={[styles.totalLabel, { color: theme.text }]}>Total cash payment</Text>
              <Text style={[styles.totalValue, { color: theme.accent }]}>{money(total)}</Text>
            </View>
          </ScrollView>

          <View style={[styles.actions, { backgroundColor: theme.background, borderColor: theme.border }]}>
            <TouchableOpacity
              onPress={onReviewAgain}
              activeOpacity={0.8}
              style={[styles.button, styles.secondaryButton, { borderColor: theme.border }]}
            >
              <Text style={[styles.buttonText, { color: theme.text }]}>Review Again</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={onBookRide}
              activeOpacity={0.8}
              style={[styles.button, { backgroundColor: theme.accent }]}
            >
              <Text style={[styles.buttonText, styles.primaryText]}>Book Ride</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.58)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  card: {
    width: "100%",
    maxWidth: 420,
    maxHeight: "82%",
    borderRadius: 18,
    borderWidth: 1,
    paddingTop: 20,
    paddingHorizontal: 20,
    paddingBottom: 14,
    elevation: 18,
  },
  title: { fontSize: 19, fontWeight: "700", marginBottom: 14 },
  details: { flexGrow: 0 },
  label: { fontSize: 12, fontWeight: "600", marginTop: 8 },
  value: { fontSize: 14, lineHeight: 19, marginTop: 2 },
  divider: { height: 1, marginVertical: 10 },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 12 },
  totalLabel: { fontSize: 14, fontWeight: "700", flex: 1 },
  totalValue: { fontSize: 17, fontWeight: "800" },
  actions: {
    flexDirection: "row",
    gap: 9,
    borderWidth: 1,
    borderRadius: 13,
    padding: 8,
    marginTop: 16,
  },
  button: {
    flex: 1,
    minHeight: 42,
    borderRadius: 9,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 8,
  },
  secondaryButton: { borderWidth: 1 },
  buttonText: { fontSize: 13, fontWeight: "700" },
  primaryText: { color: "#FFFFFF" },
});
