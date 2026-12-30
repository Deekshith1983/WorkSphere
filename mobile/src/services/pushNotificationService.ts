import Constants, { ExecutionEnvironment } from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

import { notificationService } from "./notificationService";
import { tokenStorage } from "./tokenStorage";

const ANDROID_CHANNEL_ID = "worksphere_default";

let handlerConfigured = false;

export function configureForegroundNotificationHandler(): void {
  if (handlerConfigured) return;
  handlerConfigured = true;

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS !== "android") return;
  await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
    name: "WorkSphere Alerts",
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 200, 150, 200],
    lightColor: "#0F766E",
  });
}

/**
 * Requests notification permission, obtains the native FCM device token,
 * and registers it with POST /api/v1/notifications/device-token.
 *
 * Separate from WorkSphere's device_id used for device binding.
 * Gracefully no-ops in Expo Go or when permissions are denied.
 */
export async function registerForPushNotifications(
  options: { promptIfNeeded?: boolean } = { promptIfNeeded: false }
): Promise<string | null> {
  try {
    configureForegroundNotificationHandler();
    await ensureAndroidChannel();

    if (!Device.isDevice) {
      return null;
    }

    // Native FCM requires a development/production build (not Expo Go)
    if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient) {
      return null;
    }

    const existingPerm = await Notifications.getPermissionsAsync();
    let finalStatus = existingPerm.status;

    if (finalStatus !== "granted" && options.promptIfNeeded) {
      const requested = await Notifications.requestPermissionsAsync();
      finalStatus = requested.status;
    }

    if (finalStatus !== "granted") {
      return null;
    }

    const tokenResult = await Notifications.getDevicePushTokenAsync();
    const fcmToken =
      typeof tokenResult.data === "string" ? tokenResult.data.trim() : "";
    if (!fcmToken) {
      return null;
    }

    await notificationService.registerDeviceToken(fcmToken);
    await tokenStorage.setFcmToken(fcmToken);

    return fcmToken;
  } catch {
    // Do not block normal app usage if push setup fails or permission is denied
    return null;
  }
}

export async function unregisterPushToken(accessToken?: string): Promise<void> {
  try {
    const fcmToken = await tokenStorage.getFcmToken();
    await tokenStorage.removeFcmToken();
    if (fcmToken) {
      await notificationService.removeDeviceToken(fcmToken, accessToken);
    }
  } catch {
    // Token cleanup is best-effort during logout
  }
}
