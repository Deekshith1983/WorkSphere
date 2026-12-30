import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  StyleSheet,
  View,
  type ImageProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { apiClient } from "../services/apiClient";
import { colors } from "../theme";

// Small in-memory cache so thumbnails and full-screen previews reuse downloaded images instantly
const imageDataUriCache = new Map<string, string>();
const MAX_CACHE_ENTRIES = 60;

const BASE64_CHARS =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const len = bytes.length;
  let result = "";

  for (let i = 0; i < len; i += 3) {
    const b0 = bytes[i];
    const b1 = i + 1 < len ? bytes[i + 1] : 0;
    const b2 = i + 2 < len ? bytes[i + 2] : 0;

    result += BASE64_CHARS[b0 >> 2];
    result += BASE64_CHARS[((b0 & 3) << 4) | (b1 >> 4)];
    result += i + 1 < len ? BASE64_CHARS[((b1 & 15) << 2) | (b2 >> 6)] : "=";
    result += i + 2 < len ? BASE64_CHARS[b2 & 63] : "=";
  }

  return result;
}

function toApiRelativePath(url: string): string {
  if (url.startsWith("/api/v1/")) {
    return url.slice("/api/v1".length);
  }
  return url;
}

export function clearAuthenticatedImageCache(urlPrefix?: string): void {
  if (!urlPrefix) {
    imageDataUriCache.clear();
    return;
  }
  for (const key of imageDataUriCache.keys()) {
    if (key.includes(urlPrefix)) {
      imageDataUriCache.delete(key);
    }
  }
}

export interface AuthenticatedImageProps {
  /** Backend path such as `/api/v1/files/task/8` or full URL. */
  url: string;
  /** Optional version/cache-buster when a resource (like a profile photo) is overwritten at the same URL. */
  cacheKey?: string | number;
  style?: ImageProps["style"];
  containerStyle?: StyleProp<ViewStyle>;
  resizeMode?: ImageProps["resizeMode"];
  fallback?: React.ReactNode;
  onError?: () => void;
  onLoadSuccess?: () => void;
}

/**
 * Loads a JWT-protected image via the centralized Axios `apiClient` and renders it
 * as a base64 data URI. Avoids Android Fresco dropping `Authorization` headers on `<Image>`.
 */
export function AuthenticatedImage({
  url,
  cacheKey,
  style,
  containerStyle,
  resizeMode = "cover",
  fallback,
  onError,
  onLoadSuccess,
}: AuthenticatedImageProps) {
  const fullKey = cacheKey != null ? `${url}?v=${cacheKey}` : url;
  const cached = imageDataUriCache.get(fullKey);

  const [dataUri, setDataUri] = useState<string | null>(cached ?? null);
  const [loading, setLoading] = useState(!cached);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;

    const existing = imageDataUriCache.get(fullKey);
    if (existing) {
      setDataUri(existing);
      setLoading(false);
      setFailed(false);
      onLoadSuccess?.();
      return () => {
        active = false;
      };
    }

    setLoading(true);
    setFailed(false);
    setDataUri(null);

    const requestUrl = toApiRelativePath(url);
    apiClient
      .get<ArrayBuffer>(requestUrl, {
        responseType: "arraybuffer",
        params: cacheKey != null ? { v: cacheKey } : undefined,
      })
      .then((res) => {
        if (!active) return;
        const rawContentType =
          (res.headers?.["content-type"] as string | undefined) ?? "image/jpeg";
        const mimeType = rawContentType.split(";")[0].trim() || "image/jpeg";
        const b64 = arrayBufferToBase64(res.data);
        const uri = `data:${mimeType};base64,${b64}`;

        if (imageDataUriCache.size >= MAX_CACHE_ENTRIES) {
          const oldestKey = imageDataUriCache.keys().next().value;
          if (oldestKey) imageDataUriCache.delete(oldestKey);
        }
        imageDataUriCache.set(fullKey, uri);

        setDataUri(uri);
        setLoading(false);
        onLoadSuccess?.();
      })
      .catch(() => {
        if (!active) return;
        setFailed(true);
        setLoading(false);
        onError?.();
      });

    return () => {
      active = false;
    };
  }, [url, cacheKey, fullKey]);

  if (loading) {
    return (
      <View style={[styles.center, style, containerStyle]}>
        <ActivityIndicator size="small" color={colors.teal} />
      </View>
    );
  }

  if (failed || !dataUri) {
    if (fallback !== undefined) return <>{fallback}</>;
    return null;
  }

  return (
    <Image source={{ uri: dataUri }} style={style} resizeMode={resizeMode} />
  );
}

const styles = StyleSheet.create({
  center: {
    alignItems: "center",
    justifyContent: "center",
  },
});
