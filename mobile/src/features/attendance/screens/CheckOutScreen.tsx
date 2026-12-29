import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import { ScreenPlaceholder } from "../../../components";
import type { AttendanceStackParamList } from "../../../navigation/navigationTypes";

type Props = NativeStackScreenProps<AttendanceStackParamList, "CheckOut">;

export function CheckOutScreen({ navigation }: Props) {
  return (
    <ScreenPlaceholder
      title="Check Out"
      subtitle="Location Verified"
      description="Full-screen flow (bottom tabs hidden). Records check-out timestamp and calculates working hours."
      onBack={() => navigation.goBack()}
    />
  );
}
