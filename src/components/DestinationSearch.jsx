import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

const BLUE = "#0284C7";
const PALE_BLUE = "#E0F2FE";

export default function DestinationSearch({ theme }) {
  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.surface, borderColor: theme.border },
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
  headerRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  headerIcon: {
    width: 25,
    height: 25,
    borderRadius: 9,
    backgroundColor: PALE_BLUE,
    alignItems: "center",
    justifyContent: "center",
  },
  headerLabel: { fontSize: 9, fontWeight: "900", letterSpacing: 0.9 },
});
