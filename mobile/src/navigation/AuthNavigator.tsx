import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { ChangePasswordScreen } from "../features/auth/screens/ChangePasswordScreen";
import { ForgotPasswordScreen } from "../features/auth/screens/ForgotPasswordScreen";
import { LoginScreen } from "../features/auth/screens/LoginScreen";
import { ResetLinkSentScreen } from "../features/auth/screens/ResetLinkSentScreen";
import { colors } from "../theme";
import type { AuthStackParamList } from "./navigationTypes";

const Stack = createNativeStackNavigator<AuthStackParamList>();

export function AuthNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        freezeOnBlur: true,
        contentStyle: { backgroundColor: colors.canvas },
        animation: "slide_from_right",
      }}
    >
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
      <Stack.Screen name="ResetLinkSent" component={ResetLinkSentScreen} />
      <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
    </Stack.Navigator>
  );
}
