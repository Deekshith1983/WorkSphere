import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import { ScreenPlaceholder } from "../../../components";
import type { IssuesStackParamList } from "../../../navigation/navigationTypes";

type Props = NativeStackScreenProps<IssuesStackParamList, "IssueDetails">;

export function IssueDetailsScreen({ navigation, route }: Props) {
  return (
    <ScreenPlaceholder
      title="Issue Details"
      subtitle={`Issue #${route.params.issueId}`}
      description="View status, description, photos, and linked task summary (reporter-safe view)."
      onBack={() => navigation.goBack()}
    />
  );
}
