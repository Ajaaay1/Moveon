import React from "react";
import { ActivityIndicator, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

export default function DestinationSearch({ value, onChangeText, onSearch, loading, disabled, theme, searchTarget, onTargetChange }) {
  return (
    <View style={[styles.container, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <View style={styles.targetRow}>
        <TouchableOpacity onPress={() => onTargetChange("pickup")} style={[styles.targetButton, searchTarget === "pickup" && styles.targetActive]}>
          <Ionicons name="navigate-outline" size={14} color={searchTarget === "pickup" ? "#FFFFFF" : theme.accent} />
          <Text style={[styles.targetText, { color: searchTarget === "pickup" ? "#FFFFFF" : theme.text }]}>Pickup</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => onTargetChange("destination")} style={[styles.targetButton, searchTarget === "destination" && styles.targetActive]}>
          <Ionicons name="location-outline" size={14} color={searchTarget === "destination" ? "#FFFFFF" : theme.accent} />
          <Text style={[styles.targetText, { color: searchTarget === "destination" ? "#FFFFFF" : theme.text }]}>Drop-off</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.searchRow}>
      <Ionicons name="search-outline" size={20} color={theme.muted} />
      <TextInput
        style={[styles.input, { color: theme.text }]}
        value={value}
        onChangeText={onChangeText}
        placeholder={searchTarget === "pickup" ? "Search pickup location or address" : "Search drop-off location or address"}
        placeholderTextColor={theme.muted}
        returnKeyType="search"
        onSubmitEditing={onSearch}
        editable={!disabled && !loading}
      />
      <TouchableOpacity onPress={onSearch} disabled={disabled || loading || !value.trim()} style={styles.searchButton}>
        {loading ? <ActivityIndicator color={theme.accent} /> : <Ionicons name="arrow-forward-circle" size={27} color={theme.accent} />}
      </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { position: "absolute", top: 52, left: 16, right: 16, zIndex: 12, elevation: 8, gap: 6, paddingHorizontal: 10, paddingVertical: 8, borderRadius: 15, borderWidth: 1 },
  targetRow: { flexDirection: "row", gap: 6 },
  targetButton: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10, backgroundColor: "transparent" },
  targetActive: { backgroundColor: "#0284C7" },
  targetText: { fontSize: 10, fontWeight: "800" },
  searchRow: { flexDirection: "row", alignItems: "center", gap: 9, paddingLeft: 4, paddingRight: 2 },
  input: { flex: 1, fontSize: 14, paddingVertical: 9 },
  searchButton: { padding: 3 },
});
