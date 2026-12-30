import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { ChangePasswordScreen } from "../features/auth/screens/ChangePasswordScreen";
import { EditProfileScreen } from "../features/profile/screens/EditProfileScreen";
import { ProfileScreen } from "../features/profile/screens/ProfileScreen";
import { SettingsScreen } from "../features/profile/screens/SettingsScreen";
import { colors } from "../theme";
import type { ProfileStackParamList } from "./navigationTypes";

const Stack = createNativeStackNavigator<ProfileStackParamList>();

export function ProfileNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        freezeOnBlur: true,
        contentStyle: { backgroundColor: colors.canvas },
        animation: "slide_from_right",
      }}
    >
      <Stack.Screen name="Profile" component={ProfileScreen} />
      <Stack.Screen name="EditProfile" component={EditProfileScreen} />
      <Stack.Screen name="Settings" component={SettingsScreen} />
      <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
    </Stack.Navigator>
  );
}
