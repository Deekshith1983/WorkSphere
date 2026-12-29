import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import { ScreenPlaceholder } from "../../../components";
import type { TasksStackParamList } from "../../../navigation/navigationTypes";

type Props = NativeStackScreenProps<TasksStackParamList, "TaskProgress">;

export function TaskProgressScreen({ navigation, route }: Props) {
  return (
    <ScreenPlaceholder
      title="Task Progress"
      subtitle={`Task #${route.params.taskId}`}
      description="Add progress notes and review activity history from task_updates."
      onBack={() => navigation.goBack()}
    />
  );
}
