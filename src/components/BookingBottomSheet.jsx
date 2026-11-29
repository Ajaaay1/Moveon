import React, { useEffect, useRef } from "react";
import { Animated, Dimensions, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Logo from "./logo";

export default function BookingBottomSheet({
  isServiceOpen, isFormOpen, isPinningLocation, selectedService, pickupText, destinationText,
  hasPickup, hasDestination, pinMode, selectionMethod, distance, estimatedFare,
  isCalculatingRoute, routeError, routeNotice, isSubmitting,
  paymentMethod, onPaymentChange, promoCode, onPromoChange, notes, onNotesChange,
  rainTip, onRainTipChange, insurance, onInsuranceChange,
  onSearchPickup, onPinPickup, onSearchDestination, onPinDestination, onOpenService, onCloseService,
  onSelectService, onCloseForm, onConfirmBooking, theme,
}) {
  const sheetTranslateY = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(sheetTranslateY, {
      toValue: isPinningLocation ? 1 : 0,
      duration: 260,
      useNativeDriver: true,
    }).start();
  }, [isPinningLocation, sheetTranslateY]);

  const sheetAnimationStyle = {
    transform: [{
      translateY: sheetTranslateY.interpolate({
        inputRange: [0, 1],
        outputRange: [0, Dimensions.get("window").height],
      }),
    }],
  };

  const disabled = !hasPickup || !hasDestination || isCalculatingRoute ||
    !!routeError || distance <= 0 || isSubmitting;
  const muted = theme.textMuted || "#64748b";
  if (isServiceOpen) {
    return (
      <View style={[styles.expanded, { backgroundColor: theme.surface }]}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.text }]}>Choose your ride</Text>
          <TouchableOpacity onPress={onCloseService}><Ionicons name="close" size={25} color={theme.text} /></TouchableOpacity>
        </View>
        <Text style={[styles.sectionLabel, { color: muted }]}>Available service</Text>
        <TouchableOpacity style={styles.serviceCard} activeOpacity={0.85} onPress={() => onSelectService("Motorcycle")}>
          <Logo size={64} />
          <Text style={[styles.serviceText, { color: theme.text }]}>Motorcycle</Text>
          <Text style={styles.serviceHint}>Fast and convenient rides</Text>
        </TouchableOpacity>
      </View>
    );
  }
  if (isFormOpen) {
    return (
      <Animated.View style={[styles.expanded, styles.formSheet, { backgroundColor: theme.surface }, sheetAnimationStyle]}>
        <View style={styles.handle} />
        <View style={styles.header}>
          <View>
            <Text style={[styles.title, { color: theme.text }]}>Your trip details</Text>
            <Text style={[styles.sectionLabel, { color: muted, marginBottom: 0 }]}>{selectedService || "Motorcycle"}</Text>
          </View>
          <TouchableOpacity onPress={onCloseForm}><Ionicons name="close" size={25} color={theme.text} /></TouchableOpacity>
        </View>

        <View style={styles.locationCard}>
          <View style={styles.locationGroup}>
            <View style={styles.locationRow}>
              <Ionicons name="radio-button-on" size={21} color="#0284c7" />
              <View style={styles.locationText}>
                <Text style={styles.inputLabel}>PICKUP</Text>
                <Text numberOfLines={2} style={[styles.inputValue, { color: theme.text }]}>{pickupText || "Choose your pickup location"}</Text>
              </View>
            </View>
            <View style={styles.locationActions}>
              <TouchableOpacity
                style={[styles.locationAction, pinMode === "pickup" && selectionMethod === "search" && styles.locationActionSelected]}
                onPress={onSearchPickup}
                activeOpacity={0.8}
              >
                <Ionicons name="search-outline" size={15} color="#0284c7" />
                <Text style={styles.locationActionText}>Search</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.locationAction, pinMode === "pickup" && selectionMethod === "pin" && styles.locationActionSelected]}
                onPress={onPinPickup}
                activeOpacity={0.8}
              >
                <Ionicons name="map-outline" size={15} color="#0284c7" />
                <Text style={styles.locationActionText}>Pin on Map</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.locationGroup}>
            <View style={styles.locationRow}>
              <Ionicons name="location" size={22} color="#f97316" />
              <View style={styles.locationText}>
                <Text style={styles.inputLabel}>DROP-OFF</Text>
                <Text numberOfLines={2} style={[styles.inputValue, { color: theme.text }]}>{destinationText || "Choose your drop-off location"}</Text>
              </View>
            </View>
            <View style={styles.locationActions}>
              <TouchableOpacity
                style={[styles.locationAction, pinMode === "destination" && selectionMethod === "search" && styles.locationActionSelected]}
                onPress={onSearchDestination}
                activeOpacity={0.8}
              >
                <Ionicons name="search-outline" size={15} color="#0284c7" />
                <Text style={styles.locationActionText}>Search</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.locationAction, pinMode === "destination" && selectionMethod === "pin" && styles.locationActionSelected]}
                onPress={onPinDestination}
                activeOpacity={0.8}
              >
                <Ionicons name="map-outline" size={15} color="#0284c7" />
                <Text style={styles.locationActionText}>Pin on Map</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
        <Text style={styles.hint}>
          {selectionMethod === "pin" && pinMode
            ? `Tap the map to pin your ${pinMode === "pickup" ? "pickup" : "drop-off"} location.`
            : selectionMethod === "search" && pinMode
              ? `Search for a ${pinMode === "pickup" ? "pickup" : "drop-off"} address or landmark in the search bar above.`
              : isCalculatingRoute
                ? "Calculating route and fare…"
                : routeError || routeNotice || (hasPickup && hasDestination
                  ? `Route distance: ${distance.toFixed(2)} km`
                  : "For each location, choose Search or Pin on Map.")}
        </Text>

        <ScrollView style={styles.optionsScroll} showsVerticalScrollIndicator={false}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Payment method</Text>
          <View style={styles.choiceRow}>
            {["Cash", "Promo"].map((item) => (
              <TouchableOpacity key={item} onPress={() => onPaymentChange(item)} style={[styles.choice, paymentMethod === item && styles.choiceSelected]}>
                <Ionicons name={item === "Cash" ? "cash-outline" : "pricetag-outline"} size={18} color={paymentMethod === item ? "#0284c7" : muted} />
                <Text style={[styles.choiceText, { color: theme.text }]}>{item}</Text>
              </TouchableOpacity>
            ))}
          </View>
          {paymentMethod === "Promo" && (
            <TextInput value={promoCode} onChangeText={onPromoChange} placeholder="Enter promo code" placeholderTextColor={muted} autoCapitalize="characters" style={[styles.textField, { color: theme.text, borderColor: theme.border || "#dbe4ee" }]} />
          )}
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Trip notes</Text>
          <TextInput value={notes} onChangeText={onNotesChange} placeholder="Add pickup instructions (optional)" placeholderTextColor={muted} multiline style={[styles.textField, styles.notesField, { color: theme.text, borderColor: theme.border || "#dbe4ee" }]} />
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Trip add-ons</Text>
          <TouchableOpacity style={styles.optionRow} onPress={() => onInsuranceChange(!insurance)}>
            <Ionicons name="shield-checkmark-outline" size={20} color="#0284c7" />
            <Text style={[styles.optionText, { color: theme.text }]}>Insurance Plus</Text>
            <Text style={styles.toggleText}>{insurance ? "Added ✓" : "Add"}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.optionRow} onPress={() => onRainTipChange(rainTip === 0 ? 20 : 0)}>
            <Ionicons name="rainy-outline" size={20} color="#0284c7" />
            <Text style={[styles.optionText, { color: theme.text }]}>Rain tip</Text>
            <Text style={styles.toggleText}>{rainTip ? `₱${rainTip} ✓` : "Add ₱20"}</Text>
          </TouchableOpacity>
          <View style={styles.fareBox}>
            <View style={styles.fareRow}>
              <Text style={styles.inputLabel}>ESTIMATED FARE</Text>
              <Text style={styles.fareAmount}>{distance > 0 && !routeError ? `₱${(estimatedFare + rainTip).toFixed(2)}` : "—"}</Text>
            </View>
            <Text style={styles.note}>Includes selected rain tip if added. Final fare is based on the available route estimate.</Text>
          </View>
        </ScrollView>
        <TouchableOpacity style={[styles.confirmButton, disabled && styles.disabled]} onPress={onConfirmBooking} activeOpacity={0.85} disabled={disabled}>
          <Text style={styles.confirmText}>{isSubmitting ? "Sending request…" : "Book Motorcycle"}</Text>
        </TouchableOpacity>
      </Animated.View>
    );
  }
  return (
    <View style={[styles.bottom, { backgroundColor: theme.surface }]}>
      <TouchableOpacity style={styles.serviceRow} onPress={onOpenService} activeOpacity={0.7}>
        <Text style={[styles.serviceText, { color: theme.text }]}>🛵 Motorcycle</Text>
        <Ionicons name="chevron-forward" size={20} color="#0284c7" />
      </TouchableOpacity>
      <Text style={styles.hint}>Choose your pickup and drop-off points on the map.</Text>
      <TouchableOpacity style={styles.bookButton} onPress={onOpenService} activeOpacity={0.85}>
        <Text style={styles.confirmText}>Choose service</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  bottom: { position: "absolute", bottom: 0, left: 0, right: 0, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 22, paddingTop: 18, paddingBottom: 34, elevation: 12 },
  expanded: { position: "absolute", bottom: 0, left: 0, right: 0, borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingHorizontal: 20, paddingTop: 18, paddingBottom: 28, elevation: 18, zIndex: 20 },
  formSheet: { maxHeight: "82%" },
  handle: { alignSelf: "center", width: 42, height: 5, borderRadius: 5, backgroundColor: "#cbd5e1", marginBottom: 14 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
  title: { fontSize: 21, fontWeight: "800" },
  sectionLabel: { fontSize: 13, color: "#64748b", marginBottom: 14, fontWeight: "600" },
  serviceCard: { width: "100%", backgroundColor: "#e0f2fe", borderRadius: 20, padding: 20, alignItems: "center", gap: 7 },
  serviceText: { fontSize: 17, fontWeight: "800" },
  serviceHint: { fontSize: 12, color: "#64748b" },
  locationCard: { borderWidth: 1, borderColor: "#dbeafe", borderRadius: 16, paddingHorizontal: 13, backgroundColor: "#f8fbff" },
  locationGroup: { paddingVertical: 9 },
  locationRow: { flexDirection: "row", alignItems: "center", gap: 11 },
  locationText: { flex: 1 },
  locationActions: { flexDirection: "row", gap: 9, marginLeft: 32, marginTop: 9 },
  locationAction: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 8, borderWidth: 1, borderColor: "#dbeafe", borderRadius: 9, backgroundColor: "#ffffff" },
  locationActionSelected: { borderColor: "#0284c7", backgroundColor: "#e0f2fe" },
  locationActionText: { color: "#0369a1", fontSize: 12, fontWeight: "800" },
  inputLabel: { fontSize: 10, color: "#64748b", fontWeight: "800", letterSpacing: 0.6 },
  inputValue: { fontSize: 14, fontWeight: "700", marginTop: 3 },
  divider: { height: 1, backgroundColor: "#e2e8f0", marginLeft: 31 },
  hint: { fontSize: 11, color: "#64748b", marginTop: 9, marginBottom: 10 },
  optionsScroll: { flexGrow: 0, marginTop: 3 },
  sectionTitle: { fontSize: 14, fontWeight: "800", marginTop: 12, marginBottom: 8 },
  choiceRow: { flexDirection: "row", gap: 10 },
  choice: { flex: 1, borderWidth: 1, borderColor: "#dbe4ee", borderRadius: 12, padding: 11, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  choiceSelected: { borderColor: "#0284c7", backgroundColor: "#e0f2fe" },
  choiceText: { fontSize: 13, fontWeight: "700" },
  textField: { borderWidth: 1, borderRadius: 11, paddingHorizontal: 12, paddingVertical: 10, marginTop: 8, fontSize: 13 },
  notesField: { minHeight: 54, textAlignVertical: "top" },
  optionRow: { flexDirection: "row", alignItems: "center", paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: "#e2e8f0", gap: 10 },
  optionText: { flex: 1, fontSize: 13, fontWeight: "600" },
  toggleText: { color: "#0284c7", fontSize: 12, fontWeight: "800" },
  fareBox: { backgroundColor: "#eff8ff", borderRadius: 14, padding: 13, marginTop: 14, marginBottom: 10 },
  fareRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  fareAmount: { color: "#0284c7", fontSize: 23, fontWeight: "900" },
  note: { color: "#64748b", fontSize: 10, marginTop: 5 },
  confirmButton: { backgroundColor: "#0ea5e9", paddingVertical: 15, borderRadius: 28, alignItems: "center", marginTop: 10 },
  confirmText: { color: "#ffffff", fontSize: 15, fontWeight: "800" },
  bookButton: { backgroundColor: "#0ea5e9", paddingVertical: 15, borderRadius: 28, alignItems: "center", marginTop: 8 },
  serviceRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 7 },
  disabled: { opacity: 0.45 },
});
