import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import { ScreenPlaceholder } from "../../../components";
import type { AttendanceStackParamList } from "../../../navigation/navigationTypes";

type Props = NativeStackScreenProps<AttendanceStackParamList, "CheckIn">;

export function CheckInScreen({ navigation }: Props) {
  return (
    <ScreenPlaceholder
      title="Check In"
      subtitle="Location Verified"
      description="Full-screen flow (bottom tabs hidden). Verifies device GPS enabled, geofence radius, and registered device ID."
      onBack={() => navigation.goBack()}
    />
  );
}
