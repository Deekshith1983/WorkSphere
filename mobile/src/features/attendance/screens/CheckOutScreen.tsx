import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import type { AttendanceStackParamList } from "../../../navigation/navigationTypes";
import { AttendanceActionScreen } from "./AttendanceActionScreen";

type Props = NativeStackScreenProps<AttendanceStackParamList, "CheckOut">;

export function CheckOutScreen({ navigation }: Props) {
  return (
    <AttendanceActionScreen
      mode="check-out"
      onBack={() => navigation.goBack()}
    />
  );
}
