import { RefreshControl, ScrollView, StyleSheet } from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";

import type {
  MainTabParamList,
  RootStackParamList,
} from "../../../navigation/navigationTypes";
import { useAuthStore } from "../../../store/authStore";
import { colors, spacing } from "../../../theme";
import { AttendanceHeroCard } from "../components/AttendanceHeroCard";
import { DashboardHeader } from "../components/DashboardHeader";
import { PendingActivitiesSection } from "../components/PendingActivitiesSection";
import {
  QuickActionsRow,
  type QuickActionKey,
} from "../components/QuickActionsRow";
import { RecentUpdatesSection } from "../components/RecentUpdatesSection";
import { TaskOverviewCard } from "../components/TaskOverviewCard";
import { UpcomingDeadlinesSection } from "../components/UpcomingDeadlinesSection";
import { useDashboardData } from "../hooks/useDashboardData";
import type { PendingActivity } from "../types/dashboard.types";

export function DashboardScreen() {
  const tabNav = useNavigation<BottomTabNavigationProp<MainTabParamList>>();
  const rootNav =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const user = useAuthStore((s) => s.user);

  const {
    attendance,
    tasks,
    notifications,
    announcements,
    taskCounts,
    upcomingDeadlines,
    heroTask,
    pendingActivities,
    refreshing,
    refreshAll,
    retryAttendance,
    retryTasks,
    retryNotifications,
    retryAnnouncements,
  } = useDashboardData();

  const hasCheckedIn = Boolean(attendance.data?.record?.check_in_time);
  const hasCheckedOut = Boolean(attendance.data?.record?.check_out_time);

  const handleQuickAction = (key: QuickActionKey) => {
    switch (key) {
      case "my_tasks":
        tabNav.navigate("TasksTab", { screen: "MyTasks" });
        break;
      case "attendance":
        if (!hasCheckedIn) {
          tabNav.navigate("AttendanceTab", {
            screen: "CheckIn",
            initial: false,
          });
        } else if (!hasCheckedOut) {
          tabNav.navigate("AttendanceTab", {
            screen: "CheckOut",
            initial: false,
          });
        } else {
          tabNav.navigate("AttendanceTab", { screen: "Attendance" });
        }
        break;
      case "report_issue":
        tabNav.navigate("IssuesTab", {
          screen: "ReportIssue",
          initial: false,
        });
        break;
      case "my_issues":
        tabNav.navigate("IssuesTab", { screen: "MyIssues" });
        break;
      case "attendance_history":
        tabNav.navigate("AttendanceTab", {
          screen: "AttendanceHistory",
          initial: false,
        });
        break;
    }
  };

  const handlePendingAction = (item: PendingActivity) => {
    if (item.action.type === "attendance") {
      tabNav.navigate("AttendanceTab", {
        screen: item.action.screen,
        initial: false,
      });
    } else if (item.action.type === "tasks") {
      tabNav.navigate("TasksTab", {
        screen: "MyTasks",
        params: {
          statusFilter: item.action.statusFilter,
          overdueOnly: item.action.overdueOnly,
        },
      });
    } else {
      tabNav.navigate("TasksTab", {
        screen: "TaskDetails",
        params: {
          taskId: item.action.taskId,
          itemType: item.action.itemType,
        },
        initial: false,
      });
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <DashboardHeader
        user={user}
        unreadCount={notifications.data.unreadCount}
        onPressProfile={() =>
          tabNav.navigate("ProfileTab", { screen: "Profile" })
        }
        onPressNotifications={() => rootNav.navigate("Notifications")}
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              void refreshAll();
            }}
            tintColor={colors.teal}
            colors={[colors.teal]}
          />
        }
      >
        <AttendanceHeroCard
          data={attendance.data}
          loading={attendance.loading}
          error={attendance.error}
          heroTask={heroTask}
          allTasks={tasks.data}
          onRetry={() => {
            void retryAttendance();
          }}
          onCheckIn={() =>
            tabNav.navigate("AttendanceTab", {
              screen: "CheckIn",
              initial: false,
            })
          }
          onCheckOut={() =>
            tabNav.navigate("AttendanceTab", {
              screen: "CheckOut",
              initial: false,
            })
          }
          onOpenTask={(item) =>
            tabNav.navigate("TasksTab", {
              screen: "TaskDetails",
              params: { taskId: item.id, itemType: item.item_type },
              initial: false,
            })
          }
          onOpenTaskProgress={(item) =>
            tabNav.navigate("TasksTab", {
              screen: "TaskProgress",
              params: { taskId: item.id },
              initial: false,
            })
          }
        />

        <TaskOverviewCard
          counts={taskCounts}
          loading={tasks.loading}
          error={tasks.error}
          onRetry={() => {
            void retryTasks();
          }}
          onSelectFilter={(filter) =>
            tabNav.navigate("TasksTab", {
              screen: "MyTasks",
              params: filter,
            })
          }
        />

        <PendingActivitiesSection
          items={pendingActivities}
          loading={tasks.loading || attendance.loading}
          onPressItem={handlePendingAction}
        />

        <UpcomingDeadlinesSection
          items={upcomingDeadlines}
          loading={tasks.loading}
          error={tasks.error}
          onRetry={() => {
            void retryTasks();
          }}
          onViewAll={() => tabNav.navigate("TasksTab", { screen: "MyTasks" })}
          onSelectItem={(item) =>
            tabNav.navigate("TasksTab", {
              screen: "TaskDetails",
              params: { taskId: item.id, itemType: item.item_type },
              initial: false,
            })
          }
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  scroll: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing["3xl"],
    gap: spacing.xl,
  },
});
