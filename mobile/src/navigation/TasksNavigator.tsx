import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { MyTasksScreen } from "../features/tasks/screens/MyTasksScreen";
import { RejectionRequestScreen } from "../features/tasks/screens/RejectionRequestScreen";
import { TaskDetailsScreen } from "../features/tasks/screens/TaskDetailsScreen";
import { TaskProgressScreen } from "../features/tasks/screens/TaskProgressScreen";
import { TaskSubmissionScreen } from "../features/tasks/screens/TaskSubmissionScreen";
import { colors } from "../theme";
import type { TasksStackParamList } from "./navigationTypes";

const Stack = createNativeStackNavigator<TasksStackParamList>();

export function TasksNavigator() {
  return (
    <Stack.Navigator
      initialRouteName="MyTasks"
      screenOptions={{
        headerShown: false,
        freezeOnBlur: true,
        contentStyle: { backgroundColor: colors.canvas },
        animation: "slide_from_right",
      }}
    >
      <Stack.Screen name="MyTasks" component={MyTasksScreen} />
      <Stack.Screen name="TaskDetails" component={TaskDetailsScreen} />
      <Stack.Screen name="TaskProgress" component={TaskProgressScreen} />
      <Stack.Screen name="TaskSubmission" component={TaskSubmissionScreen} />
      <Stack.Screen name="RejectionRequest" component={RejectionRequestScreen} />
    </Stack.Navigator>
  );
}
