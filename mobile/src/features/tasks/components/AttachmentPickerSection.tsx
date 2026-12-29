import { Alert, Image, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";

import { AppButton, AppText } from "../../../components";
import { colors, radius, spacing } from "../../../theme";
import {
  MAX_ATTACHMENTS_PER_UPLOAD,
  formatFileSize,
  inferFileName,
  inferImageMimeType,
  validateTaskImage,
} from "../../../utils/fileUtils";

export interface SelectedAttachment {
  uri: string;
  name: string;
  mimeType: string;
  fileSize?: number | null;
}

export interface AttachmentPickerSectionProps {
  attachments: SelectedAttachment[];
  onChange: (next: SelectedAttachment[]) => void;
  disabled?: boolean;
  uploadProgress?: number | null;
}

export function AttachmentPickerSection({
  attachments,
  onChange,
  disabled = false,
  uploadProgress = null,
}: AttachmentPickerSectionProps) {
  const remaining = MAX_ATTACHMENTS_PER_UPLOAD - attachments.length;

  const appendAssets = (assets: ImagePicker.ImagePickerAsset[]) => {
    const next: SelectedAttachment[] = [...attachments];
    const rejectedMessages: string[] = [];

    for (const asset of assets) {
      if (next.length >= MAX_ATTACHMENTS_PER_UPLOAD) {
        rejectedMessages.push(
          `Maximum ${MAX_ATTACHMENTS_PER_UPLOAD} photos allowed per upload.`
        );
        break;
      }

      const mimeType = inferImageMimeType(asset.uri, asset.mimeType);
      const error = validateTaskImage({
        mimeType,
        fileSize: asset.fileSize,
      });

      if (error) {
        rejectedMessages.push(error);
        continue;
      }

      const name = inferFileName(asset.uri, asset.fileName, mimeType);
      next.push({
        uri: asset.uri,
        name,
        mimeType,
        fileSize: asset.fileSize,
      });
    }

    onChange(next);
    if (rejectedMessages.length > 0) {
      Alert.alert("Some photos were skipped", rejectedMessages[0]);
    }
  };

  const handleCaptureCamera = async () => {
    if (remaining <= 0) {
      Alert.alert(
        "Limit reached",
        `You can attach up to ${MAX_ATTACHMENTS_PER_UPLOAD} photos at a time.`
      );
      return;
    }

    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        "Camera permission required",
        "Allow camera access in Settings to capture task photos."
      );
      return;
    }

    try {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ["images"],
        quality: 0.8,
        allowsEditing: false,
      });
      if (!result.canceled && result.assets.length > 0) {
        appendAssets(result.assets);
      }
    } catch {
      Alert.alert("Camera error", "Unable to open the camera. Please try again.");
    }
  };

  const handlePickGallery = async () => {
    if (remaining <= 0) {
      Alert.alert(
        "Limit reached",
        `You can attach up to ${MAX_ATTACHMENTS_PER_UPLOAD} photos at a time.`
      );
      return;
    }

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        "Gallery permission required",
        "Allow photo library access in Settings to attach images."
      );
      return;
    }

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        quality: 0.8,
        allowsMultipleSelection: true,
        selectionLimit: remaining,
      });
      if (!result.canceled && result.assets.length > 0) {
        appendAssets(result.assets);
      }
    } catch {
      Alert.alert("Gallery error", "Unable to open the gallery. Please try again.");
    }
  };

  const handleRemove = (index: number) => {
    onChange(attachments.filter((_, i) => i !== index));
  };

  return (
    <View style={styles.container}>
      <View style={styles.labelRow}>
        <AppText variant="bodySm" weight="600" color="textSecondary">
          Photo attachments (optional)
        </AppText>
        <AppText variant="caption" color="muted" tabularNums>
          {attachments.length}/{MAX_ATTACHMENTS_PER_UPLOAD}
        </AppText>
      </View>

      <AppText variant="caption" color="muted">
        Supported: JPEG, PNG, WebP images · max 5 MB each.
      </AppText>

      <View style={styles.buttonsRow}>
        <View style={styles.flexOne}>
          <AppButton
            title="Camera"
            variant="outline"
            size="sm"
            disabled={disabled || remaining <= 0}
            onPress={() => {
              void handleCaptureCamera();
            }}
            leftIcon={
              <Ionicons
                name="camera-outline"
                size={16}
                color={disabled || remaining <= 0 ? colors.disabledText : colors.ink}
              />
            }
          />
        </View>
        <View style={styles.flexOne}>
          <AppButton
            title="Gallery"
            variant="outline"
            size="sm"
            disabled={disabled || remaining <= 0}
            onPress={() => {
              void handlePickGallery();
            }}
            leftIcon={
              <Ionicons
                name="images-outline"
                size={16}
                color={disabled || remaining <= 0 ? colors.disabledText : colors.ink}
              />
            }
          />
        </View>
      </View>

      {/* Previews before upload */}
      {attachments.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.previewRow}
        >
          {attachments.map((att, index) => (
            <View key={`${att.uri}-${index}`} style={styles.previewCard}>
              <View style={styles.thumbWrap}>
                <Image
                  source={{ uri: att.uri }}
                  style={styles.thumb}
                  resizeMode="cover"
                />
                {!disabled ? (
                  <Pressable
                    onPress={() => handleRemove(index)}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={`Remove ${att.name}`}
                    style={styles.removeBtn}
                  >
                    <Ionicons name="close" size={14} color="#FFFFFF" />
                  </Pressable>
                ) : null}
              </View>
              <AppText variant="caption" color="text" numberOfLines={1}>
                {att.name}
              </AppText>
              <AppText variant="caption" color="muted" numberOfLines={1}>
                {att.mimeType.replace("image/", "").toUpperCase()} ·{" "}
                {formatFileSize(att.fileSize)}
              </AppText>
            </View>
          ))}
        </ScrollView>
      ) : null}

      {/* Upload progress bar */}
      {uploadProgress !== null ? (
        <View style={styles.progressWrap}>
          <View style={styles.progressHeader}>
            <AppText variant="caption" color="teal" weight="600">
              Uploading photos...
            </AppText>
            <AppText variant="caption" color="teal" weight="600" tabularNums>
              {uploadProgress}%
            </AppText>
          </View>
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                { width: `${Math.min(100, Math.max(0, uploadProgress))}%` },
              ]}
            />
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
  },
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  buttonsRow: {
    flexDirection: "row",
    gap: spacing.sm,
    marginTop: 2,
  },
  flexOne: {
    flex: 1,
  },
  previewRow: {
    gap: spacing.sm + 2,
    paddingTop: spacing.xs,
  },
  previewCard: {
    width: 112,
    gap: 2,
  },
  thumbWrap: {
    position: "relative",
  },
  thumb: {
    width: 112,
    height: 82,
    borderRadius: radius.button,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.line,
  },
  removeBtn: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 22,
    height: 22,
    borderRadius: radius.full,
    backgroundColor: "rgba(19, 35, 63, 0.85)",
    alignItems: "center",
    justifyContent: "center",
  },
  progressWrap: {
    gap: 4,
    marginTop: spacing.xs,
  },
  progressHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  progressTrack: {
    height: 6,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceMuted,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: colors.teal,
    borderRadius: radius.full,
  },
});
