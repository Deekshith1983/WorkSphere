import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import { ScreenPlaceholder } from "../../../components";
import type { AttendanceStackParamList } from "../../../navigation/navigationTypes";

type Props = NativeStackScreenProps<AttendanceStackParamList, "AttendanceHistory">;

export function AttendanceHistoryScreen({ navigation }: Props) {
  return (
    <ScreenPlaceholder
      title="Attendance History"
      subtitle="Daily Records"
      description="Past attendance records showing Present, Incomplete, Absent, Late, In time, and working hours."
      onBack={() => navigation.goBack()}
    />
  );
}
