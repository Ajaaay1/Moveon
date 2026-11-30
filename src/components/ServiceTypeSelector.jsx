import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

export default function ServiceTypeSelector({
  value = "Motorcycle",
  onChange,
  theme = {},
}) {
  const colors = {
    text: theme.text || "#0f172a",
    muted: theme.muted || "#64748b",
    surface: theme.surface || "#ffffff",
    border: theme.border || "#e2e8f0",
    accent: theme.accent || "#0284c7",
    accentSoft: theme.accentSoft || "#e0f2fe",
  };

  return (
    <View style={styles.container}>
      <Text style={[styles.label, { color: colors.text }]}>Service Type</Text>
      <View style={styles.row}>
        {[
          { value: "Motorcycle", label: "Motorcycle", icon: "bicycle-outline" },
          { value: "Car", label: "Car", icon: "car-sport-outline" },
        ].map((item) => {
          const selected = value === item.value;
          return (
            <TouchableOpacity
              key={item.value}
              style={[
                styles.option,
                {
                  backgroundColor: selected ? colors.accentSoft : colors.surface,
                  borderColor: selected ? colors.accent : colors.border,
                },
              ]}
              onPress={() => onChange(item.value)}
              activeOpacity={0.8}
            >
              <Ionicons
                name={item.icon}
                size={19}
                color={selected ? colors.accent : colors.muted}
              />
              <Text style={[styles.optionText, { color: selected ? colors.accent : colors.text }]}>
                {item.label}
              </Text>
              {selected && <Ionicons name="checkmark-circle" size={16} color={colors.accent} />}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 7 },
  label: { fontSize: 13, fontWeight: "800" },
  row: { flexDirection: "row", gap: 9 },
  option: {
    flex: 1,
    minHeight: 47,
    borderWidth: 1,
    borderRadius: 11,
    paddingHorizontal: 9,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
  },
  optionText: { fontSize: 12, fontWeight: "800" },
});
