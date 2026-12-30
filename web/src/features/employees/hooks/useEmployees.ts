import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { dashboardKeys } from "../../dashboard/hooks/useDashboard";
import { employeeService } from "../services/employeeService";
import type {
  CreateEmployeePayload,
  EmployeeListParams,
  UpdateEmployeePayload,
} from "../types/employee.types";

export const employeeKeys = {
  all: ["employees"] as const,
  list: (params: EmployeeListParams) => ["employees", "list", params] as const,
  detail: (id: number) => ["employees", "detail", id] as const,
  performance: (id: number) => ["employees", "performance", id] as const,
};

export function useEmployeesList(params: EmployeeListParams) {
  return useQuery({
    queryKey: employeeKeys.list(params),
    queryFn: () => employeeService.list(params),
    staleTime: 20_000,
  });
}

export function useEmployeeDetails(id: number) {
  return useQuery({
    queryKey: employeeKeys.detail(id),
    queryFn: () => employeeService.getById(id),
    enabled: Number.isInteger(id) && id > 0,
  });
}

export function useEmployeePerformance(id: number) {
  return useQuery({
    queryKey: employeeKeys.performance(id),
    queryFn: () => employeeService.getPerformance(id),
    enabled: Number.isInteger(id) && id > 0,
  });
}

function invalidateEmployeeQueries(qc: ReturnType<typeof useQueryClient>, id?: number) {
  void qc.invalidateQueries({ queryKey: employeeKeys.all });
  void qc.invalidateQueries({ queryKey: dashboardKeys.overview });
  void qc.invalidateQueries({ queryKey: dashboardKeys.recentEmployees });
  if (id) {
    void qc.invalidateQueries({ queryKey: employeeKeys.detail(id) });
    void qc.invalidateQueries({ queryKey: employeeKeys.performance(id) });
  }
}

export function useCreateEmployee() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateEmployeePayload) =>
      employeeService.create(payload),
    onSuccess: () => invalidateEmployeeQueries(qc),
  });
}

export function useUpdateEmployee(id: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateEmployeePayload) =>
      employeeService.update(id, payload),
    onSuccess: () => invalidateEmployeeQueries(qc, id),
  });
}

export function useToggleEmployeeStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) =>
      employeeService.updateStatus(id, isActive),
    onSuccess: (_data, vars) => invalidateEmployeeQueries(qc, vars.id),
  });
}

export function useResetEmployeeDevice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => employeeService.resetDevice(id),
    onSuccess: (_data, id) => invalidateEmployeeQueries(qc, id),
  });
}
