import { Image, StyleSheet, View } from "react-native";

export interface WorkSphereLogoMarkProps {
  variant?: "dark" | "light";
  size?: "md" | "lg";
}

const LOGO_SOURCE = require("../../../../assets/worksphere-logo.png");

/**
 * WorkSphere brand logo rendered from the official PNG asset.
 */
export function WorkSphereLogoMark({
  size = "md",
}: WorkSphereLogoMarkProps) {
  const dim = size === "lg" ? 72 : 52;
  const borderRadius = size === "lg" ? 16 : 12;

  return (
    <View
      style={[styles.container, { width: dim, height: dim, borderRadius }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Image
        source={LOGO_SOURCE}
        style={{ width: dim, height: dim, borderRadius }}
        resizeMode="cover"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    backgroundColor: "#292c33",
  },
});
