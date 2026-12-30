import { Ionicons } from "@expo/vector-icons";
import {
  createBottomTabNavigator,
  type BottomTabNavigationProp,
} from "@react-navigation/bottom-tabs";
import {
  getFocusedRouteNameFromRoute,
  type RouteProp,
} from "@react-navigation/native";
import type { ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, sizes } from "../theme";
import { AttendanceNavigator } from "./AttendanceNavigator";
import { HomeNavigator } from "./HomeNavigator";
import { IssuesNavigator } from "./IssuesNavigator";
import type { MainTabParamList } from "./navigationTypes";
import { ProfileNavigator } from "./ProfileNavigator";
import { SwipeableTabWrapper } from "./SwipeableTabWrapper";
import { TasksNavigator } from "./TasksNavigator";

const Tab = createBottomTabNavigator<MainTabParamList>();

const TAB_ORDER: Array<keyof MainTabParamList> = [
  "HomeTab",
  "TasksTab",
  "AttendanceTab",
  "IssuesTab",
  "ProfileTab",
];

const TAB_ROOT_ROUTE: Record<keyof MainTabParamList, string> = {
  HomeTab: "Dashboard",
  TasksTab: "MyTasks",
  AttendanceTab: "Attendance",
  IssuesTab: "MyIssues",
  ProfileTab: "Profile",
};

const FULL_SCREEN_ATTENDANCE_ROUTES = new Set(["CheckIn", "CheckOut"]);
const FULL_SCREEN_TASK_ROUTES = new Set([
  "TaskProgress",
  "TaskSubmission",
  "RejectionRequest",
]);
const FULL_SCREEN_ISSUE_ROUTES = new Set(["ReportIssue"]);
const FULL_SCREEN_PROFILE_ROUTES = new Set(["ChangePassword"]);

function createSwipeableTab<T extends keyof MainTabParamList>(
  tabName: T,
  Component: React.ComponentType
) {
  const index = TAB_ORDER.indexOf(tabName);
  const prevTab = index > 0 ? TAB_ORDER[index - 1] : undefined;
  const nextTab = index < TAB_ORDER.length - 1 ? TAB_ORDER[index + 1] : undefined;

  return function SwipeableTabScreen({
    navigation,
    route,
  }: {
    navigation: BottomTabNavigationProp<MainTabParamList, T>;
    route: RouteProp<MainTabParamList, T>;
  }) {
    const focusedRoute =
      getFocusedRouteNameFromRoute(route) ?? TAB_ROOT_ROUTE[tabName];
    const isAtRoot = focusedRoute === TAB_ROOT_ROUTE[tabName];

    return (
      <SwipeableTabWrapper
        enabled={isAtRoot}
        onSwipeLeft={
          nextTab ? () => navigation.navigate(nextTab as never) : undefined
        }
        onSwipeRight={
          prevTab ? () => navigation.navigate(prevTab as never) : undefined
        }
      >
        <Component />
      </SwipeableTabWrapper>
    );
  };
}

const SwipeableHome = createSwipeableTab("HomeTab", HomeNavigator);
const SwipeableTasks = createSwipeableTab("TasksTab", TasksNavigator);
const SwipeableAttendance = createSwipeableTab("AttendanceTab", AttendanceNavigator);
const SwipeableIssues = createSwipeableTab("IssuesTab", IssuesNavigator);
const SwipeableProfile = createSwipeableTab("ProfileTab", ProfileNavigator);

export function MainTabNavigator() {
  const insets = useSafeAreaInsets();
  const baseTabBarStyle: ViewStyle = {
    backgroundColor: colors.surface,
    borderTopColor: colors.line,
    borderTopWidth: 1,
    height: sizes.tabBarHeight + insets.bottom,
    paddingBottom: Math.max(insets.bottom, 8),
    paddingTop: 8,
  };

  return (
    <Tab.Navigator
      detachInactiveScreens
      screenOptions={({ route }) => {
        const iconMap: Record<
          keyof MainTabParamList,
          { active: keyof typeof Ionicons.glyphMap; inactive: keyof typeof Ionicons.glyphMap }
        > = {
          HomeTab: { active: "home", inactive: "home-outline" },
          TasksTab: { active: "clipboard", inactive: "clipboard-outline" },
          AttendanceTab: { active: "calendar", inactive: "calendar-outline" },
          IssuesTab: { active: "warning", inactive: "warning-outline" },
          ProfileTab: { active: "person", inactive: "person-outline" },
        };

        const icons = iconMap[route.name];

        return {
          headerShown: false,
          lazy: true,
          freezeOnBlur: true,
          popToTopOnBlur: true,
          tabBarHideOnKeyboard: true,
          animation: "none",
          tabBarActiveTintColor: colors.teal,
          tabBarInactiveTintColor: colors.muted,
          tabBarLabelStyle: {
            fontSize: 11,
            fontWeight: "600",
            marginTop: 2,
          },
          tabBarStyle: baseTabBarStyle,
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons
              name={focused ? icons.active : icons.inactive}
              size={size}
              color={color}
            />
          ),
        };
      }}
    >
      <Tab.Screen
        name="HomeTab"
        component={SwipeableHome}
        options={{ tabBarLabel: "Home" }}
      />
      <Tab.Screen
        name="TasksTab"
        component={SwipeableTasks}
        options={({ route }) => {
          const focusedRoute = getFocusedRouteNameFromRoute(route) ?? "MyTasks";
          const hideBar = FULL_SCREEN_TASK_ROUTES.has(focusedRoute);
          return {
            tabBarLabel: "My Tasks",
            tabBarStyle: hideBar ? { display: "none" } : baseTabBarStyle,
          };
        }}
      />
      <Tab.Screen
        name="AttendanceTab"
        component={SwipeableAttendance}
        options={({ route }) => {
          const focusedRoute = getFocusedRouteNameFromRoute(route) ?? "Attendance";
          const hideBar = FULL_SCREEN_ATTENDANCE_ROUTES.has(focusedRoute);
          return {
            tabBarLabel: "Attendance",
            tabBarStyle: hideBar ? { display: "none" } : baseTabBarStyle,
          };
        }}
      />
      <Tab.Screen
        name="IssuesTab"
        component={SwipeableIssues}
        options={({ route }) => {
          const focusedRoute = getFocusedRouteNameFromRoute(route) ?? "MyIssues";
          const hideBar = FULL_SCREEN_ISSUE_ROUTES.has(focusedRoute);
          return {
            tabBarLabel: "Issues",
            tabBarStyle: hideBar ? { display: "none" } : baseTabBarStyle,
          };
        }}
      />
      <Tab.Screen
        name="ProfileTab"
        component={SwipeableProfile}
        options={({ route }) => {
          const focusedRoute = getFocusedRouteNameFromRoute(route) ?? "Profile";
          const hideBar = FULL_SCREEN_PROFILE_ROUTES.has(focusedRoute);
          return {
            tabBarLabel: "Profile",
            tabBarStyle: hideBar ? { display: "none" } : baseTabBarStyle,
          };
        }}
      />
    </Tab.Navigator>
  );
}
