import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import { ScreenPlaceholder } from "../../../components";
import type { AuthStackParamList } from "../../../navigation/navigationTypes";

type Props = NativeStackScreenProps<AuthStackParamList, "Login">;

export function LoginScreen({ navigation }: Props) {
  return (
    <ScreenPlaceholder
      title="Login"
      subtitle="WorkSphere"
      description="Employee sign-in with email, password, and automatic device binding will be implemented in the Authentication step."
      actions={[
        {
          title: "Preview Change Password",
          onPress: () => navigation.navigate("ChangePassword", { forced: true }),
          variant: "outline",
        },
      ]}
    />
  );
}
