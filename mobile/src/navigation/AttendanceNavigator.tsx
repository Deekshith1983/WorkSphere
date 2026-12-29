import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { AttendanceHistoryScreen } from "../features/attendance/screens/AttendanceHistoryScreen";
import { AttendanceScreen } from "../features/attendance/screens/AttendanceScreen";
import { CheckInScreen } from "../features/attendance/screens/CheckInScreen";
import { CheckOutScreen } from "../features/attendance/screens/CheckOutScreen";
import { colors } from "../theme";
import type { AttendanceStackParamList } from "./navigationTypes";

const Stack = createNativeStackNavigator<AttendanceStackParamList>();

export function AttendanceNavigator() {
  return (
    <Stack.Navigator
      initialRouteName="Attendance"
      screenOptions={{
        headerShown: false,
        freezeOnBlur: true,
        contentStyle: { backgroundColor: colors.canvas },
        animation: "slide_from_right",
      }}
    >
      <Stack.Screen name="Attendance" component={AttendanceScreen} />
      <Stack.Screen name="CheckIn" component={CheckInScreen} />
      <Stack.Screen name="CheckOut" component={CheckOutScreen} />
      <Stack.Screen name="AttendanceHistory" component={AttendanceHistoryScreen} />
    </Stack.Navigator>
  );
}
