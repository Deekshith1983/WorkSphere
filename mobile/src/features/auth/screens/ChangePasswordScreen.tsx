import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import { ScreenPlaceholder } from "../../../components";
import type { AuthStackParamList } from "../../../navigation/navigationTypes";

type Props = NativeStackScreenProps<AuthStackParamList, "ChangePassword">;

export function ChangePasswordScreen({ navigation, route }: Props) {
  return (
    <ScreenPlaceholder
      title="Change Password"
      subtitle={route.params?.forced ? "Action required" : "Security"}
      description="Update your temporary or current password securely. Wired to POST /api/v1/auth/change-password in the Auth step."
      onBack={navigation.canGoBack() ? () => navigation.goBack() : undefined}
    />
  );
}
