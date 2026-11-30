import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

export default function MapSelectionHint({ target, onCancel, theme }) {
  if (!target) return null;

  const isPickup = target === "pickup";

  return (
    <View pointerEvents="box-none" style={styles.wrapper}>
      <View style={[styles.banner, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <View style={[styles.iconWrap, { backgroundColor: theme.accentSoft }]}>
          <Ionicons
            name={isPickup ? "navigate-outline" : "location-outline"}
            size={19}
            color={theme.accent}
          />
        </View>
        <View style={styles.copy}>
          <Text style={[styles.title, { color: theme.text }]}>
            Pin your {isPickup ? "pickup" : "destination"}
          </Text>
          <Text style={[styles.subtitle, { color: theme.muted }]}>
            Tap the exact spot on the map
          </Text>
        </View>
        <TouchableOpacity onPress={onCancel} activeOpacity={0.75} style={styles.cancel}>
          <Ionicons name="close" size={20} color={theme.muted} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: "absolute",
    top: 112,
    left: 16,
    right: 16,
    zIndex: 14,
    alignItems: "center",
  },
  banner: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    borderColor: "#E5EAF0",
    maxWidth: 440,
    minHeight: 66,
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    elevation: 8,
    shadowColor: "#000000",
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#E0F2FE",
  },
  copy: { flex: 1, marginLeft: 10 },
  title: { color: "#0F172A", fontSize: 14, fontWeight: "800" },
  subtitle: { color: "#64748B", fontSize: 11, marginTop: 3 },
  cancel: { width: 34, height: 34, alignItems: "center", justifyContent: "center" },
});