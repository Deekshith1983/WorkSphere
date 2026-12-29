import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import { ScreenPlaceholder } from "../../../components";
import type { ProfileStackParamList } from "../../../navigation/navigationTypes";

type Props = NativeStackScreenProps<ProfileStackParamList, "EditProfile">;

export function EditProfileScreen({ navigation }: Props) {
  return (
    <ScreenPlaceholder
      title="Edit Profile"
      subtitle="Personal Details"
      description="Update phone number, name, and add/replace/delete your profile photo. Email is read-only."
      onBack={() => navigation.goBack()}
    />
  );
}
