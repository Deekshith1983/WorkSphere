import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import { ScreenPlaceholder } from "../../../components";
import type { IssuesStackParamList } from "../../../navigation/navigationTypes";

type Props = NativeStackScreenProps<IssuesStackParamList, "ReportIssue">;

export function ReportIssueScreen({ navigation }: Props) {
  return (
    <ScreenPlaceholder
      title="Report Issue"
      subtitle="Field Report"
      description="Submit a new issue with title, description, optional GPS coordinates, and photos."
      onBack={() => navigation.goBack()}
    />
  );
}
