import React, { useEffect, useRef } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

const BLUE = "#0284C7";
const PALE_BLUE = "#E0F2FE";

export default function DestinationSearch({
  value,
  onChangeText,
  onSearch,
  loading,
  disabled,
  theme,
  searchTarget,
  onTargetChange,
  focusRequest = 0,
}) {
  const pickupSelected = searchTarget === "pickup";
  const inputRef = useRef(null);

  useEffect(() => {
    if (focusRequest > 0) {
      const focusTimer = setTimeout(() => inputRef.current?.focus(), 120);
      return () => clearTimeout(focusTimer);
    }
    return undefined;
  }, [focusRequest]);

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: "#FFFFFF", borderColor: "#E5EAF0" },
      ]}
    >
      <View style={styles.headerRow}>
        <View style={styles.headerIcon}>
          <Ionicons name="search" size={15} color={BLUE} />
        </View>
        <Text style={[styles.headerLabel, { color: theme.muted }]}>
          SEARCH ON MAP
        </Text>
      </View>

      <View style={[styles.targetSwitch, { backgroundColor: "#F1F5F9" }]}>
        <TouchableOpacity
          onPress={() => onTargetChange("pickup")}
          activeOpacity={0.8}
          style={[
            styles.targetButton,
            pickupSelected && styles.targetButtonActive,
          ]}
        >
          <Ionicons
            name="navigate-outline"
            size={15}
            color={pickupSelected ? "#FFFFFF" : theme.muted}
          />
          <Text
            style={[
              styles.targetText,
              { color: pickupSelected ? "#FFFFFF" : "#0F172A" },
            ]}
          >
            Pickup
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => onTargetChange("destination")}
          activeOpacity={0.8}
          style={[
            styles.targetButton,
            !pickupSelected && styles.targetButtonActive,
          ]}
        >
          <Ionicons
            name="location-outline"
            size={15}
            color={!pickupSelected ? "#FFFFFF" : "#64748B"}
          />
          <Text
            style={[
              styles.targetText,
              { color: !pickupSelected ? "#FFFFFF" : "#0F172A" },
            ]}
          >
            Drop-off
          </Text>
        </TouchableOpacity>
      </View>

      <View
        style={[
          styles.searchRow,
          { backgroundColor: "#FFFFFF", borderColor: "#E5EAF0" },
        ]}
      >
        <Ionicons name="search-outline" size={19} color="#64748B" />
        <TextInput
          ref={inputRef}
          style={[styles.input, { color: "#0F172A" }]}
          value={value}
          onChangeText={onChangeText}
          placeholder={
            pickupSelected
              ? "Search pickup location or address"
              : "Search destination or address"
          }
          placeholderTextColor="#8793A0"
          returnKeyType="search"
          onSubmitEditing={onSearch}
          editable={!disabled && !loading}
          autoCorrect={false}
        />
        <TouchableOpacity
          onPress={onSearch}
          disabled={disabled || loading || !value.trim()}
          style={[
            styles.searchButton,
            (disabled || loading || !value.trim()) && styles.searchButtonDisabled,
          ]}
          activeOpacity={0.8}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" size="small" />
          ) : (
            <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    top: 52,
    left: 16,
    right: 16,
    zIndex: 12,
    elevation: 12,
    padding: 11,
    borderRadius: 19,
    borderWidth: 1,
    shadowColor: "#000000",
    shadowOpacity: 0.13,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 5 },
  },
  headerRow: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 8 },
  headerIcon: {
    width: 25,
    height: 25,
    borderRadius: 9,
    backgroundColor: PALE_BLUE,
    alignItems: "center",
    justifyContent: "center",
  },
  headerLabel: { fontSize: 9, fontWeight: "900", letterSpacing: 0.9 },
  targetSwitch: {
    flexDirection: "row",
    borderRadius: 12,
    padding: 3,
    gap: 4,
    marginBottom: 8,
  },
  targetButton: {
    flex: 1,
    minHeight: 32,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderRadius: 9,
  },
  targetButtonActive: { backgroundColor: BLUE },
  targetText: { fontSize: 11, fontWeight: "900" },
  searchRow: {
    minHeight: 45,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    paddingLeft: 11,
    paddingRight: 4,
    borderRadius: 13,
    borderWidth: 1,
  },
  input: { flex: 1, minWidth: 0, fontSize: 12, paddingVertical: 9 },
  searchButton: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: BLUE,
    alignItems: "center",
    justifyContent: "center",
  },
  searchButtonDisabled: { opacity: 0.45 },
});
