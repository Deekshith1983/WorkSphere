import * as Device from "expo-device";
import { Platform } from "react-native";

import { tokenStorage } from "../services/tokenStorage";

function createFallbackRandomSegment(): string {
  const partA = Math.random().toString(36).slice(2, 10);
  const partB = Date.now().toString(36);
  const partC = Math.random().toString(36).slice(2, 10);
  return `${partB}-${partA}${partC}`;
}

/**
 * Returns a persistent, per-installation device identifier stored in SecureStore.
 * Used exclusively for WorkSphere's one-device-per-employee binding.
 * Kept separate from the FCM push notification token.
 */
export async function getOrCreateDeviceId(): Promise<string> {
  const existing = await tokenStorage.getDeviceId();
  if (existing && existing.trim().length > 0) {
    return existing.trim();
  }

  const brand = (Device.brand ?? Platform.OS)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
  const model = (Device.modelName ?? "device")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .slice(0, 12);

  const generated = `ws-${brand || "mobile"}-${model || "phone"}-${createFallbackRandomSegment()}`;
  await tokenStorage.setDeviceId(generated);
  return generated;
}
