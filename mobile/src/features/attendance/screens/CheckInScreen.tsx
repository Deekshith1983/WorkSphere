import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import type { AttendanceStackParamList } from "../../../navigation/navigationTypes";
import { AttendanceActionScreen } from "./AttendanceActionScreen";

type Props = NativeStackScreenProps<AttendanceStackParamList, "CheckIn">;

export function CheckInScreen({ navigation }: Props) {
  return (
    <AttendanceActionScreen
      mode="check-in"
      onBack={() => navigation.goBack()}
    />
  );
}
