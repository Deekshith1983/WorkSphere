import { useCallback, useState } from "react";
import * as Location from "expo-location";

export interface LocationStatusState {
  permissionGranted: boolean;
  servicesEnabled: boolean;
  checking: boolean;
  isReady: boolean;
  statusMessage: string | null;
}

export interface CurrentCoords {
  latitude: number;
  longitude: number;
  accuracy: number | null;
}

/**
 * Checks BOTH foreground location permission AND device GPS services enabled.
 * Check In and Check Out stay disabled until both conditions are true.
 */
export function useLocationStatus() {
  const [permissionGranted, setPermissionGranted] = useState(false);
  const [servicesEnabled, setServicesEnabled] = useState(false);
  const [checking, setChecking] = useState(true);

  const checkStatus = useCallback(async () => {
    setChecking(true);
    try {
      const perm = await Location.getForegroundPermissionsAsync();
      const enabled = await Location.hasServicesEnabledAsync();
      setPermissionGranted(perm.granted);
      setServicesEnabled(enabled);
      return { granted: perm.granted, enabled };
    } catch {
      setPermissionGranted(false);
      setServicesEnabled(false);
      return { granted: false, enabled: false };
    } finally {
      setChecking(false);
    }
  }, []);

  const requestAndCheck = useCallback(async () => {
    setChecking(true);
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      const enabled = await Location.hasServicesEnabledAsync();
      setPermissionGranted(perm.granted);
      setServicesEnabled(enabled);
      return { granted: perm.granted, enabled };
    } catch {
      setPermissionGranted(false);
      setServicesEnabled(false);
      return { granted: false, enabled: false };
    } finally {
      setChecking(false);
    }
  }, []);

  const getCurrentCoordinates = useCallback(async (): Promise<CurrentCoords> => {
    const perm = await Location.getForegroundPermissionsAsync();
    if (!perm.granted) {
      const requested = await Location.requestForegroundPermissionsAsync();
      if (!requested.granted) {
        setPermissionGranted(false);
        throw new Error(
          "Location permission is required to mark attendance. Please allow location access."
        );
      }
      setPermissionGranted(true);
    }

    const enabled = await Location.hasServicesEnabledAsync();
    setServicesEnabled(enabled);
    if (!enabled) {
      throw new Error(
        "Device location (GPS) is turned off. Turn on Location Services to mark attendance."
      );
    }

    const position = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.High,
    });

    return {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
      accuracy: position.coords.accuracy ?? null,
    };
  }, []);

  const isReady = permissionGranted && servicesEnabled;

  let statusMessage: string | null = null;
  if (!checking && !permissionGranted) {
    statusMessage =
      "Location permission is required before you can check in or check out.";
  } else if (!checking && !servicesEnabled) {
    statusMessage =
      "Turn on your device's GPS / Location Services to enable check-in and check-out.";
  }

  return {
    permissionGranted,
    servicesEnabled,
    checking,
    isReady,
    statusMessage,
    checkStatus,
    requestAndCheck,
    getCurrentCoordinates,
  };
}
