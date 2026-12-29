import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { IssueDetailsScreen } from "../features/issues/screens/IssueDetailsScreen";
import { MyIssuesScreen } from "../features/issues/screens/MyIssuesScreen";
import { ReportIssueScreen } from "../features/issues/screens/ReportIssueScreen";
import { colors } from "../theme";
import type { IssuesStackParamList } from "./navigationTypes";

const Stack = createNativeStackNavigator<IssuesStackParamList>();

export function IssuesNavigator() {
  return (
    <Stack.Navigator
      initialRouteName="MyIssues"
      screenOptions={{
        headerShown: false,
        freezeOnBlur: true,
        contentStyle: { backgroundColor: colors.canvas },
        animation: "slide_from_right",
      }}
    >
      <Stack.Screen name="MyIssues" component={MyIssuesScreen} />
      <Stack.Screen name="ReportIssue" component={ReportIssueScreen} />
      <Stack.Screen name="IssueDetails" component={IssueDetailsScreen} />
    </Stack.Navigator>
  );
}
