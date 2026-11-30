import React, { useEffect, useRef } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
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
  const insets = useSafeAreaInsets();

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
    <View style={[styles.container, { backgroundColor: theme.surface, borderColor: theme.border, top: Math.max(insets.top, 34) + 8 }]}>
      <View style={styles.searchRow}>
        <Ionicons name="search" size={17} color={theme.muted} style={styles.searchIcon} />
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
        <TouchableOpacity onPress={cancelSearch} activeOpacity={0.75} style={styles.closeButton}>
          <Ionicons name="close" size={18} color={theme.muted} />
        </TouchableOpacity>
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
          {loading ? <ActivityIndicator size="small" color="#FFFFFF" /> : <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    left: 12,
    right: 12,
    zIndex: 12,
    elevation: 7,
    paddingHorizontal: 7,
    paddingVertical: 5,
    borderRadius: 15,
    borderWidth: 1,
    shadowColor: "#000000",
    shadowOpacity: 0.09,
    shadowRadius: 7,
    shadowOffset: { width: 0, height: 2 },
  },
  searchRow: { minHeight: 40, flexDirection: "row", alignItems: "center" },
  searchIcon: { marginLeft: 5, marginRight: 8 },
  input: { flex: 1, minWidth: 0, minHeight: 40, fontSize: 14, paddingVertical: 0 },
  closeButton: { width: 29, height: 34, alignItems: "center", justifyContent: "center" },
  searchButton: { width: 34, height: 34, borderRadius: 10, alignItems: "center", justifyContent: "center", marginLeft: 3 },
  searchButtonDisabled: { opacity: 0.45 },
});
