import { useEffect } from "react";
import { DefaultTheme, NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { AnnouncementDetailsScreen } from "../features/announcements/screens/AnnouncementDetailsScreen";
import { ChangePasswordScreen } from "../features/auth/screens/ChangePasswordScreen";
import { SplashScreen } from "../features/auth/screens/SplashScreen";
import { NotificationsScreen } from "../features/notifications/screens/NotificationsScreen";
import { useAuthStore } from "../store/authStore";
import { colors } from "../theme";
import { AuthNavigator } from "./AuthNavigator";
import { MainTabNavigator } from "./MainTabNavigator";
import { navigationRef, type RootStackParamList } from "./navigationTypes";

const Stack = createNativeStackNavigator<RootStackParamList>();

const navTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: colors.canvas,
    card: colors.surface,
    text: colors.text,
    border: colors.line,
    primary: colors.teal,
  },
};

export function RootNavigator() {
  const status = useAuthStore((s) => s.status);
  const restoreSession = useAuthStore((s) => s.restoreSession);

  useEffect(() => {
    void restoreSession();
  }, [restoreSession]);

  if (status === "hydrating") {
    return <SplashScreen />;
  }

  return (
    <NavigationContainer ref={navigationRef} theme={navTheme}>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          freezeOnBlur: true,
          contentStyle: { backgroundColor: colors.canvas },
          animation: "slide_from_right",
        }}
      >
        {status === "authenticated" ? (
          <>
            <Stack.Screen name="MainTabs" component={MainTabNavigator} />
            <Stack.Screen name="Notifications" component={NotificationsScreen} />
            <Stack.Screen
              name="AnnouncementDetails"
              component={AnnouncementDetailsScreen}
            />
          </>
        ) : status === "password_change_required" ? (
          <Stack.Screen
            name="Auth"
            component={ChangePasswordScreen}
            options={{ gestureEnabled: false }}
          />
        ) : (
          <Stack.Screen name="Auth" component={AuthNavigator} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
