import React from "react";
import {
  Pressable,
  Text,
  StyleSheet,
  ActivityIndicator,
  View,
} from "react-native";
import { MaterialCommunityIcons as MaterialIcon } from "@expo/vector-icons";

type Props = {
  label: string;
  icon: string;
  selected?: boolean;
  onPress: () => void;
  disabled?: boolean;
  showSpinner?: boolean;
  landscape?: boolean;
};

export default function RotationButton({
  label,
  icon,
  selected = false,
  onPress,
  disabled = false,
  showSpinner = false,
  landscape = false,
}: Props) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        landscape && styles.buttonLandscape,
        selected && styles.buttonSelected,
        disabled && styles.buttonDisabled,
        pressed && styles.buttonPressed,
      ]}
    >
      <View style={styles.iconContainer}>
        {showSpinner ? (
          <ActivityIndicator
            size={28}
            color={selected ? "#3b82f6" : "#ffffff"}
          />
        ) : (
          <MaterialIcon
            name={icon as any}
            size={28}
            color={selected ? "#3b82f6" : "#ffffff"}
          />
        )}
      </View>
      <Text style={[styles.label, selected && styles.labelSelected]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    backgroundColor: "#3b82f6",
    borderRadius: 20,
    padding: 24,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 140,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  buttonLandscape: {
    flex: 1,
    minHeight: 120,
  },
  buttonSelected: {
    backgroundColor: "#ffffff",
    borderWidth: 3,
    borderColor: "#3b82f6",
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonPressed: {
    transform: [{ scale: 0.98 }],
  },
  iconContainer: {
    marginBottom: 12,
  },
  label: {
    fontSize: 18,
    fontWeight: "700",
    color: "#ffffff",
    textAlign: "center",
  },
  labelSelected: {
    color: "#3b82f6",
  },
});
