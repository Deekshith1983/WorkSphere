import { DefaultTheme, NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { AnnouncementDetailsScreen } from "../features/announcements/screens/AnnouncementDetailsScreen";
import { NotificationsScreen } from "../features/notifications/screens/NotificationsScreen";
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

export interface RootNavigatorProps {
  /**
   * Temporary flag until Zustand + SecureStore auth state is wired.
   * Defaults to true so all tabs and secondary routes can be previewed immediately.
   */
  isAuthenticated?: boolean;
}

export function RootNavigator({ isAuthenticated = true }: RootNavigatorProps) {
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
        {isAuthenticated ? (
          <>
            <Stack.Screen name="MainTabs" component={MainTabNavigator} />
            <Stack.Screen name="Notifications" component={NotificationsScreen} />
            <Stack.Screen
              name="AnnouncementDetails"
              component={AnnouncementDetailsScreen}
            />
          </>
        ) : (
          <Stack.Screen name="Auth" component={AuthNavigator} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
