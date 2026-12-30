import * as SecureStore from "expo-secure-store";

const ACCESS_TOKEN_KEY = "worksphere_access_token";
const DEVICE_ID_KEY = "worksphere_device_id";
const FCM_TOKEN_KEY = "worksphere_fcm_token";

/**
 * Secure token and device-identifier storage backed by expo-secure-store.
 * JWTs are kept here rather than in AsyncStorage or plain Zustand state.
 */
export const tokenStorage = {
  async getAccessToken(): Promise<string | null> {
    return SecureStore.getItemAsync(ACCESS_TOKEN_KEY);
  },

  async setAccessToken(token: string): Promise<void> {
    await SecureStore.setItemAsync(ACCESS_TOKEN_KEY, token);
  },

  async removeAccessToken(): Promise<void> {
    await SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY);
  },

  async getDeviceId(): Promise<string | null> {
    return SecureStore.getItemAsync(DEVICE_ID_KEY);
  },

  async setDeviceId(deviceId: string): Promise<void> {
    await SecureStore.setItemAsync(DEVICE_ID_KEY, deviceId);
  },

  async getFcmToken(): Promise<string | null> {
    return SecureStore.getItemAsync(FCM_TOKEN_KEY);
  },

  async setFcmToken(token: string): Promise<void> {
    await SecureStore.setItemAsync(FCM_TOKEN_KEY, token);
  },

  async removeFcmToken(): Promise<void> {
    await SecureStore.deleteItemAsync(FCM_TOKEN_KEY);
  },
};
