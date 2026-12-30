import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { dashboardKeys } from "../../dashboard/hooks/useDashboard";
import { taskService } from "../services/taskService";
import type {
  CreateTaskPayload,
  TaskListParams,
  UpdateTaskPayload,
} from "../types/task.types";

export const taskKeys = {
  all: ["tasks"] as const,
  list: (params: TaskListParams) => ["tasks", "list", params] as const,
  detail: (id: number) => ["tasks", "detail", id] as const,
};

export function useTasksList(params: TaskListParams) {
  return useQuery({
    queryKey: taskKeys.list(params),
    queryFn: () => taskService.list(params),
    staleTime: 20_000,
  });
}

export function useTaskDetails(id: number) {
  return useQuery({
    queryKey: taskKeys.detail(id),
    queryFn: () => taskService.getById(id),
    enabled: Number.isInteger(id) && id > 0,
  });
}

function invalidateTasks(qc: ReturnType<typeof useQueryClient>, id?: number) {
  void qc.invalidateQueries({ queryKey: taskKeys.all });
  void qc.invalidateQueries({ queryKey: dashboardKeys.overview });
  void qc.invalidateQueries({ queryKey: dashboardKeys.recentTasks });
  void qc.invalidateQueries({ queryKey: ["dashboard", "task-summary"] });
  if (id) {
    void qc.invalidateQueries({ queryKey: taskKeys.detail(id) });
  }
}

export function useCreateTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateTaskPayload) => taskService.create(payload),
    onSuccess: () => invalidateTasks(qc),
  });
}

export function useUpdateTask(id: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateTaskPayload) => taskService.update(id, payload),
    onSuccess: () => invalidateTasks(qc, id),
  });
}

export function useAssignTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      assignedTo,
      note,
    }: {
      id: number;
      assignedTo: number;
      note?: string;
    }) => taskService.assign(id, assignedTo, note),
    onSuccess: (_data, vars) => invalidateTasks(qc, vars.id),
  });
}

export function useReviewTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      decision,
      note,
      due_at,
    }: {
      id: number;
      decision: "approve" | "request_changes";
      note?: string;
      due_at?: string;
    }) => taskService.review(id, { decision, note, due_at }),
    onSuccess: (_data, vars) => invalidateTasks(qc, vars.id),
  });
}

export function useDecideRejection() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      decision,
      note,
    }: {
      id: number;
      decision: "approve" | "deny";
      note?: string;
    }) => taskService.decideRejection(id, { decision, note }),
    onSuccess: (_data, vars) => invalidateTasks(qc, vars.id),
  });
}
