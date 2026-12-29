import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import { ScreenPlaceholder } from "../../../components";
import type { ProfileStackParamList } from "../../../navigation/navigationTypes";

type Props = NativeStackScreenProps<ProfileStackParamList, "Settings">;

export function SettingsScreen({ navigation }: Props) {
  return (
    <ScreenPlaceholder
      title="Settings"
      subtitle="Preferences"
      description="Password change, notification preferences, app version, and sign out."
      onBack={() => navigation.goBack()}
    />
  );
}
