import { useEffect } from "react";
import * as Notifications from "expo-notifications";
import {
  DefaultTheme,
  NavigationContainer,
  type LinkingOptions,
} from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { AnnouncementDetailsScreen } from "../features/announcements/screens/AnnouncementDetailsScreen";
import { AnnouncementsScreen } from "../features/announcements/screens/AnnouncementsScreen";
import { ChangePasswordScreen } from "../features/auth/screens/ChangePasswordScreen";
import { SplashScreen } from "../features/auth/screens/SplashScreen";
import { NotificationsScreen } from "../features/notifications/screens/NotificationsScreen";
import { requestPostLoginPermissions } from "../services/permissionsService";
import {
  configureForegroundNotificationHandler,
  registerForPushNotifications,
} from "../services/pushNotificationService";
import { useAuthStore } from "../store/authStore";
import { useNotificationStore } from "../store/notificationStore";
import { colors } from "../theme";
import { navigateFromNotification } from "../utils/notificationRouter";
import { AuthNavigator } from "./AuthNavigator";
import { MainTabNavigator } from "./MainTabNavigator";
import { navigationRef, type RootStackParamList } from "./navigationTypes";

const Stack = createNativeStackNavigator<RootStackParamList>();

const linking: LinkingOptions<RootStackParamList> = {
  prefixes: ["worksphere://"],
  config: {
    screens: {
      Auth: {
        screens: {
          ChangePassword: {
            path: "reset-password",
            parse: {
              token: (token: string) => token,
            },
          },
          ForgotPassword: "forgot-password",
          Login: "login",
        },
      },
    },
  },
};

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
  const refreshUnreadCount = useNotificationStore((s) => s.refreshUnreadCount);
  const markAsRead = useNotificationStore((s) => s.markAsRead);

  useEffect(() => {
    void restoreSession();
  }, [restoreSession]);

  // Register push token, sync unread count, and attach notification listeners when authenticated
  useEffect(() => {
    if (status !== "authenticated") {
      return;
    }

    configureForegroundNotificationHandler();
    void refreshUnreadCount();
    // On fresh install / reinstall, prompt Notifications -> Media -> Camera -> Location sequentially,
    // then register the native FCM token if Notifications permission was granted.
    void requestPostLoginPermissions().finally(() => {
      void registerForPushNotifications();
    });

    const receivedSub = Notifications.addNotificationReceivedListener(() => {
      void refreshUnreadCount();
    });

    const handlePushResponse = (data: {
      type?: string;
      notification_id?: number | string;
      related_id?: number | string;
      announcement_id?: number | string;
    }) => {
      const notifId = Number(data?.notification_id);
      if (Number.isInteger(notifId) && notifId > 0) {
        void markAsRead(notifId);
      }
      navigateFromNotification(data);
      void refreshUnreadCount();
    };

    const responseSub = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        const data = response.notification.request.content.data as {
          type?: string;
          notification_id?: number | string;
          related_id?: number | string;
          announcement_id?: number | string;
        };
        handlePushResponse(data);
      }
    );

    // Handle notification tap that launched the app from a terminated state
    void Notifications.getLastNotificationResponseAsync().then((last) => {
      if (!last) return;
      const data = last.notification.request.content.data as {
        type?: string;
        notification_id?: number | string;
        related_id?: number | string;
        announcement_id?: number | string;
      };
      setTimeout(() => {
        handlePushResponse(data);
      }, 300);
    });

    return () => {
      receivedSub.remove();
      responseSub.remove();
    };
  }, [status, refreshUnreadCount, markAsRead]);

  if (status === "hydrating") {
    return <SplashScreen />;
  }

  return (
    <NavigationContainer ref={navigationRef} theme={navTheme} linking={linking}>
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
              name="Announcements"
              component={AnnouncementsScreen}
            />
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
