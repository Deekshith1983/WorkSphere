import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { dashboardKeys } from "../../dashboard/hooks/useDashboard";
import { taskKeys } from "../../tasks/hooks/useTasks";
import { issueService } from "../services/issueService";
import type {
  AssignIssuePayload,
  ConvertIssueToTaskPayload,
  IssueListParams,
} from "../types/issue.types";

export const issueKeys = {
  all: ["issues"] as const,
  list: (params: IssueListParams) => ["issues", "list", params] as const,
  detail: (id: number) => ["issues", "detail", id] as const,
};

export function useIssuesList(params: IssueListParams) {
  return useQuery({
    queryKey: issueKeys.list(params),
    queryFn: () => issueService.list(params),
    staleTime: 20_000,
  });
}

export function useIssueDetails(id: number) {
  return useQuery({
    queryKey: issueKeys.detail(id),
    queryFn: () => issueService.getById(id),
    enabled: Number.isInteger(id) && id > 0,
  });
}

function invalidateIssues(
  qc: ReturnType<typeof useQueryClient>,
  id?: number,
  includeTasks = false
) {
  void qc.invalidateQueries({ queryKey: issueKeys.all });
  void qc.invalidateQueries({ queryKey: dashboardKeys.overview });
  void qc.invalidateQueries({ queryKey: dashboardKeys.recentIssues });
  if (id) {
    void qc.invalidateQueries({ queryKey: issueKeys.detail(id) });
  }
  if (includeTasks) {
    void qc.invalidateQueries({ queryKey: taskKeys.all });
    void qc.invalidateQueries({ queryKey: dashboardKeys.recentTasks });
  }
}

export function useAssignIssue() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: AssignIssuePayload }) =>
      issueService.assign(id, payload),
    onSuccess: (_data, vars) => invalidateIssues(qc, vars.id),
  });
}

export function useConvertIssueToTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: number;
      payload: ConvertIssueToTaskPayload;
    }) => issueService.convertToTask(id, payload),
    onSuccess: (_data, vars) => invalidateIssues(qc, vars.id, true),
  });
}
