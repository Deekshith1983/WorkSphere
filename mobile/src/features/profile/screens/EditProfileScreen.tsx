import { useEffect, useState } from "react";
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  AppButton,
  AppCard,
  AppHeader,
  AppInput,
  AppText,
} from "../../../components";
import { ENV } from "../../../config/env";
import type { ProfileStackParamList } from "../../../navigation/navigationTypes";
import { isApiError } from "../../../services/apiError";
import {
  employeeService,
  type ProfilePhotoFile,
} from "../../../services/employeeService";
import { tokenStorage } from "../../../services/tokenStorage";
import { useAuthStore } from "../../../store/authStore";
import { colors, radius, sizes, spacing } from "../../../theme";

type Props = NativeStackScreenProps<ProfileStackParamList, "EditProfile">;

function buildAbsoluteUrl(relativeUrl: string): string {
  if (relativeUrl.startsWith("http")) return relativeUrl;
  const origin = ENV.API_BASE_URL.replace(/\/api\/v1\/?$/, "");
  return `${origin}${relativeUrl.startsWith("/") ? "" : "/"}${relativeUrl}`;
}

function ReadOnlyField({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.readOnlyRow}>
      <AppText variant="caption" color="muted">
        {label}
      </AppText>
      <AppText variant="bodySm" weight="600" color="textSecondary" tabularNums>
        {value}
      </AppText>
    </View>
  );
}

export function EditProfileScreen({ navigation }: Props) {
  const user = useAuthStore((s) => s.user);
  const updateUser = useAuthStore((s) => s.updateUser);

  const [name, setName] = useState(user?.name ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [nameError, setNameError] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [token, setToken] = useState<string | null>(null);
  const [photoFailed, setPhotoFailed] = useState(false);
  const [photoVersion, setPhotoVersion] = useState(0);
  const [pickedPhoto, setPickedPhoto] = useState<ProfilePhotoFile | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);

  useEffect(() => {
    let active = true;
    void tokenStorage.getAccessToken().then((t) => {
      if (active) setToken(t);
    });
    return () => {
      active = false;
    };
  }, [user?.id]);

  const toPhotoFile = (
    asset: ImagePicker.ImagePickerAsset,
  ): ProfilePhotoFile => {
    const uri = asset.uri;
    const rawName =
      asset.fileName ?? uri.split("/").pop() ?? `profile_${Date.now()}.jpg`;
    const lower = rawName.toLowerCase();
    let type = asset.mimeType ?? "image/jpeg";
    if (!asset.mimeType) {
      if (lower.endsWith(".png")) type = "image/png";
      else if (lower.endsWith(".webp")) type = "image/webp";
    }
    return { uri, name: rawName, type };
  };

  const pickFromCamera = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (perm.status !== "granted") {
      Alert.alert(
        "Camera permission required",
        "Allow camera access in Settings to take a profile photo.",
      );
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      setPickedPhoto(toPhotoFile(result.assets[0]));
    }
  };

  const pickFromGallery = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (perm.status !== "granted") {
      Alert.alert(
        "Gallery permission required",
        "Allow photo library access in Settings to choose a profile photo.",
      );
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      setPickedPhoto(toPhotoFile(result.assets[0]));
    }
  };

  const handleChoosePhoto = () => {
    Alert.alert("Profile photo", "Choose a source for your profile photo.", [
      { text: "Cancel", style: "cancel" },
      { text: "Camera", onPress: () => void pickFromCamera() },
      { text: "Gallery", onPress: () => void pickFromGallery() },
    ]);
  };

  const handleUploadPhoto = async () => {
    if (!pickedPhoto) return;
    setPhotoBusy(true);
    try {
      const res = await employeeService.uploadProfilePhoto(pickedPhoto);
      updateUser(res.data);
      setPickedPhoto(null);
      setPhotoFailed(false);
      setPhotoVersion((v) => v + 1);
      Alert.alert("Updated", "Your profile photo has been updated.");
    } catch (err) {
      Alert.alert(
        "Upload failed",
        isApiError(err) ? err.message : "Unable to upload profile photo.",
      );
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleDeletePhoto = () => {
    Alert.alert(
      "Remove photo",
      "Are you sure you want to remove your profile photo?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: async () => {
            setPhotoBusy(true);
            try {
              const res = await employeeService.deleteProfilePhoto();
              updateUser(res.data);
              setPickedPhoto(null);
              setPhotoFailed(false);
              setPhotoVersion((v) => v + 1);
            } catch (err) {
              Alert.alert(
                "Error",
                isApiError(err)
                  ? err.message
                  : "Unable to remove profile photo.",
              );
            } finally {
              setPhotoBusy(false);
            }
          },
        },
      ],
    );
  };

  const handleSaveProfile = async () => {
    setNameError(null);
    setPhoneError(null);

    const trimmedName = name.trim();
    const trimmedPhone = phone.trim();

    let valid = true;
    if (trimmedName.length < 2) {
      setNameError("Name must be at least 2 characters.");
      valid = false;
    }
    if (trimmedPhone.length > 0 && !/^\d{10}$/.test(trimmedPhone)) {
      setPhoneError("Phone number must be exactly 10 digits.");
      valid = false;
    }
    if (!valid) return;

    setSaving(true);
    try {
      const res = await employeeService.updateMe({
        name: trimmedName,
        phone: trimmedPhone.length > 0 ? trimmedPhone : null,
      });
      updateUser(res.data);
      Alert.alert("Profile updated", "Your details have been saved.", [
        { text: "OK", onPress: () => navigation.goBack() },
      ]);
    } catch (err) {
      Alert.alert(
        "Update failed",
        isApiError(err) ? err.message : "Unable to save your profile changes.",
      );
    } finally {
      setSaving(false);
    }
  };

  const existingPhotoUrl =
    user?.profile_photo_url && token && !photoFailed
      ? `${buildAbsoluteUrl(user.profile_photo_url)}?v=${photoVersion}`
      : null;

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <AppHeader
        title="Edit Profile"
        subtitle="Personal details"
        onBack={() => navigation.goBack()}
      />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Profile Photo Section */}
          <AppCard variant="elevated" padding="lg">
            <AppText variant="subtitle" weight="700" color="text">
              Profile photo
            </AppText>
            <View style={styles.photoRow}>
              <Pressable
                onPress={handleChoosePhoto}
                disabled={photoBusy}
                style={styles.avatarWrap}
                accessibilityRole="button"
                accessibilityLabel="Change profile photo"
              >
                {pickedPhoto ? (
                  <Image
                    source={{ uri: pickedPhoto.uri }}
                    style={styles.avatarImage}
                  />
                ) : existingPhotoUrl ? (
                  <Image
                    key={existingPhotoUrl}
                    source={{
                      uri: existingPhotoUrl,
                      headers: { Authorization: `Bearer ${token}` },
                    }}
                    style={styles.avatarImage}
                    onError={() => setPhotoFailed(true)}
                  />
                ) : (
                  <AppText variant="h2" color="onInk">
                    {user?.initials ?? "WS"}
                  </AppText>
                )}
              </Pressable>

              <View style={styles.photoActions}>
                <AppButton
                  title={pickedPhoto ? "Pick another" : "Change photo"}
                  variant="outline"
                  size="sm"
                  disabled={photoBusy}
                  onPress={handleChoosePhoto}
                  leftIcon={
                    <Ionicons
                      name="camera-outline"
                      size={sizes.iconSm}
                      color={colors.ink}
                    />
                  }
                />
                {pickedPhoto ? (
                  <View style={styles.inlineBtns}>
                    <View style={styles.flex}>
                      <AppButton
                        title="Save photo"
                        size="sm"
                        loading={photoBusy}
                        disabled={photoBusy}
                        onPress={() => {
                          void handleUploadPhoto();
                        }}
                      />
                    </View>
                    <AppButton
                      title="Cancel"
                      variant="ghost"
                      size="sm"
                      fullWidth={false}
                      disabled={photoBusy}
                      onPress={() => setPickedPhoto(null)}
                    />
                  </View>
                ) : user?.profile_photo_url ? (
                  <AppButton
                    title="Remove photo"
                    variant="ghost"
                    size="sm"
                    disabled={photoBusy}
                    onPress={handleDeletePhoto}
                  />
                ) : null}
              </View>
            </View>
          </AppCard>

          {/* Editable Personal Details */}
          <AppCard variant="elevated" padding="lg" style={styles.formCard}>
            <AppText variant="subtitle" weight="700" color="text">
              Edit
            </AppText>

            <AppInput
              label="Full name"
              value={name}
              onChangeText={(text) => {
                setName(text);
                if (nameError) setNameError(null);
              }}
              placeholder="Enter your full name"
              autoCapitalize="words"
              error={nameError ?? undefined}
            />

            <AppInput
              label="Phone number"
              value={phone}
              onChangeText={(text) => {
                setPhone(text.replace(/[^\d]/g, "").slice(0, 10));
                if (phoneError) setPhoneError(null);
              }}
              placeholder="10-digit mobile number"
              keyboardType="phone-pad"
              maxLength={10}
              error={phoneError ?? undefined}
            />

            <AppButton
              title="Save changes"
              loading={saving}
              disabled={saving || photoBusy}
              style={{
                marginTop: 10,
              }}
              onPress={() => {
                void handleSaveProfile();
              }}
            />
          </AppCard>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  flex: {
    flex: 1,
  },
  scroll: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing["3xl"],
    gap: spacing.lg,
  },
  photoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.lg,
    marginTop: spacing.md,
  },
  avatarWrap: {
    width: sizes.avatarLg,
    height: sizes.avatarLg,
    borderRadius: radius.full,
    backgroundColor: colors.teal,
    borderWidth: 2,
    borderColor: colors.mint,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  avatarImage: {
    width: "100%",
    height: "100%",
  },
  photoActions: {
    flex: 1,
    gap: spacing.xs + 2,
  },
  inlineBtns: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  formCard: {
    gap: spacing.md,
  },
  readOnlyCard: {
    gap: spacing.sm + 2,
  },
  lockHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 2,
  },
  readOnlyRow: {
    gap: 2,
    paddingVertical: 4,
  },
});
