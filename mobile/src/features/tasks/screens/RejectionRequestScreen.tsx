import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import { ScreenPlaceholder } from "../../../components";
import type { TasksStackParamList } from "../../../navigation/navigationTypes";

type Props = NativeStackScreenProps<TasksStackParamList, "RejectionRequest">;

export function RejectionRequestScreen({ navigation, route }: Props) {
  return (
    <ScreenPlaceholder
      title="Request Rejection"
      subtitle={`Task #${route.params.taskId}`}
      description="Submit a rejection request with a mandatory reason (Medium/Low priority only, max 1 approved per calendar month)."
      onBack={() => navigation.goBack()}
    />
  );
}
