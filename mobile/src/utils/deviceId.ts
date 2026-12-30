import * as Application from "expo-application";
import { Platform } from "react-native";

import { tokenStorage } from "../services/tokenStorage";

/**
 * Returns a stable, OS-backed device identifier for WorkSphere's
 * one-device-per-employee binding (separate from the FCM push token).
 *
 * - Android: Application.getAndroidId() — deterministic and survives
 *   app uninstall, reinstall, and Clear Data.
 * - iOS: Application.getIosIdForVendorAsync() — stored in Keychain via
 *   expo-secure-store (which also persists across reinstalls).
 */
export async function getOrCreateDeviceId(): Promise<string> {
  if (Platform.OS === "android") {
    const androidId = Application.getAndroidId();
    if (androidId && androidId.trim().length > 0) {
      const normalized = `ws-android-${androidId.trim()}`;
      await tokenStorage.setDeviceId(normalized);
      return normalized;
    }
  }

  if (Platform.OS === "ios") {
    const existing = await tokenStorage.getDeviceId();
    if (existing && existing.startsWith("ws-ios-")) {
      return existing;
    }
    const iosId = await Application.getIosIdForVendorAsync();
    if (iosId && iosId.trim().length > 0) {
      const normalized = `ws-ios-${iosId.trim()}`;
      await tokenStorage.setDeviceId(normalized);
      return normalized;
    }
  }

  // Fallback for non-mobile environments (e.g. web preview)
  const stored = await tokenStorage.getDeviceId();
  if (stored && stored.trim().length > 0) {
    return stored.trim();
  }
  const fallback = `ws-${Platform.OS}-${Date.now().toString(36)}`;
  await tokenStorage.setDeviceId(fallback);
  return fallback;
}
