import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import { ScreenPlaceholder } from "../../../components";
import type { TasksStackParamList } from "../../../navigation/navigationTypes";

type Props = NativeStackScreenProps<TasksStackParamList, "TaskDetails">;

export function TaskDetailsScreen({ navigation, route }: Props) {
  const { taskId, itemType = "task" } = route.params;

  return (
    <ScreenPlaceholder
      title="Task Details"
      subtitle={`${itemType === "issue" ? "Issue" : "Task"} #${taskId}`}
      description="Full instructions, Day Line tracker, accept/start controls, updates, and attachments."
      onBack={() => navigation.goBack()}
      actions={[
        {
          title: "Add Progress Update",
          onPress: () => navigation.navigate("TaskProgress", { taskId }),
        },
        {
          title: "Submit Work",
          onPress: () => navigation.navigate("TaskSubmission", { taskId }),
          variant: "secondary",
        },
        {
          title: "Request Rejection",
          onPress: () => navigation.navigate("RejectionRequest", { taskId }),
          variant: "outline",
        },
      ]}
    />
  );
}
