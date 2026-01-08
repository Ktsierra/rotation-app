import React from "react";
import { View, StyleSheet, Text, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import useRotation from "@/src/hooks/useRotation";
import RotationButton from "@/src/components/RotationButton";
import { MaterialCommunityIcons as MaterialIcon } from "@expo/vector-icons";

export default function Index() {
  const { top } = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const landscapeMode = width > height;
  const { current, writePermission, isSetting, setState, requestPermission } =
    useRotation();

  const labels = [
    { key: "AUTOROTATE", label: "Auto Rotate", icon: "cached" },
    { key: "PORTRAIT", label: "Portrait", icon: "cellphone" },
    { key: "LANDSCAPE", label: "Landscape", icon: "tablet" },
  ] as const;

  return (
    <View style={[styles.container, { paddingTop: top + 20 }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Device Rotation</Text>
        <Text style={styles.subtitle}>Choose your screen lock preference</Text>
      </View>

      <View style={[styles.buttons, landscapeMode && styles.buttonsLandscape]}>
        {labels.map(({ key, label, icon }) => (
          <RotationButton
            key={key}
            label={label}
            icon={icon}
            selected={current === key}
            disabled={isSetting}
            showSpinner={isSetting && current === key}
            landscape={landscapeMode}
            onPress={() => {
              if (!writePermission) {
                requestPermission();
                return;
              }
              setState(key as any);
            }}
          />
        ))}
      </View>

      <View style={styles.footer}>
        <Text style={styles.status}>
          {writePermission
            ? "✓ Permissions granted"
            : "⚠ Permissions required"}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    backgroundColor: "#f8fafc",
    paddingHorizontal: 24,
  },
  header: {
    alignItems: "center",
    marginBottom: 48,
  },
  title: {
    fontSize: 32,
    fontWeight: "800",
    color: "#0f172a",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: "#64748b",
  },
  buttons: {
    gap: 16,
  },
  buttonsLandscape: {
    flexDirection: "row",
  },
  footer: {
    marginTop: 40,
    alignItems: "center",
  },
  status: {
    fontSize: 14,
    color: "#64748b",
    fontWeight: "500",
  },
});
