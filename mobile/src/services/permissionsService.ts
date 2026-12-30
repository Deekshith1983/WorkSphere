import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import * as Notifications from "expo-notifications";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const PERMISSIONS_REQUESTED_KEY = "worksphere_initial_permissions_requested";

let inFlightPromise: Promise<void> | null = null;

/**
 * Requests Android/iOS runtime permissions once per fresh install or reinstall
 * right after the employee logs in:
 * 1. Notifications
 * 2. Media / Gallery
 * 3. Camera
 * 4. Location (foreground)
 *
 * Prompts sequentially so Android does not drop concurrent system dialogs.
 * Any denied permission is never blocked from normal app usage; individual
 * feature screens still handle re-requesting or guiding the user gracefully.
 */
export async function requestPostLoginPermissions(): Promise<void> {
  if (inFlightPromise) {
    return inFlightPromise;
  }

  inFlightPromise = (async () => {
    try {
      const alreadyRequested = await SecureStore.getItemAsync(
        PERMISSIONS_REQUESTED_KEY
      );
      if (alreadyRequested === "1") {
        return;
      }

      // 1. Notifications (Android 13+ POST_NOTIFICATIONS, iOS alert/sound)
      try {
        const notifPerm = await Notifications.getPermissionsAsync();
        if (notifPerm.status !== "granted") {
          await Notifications.requestPermissionsAsync();
        }
      } catch {
        // Continue requesting remaining permissions
      }

      // 2. Media / Gallery
      try {
        const mediaPerm = await ImagePicker.getMediaLibraryPermissionsAsync();
        if (mediaPerm.status !== "granted") {
          await ImagePicker.requestMediaLibraryPermissionsAsync();
        }
      } catch {
        // Continue requesting remaining permissions
      }

      // 3. Camera
      try {
        const cameraPerm = await ImagePicker.getCameraPermissionsAsync();
        if (cameraPerm.status !== "granted") {
          await ImagePicker.requestCameraPermissionsAsync();
        }
      } catch {
        // Continue requesting remaining permissions
      }

      // 4. Location (foreground)
      try {
        const locationPerm = await Location.getForegroundPermissionsAsync();
        if (locationPerm.status !== "granted") {
          await Location.requestForegroundPermissionsAsync();
        }
      } catch {
        // Continue
      }

      await SecureStore.setItemAsync(PERMISSIONS_REQUESTED_KEY, "1");
    } catch {
      // Never block app login if SecureStore or a permission call fails
    } finally {
      inFlightPromise = null;
    }
  })();

  return inFlightPromise;
}

export function isAndroid(): boolean {
  return Platform.OS === "android";
}
