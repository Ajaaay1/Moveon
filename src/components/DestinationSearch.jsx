import React, { useEffect, useRef } from "react";
import {
  ActivityIndicator,
  Keyboard,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

export default function DestinationSearch({
  value,
  onChangeText,
  onSearch,
  onCancel,
  loading,
  disabled,
  searchTarget,
  focusRequest,
  theme,
}) {
  const inputRef = useRef(null);

  useEffect(() => {
    if (focusRequest > 0) {
      inputRef.current?.focus();
    }
  }, [focusRequest]);

  const targetLabel = searchTarget === "pickup" ? "pickup" : "drop-off";

  const submitSearch = () => {
    Keyboard.dismiss();
    onSearch?.();
  };

  const cancelSearch = () => {
    Keyboard.dismiss();
    onCancel?.();
  };

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.surface, borderColor: theme.border },
      ]}
    >
      <View style={styles.headerRow}>
        <View style={[styles.headerIcon, { backgroundColor: theme.accentSoft }]}>
          <Ionicons name="search" size={15} color={theme.accent} />
        </View>
        <Text style={[styles.headerLabel, { color: theme.muted }]}>
          SEARCH ON MAP
        </Text>
        <View style={{ flex: 1 }} />
        <TouchableOpacity
          onPress={cancelSearch}
          activeOpacity={0.75}
          style={styles.closeButton}
        >
          <Ionicons name="close" size={18} color={theme.muted} />
        </TouchableOpacity>
      </View>

      <View style={[styles.searchRow, { borderColor: theme.border }]}>
        <TextInput
          ref={inputRef}
          value={value}
          onChangeText={onChangeText}
          onSubmitEditing={submitSearch}
          placeholder={"Search " + targetLabel + " location"}
          placeholderTextColor={theme.muted}
          returnKeyType="search"
          autoCorrect={false}
          style={[styles.input, { color: theme.text || "#0F172A" }]}
          editable={!disabled && !loading}
        />
        <TouchableOpacity
          onPress={submitSearch}
          disabled={disabled || loading || !String(value || "").trim()}
          activeOpacity={0.8}
          style={[
            styles.searchButton,
            { backgroundColor: theme.accent },
            (disabled || loading || !String(value || "").trim()) && styles.searchButtonDisabled,
          ]}
        >
          {loading ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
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
  closeButton: { width: 26, height: 26, alignItems: "center", justifyContent: "center" },
  searchRow: {
    minHeight: 43,
    borderWidth: 1,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 10,
    paddingRight: 4,
  },
  input: { flex: 1, minWidth: 0, minHeight: 42, fontSize: 13, paddingVertical: 0 },
  searchButton: {
    width: 35,
    height: 35,
    borderRadius: 10,
    backgroundColor: BLUE,
    alignItems: "center",
    justifyContent: "center",
  },
  searchButtonDisabled: { opacity: 0.45 },
});
