import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import { ScreenPlaceholder } from "../../../components";
import type { TasksStackParamList } from "../../../navigation/navigationTypes";

type Props = NativeStackScreenProps<TasksStackParamList, "TaskSubmission">;

export function TaskSubmissionScreen({ navigation, route }: Props) {
  return (
    <ScreenPlaceholder
      title="Submit Work"
      subtitle={`Task #${route.params.taskId}`}
      description="Upload proof photos and submit completed work for Admin review."
      onBack={() => navigation.goBack()}
    />
  );
}
