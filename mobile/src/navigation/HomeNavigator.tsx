import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { DashboardScreen } from "../features/home/screens/DashboardScreen";
import { colors } from "../theme";
import type { HomeStackParamList } from "./navigationTypes";

const Stack = createNativeStackNavigator<HomeStackParamList>();

export function HomeNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        freezeOnBlur: true,
        contentStyle: { backgroundColor: colors.canvas },
      }}
    >
      <Stack.Screen name="Dashboard" component={DashboardScreen} />
    </Stack.Navigator>
  );
}
