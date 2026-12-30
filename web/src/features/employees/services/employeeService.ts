import { apiClient } from "../../../services/apiClient";
import type { ApiSuccessResponse } from "../../../types/api";
import type {
  CreateEmployeePayload,
  CreateEmployeeResponse,
  Employee,
  EmployeeListParams,
  EmployeeListResponse,
  EmployeePerformanceResponse,
  UpdateEmployeePayload,
} from "../types/employee.types";

export const employeeService = {
  async list(
    params: EmployeeListParams
  ): Promise<ApiSuccessResponse<EmployeeListResponse>> {
    const cleanParams: Record<string, string | number> = {};
    if (params.search?.trim()) cleanParams.search = params.search.trim();
    if (params.designation?.trim())
      cleanParams.designation = params.designation.trim();
    if (params.is_active) cleanParams.is_active = params.is_active;
    if (params.sort_by) cleanParams.sort_by = params.sort_by;
    if (params.sort_order) cleanParams.sort_order = params.sort_order;
    if (params.page) cleanParams.page = params.page;
    if (params.limit) cleanParams.limit = params.limit;

    const response = await apiClient.get<
      ApiSuccessResponse<EmployeeListResponse>
    >("/employees", { params: cleanParams });
    return response.data;
  },

  async getById(id: number): Promise<ApiSuccessResponse<Employee>> {
    const response = await apiClient.get<ApiSuccessResponse<Employee>>(
      `/employees/${id}`
    );
    return response.data;
  },

  async getPerformance(
    id: number
  ): Promise<ApiSuccessResponse<EmployeePerformanceResponse>> {
    const response = await apiClient.get<
      ApiSuccessResponse<EmployeePerformanceResponse>
    >(`/reports/employees/${id}`, { params: { period: "month" } });
    return response.data;
  },

  async create(
    payload: CreateEmployeePayload
  ): Promise<ApiSuccessResponse<CreateEmployeeResponse>> {
    const response = await apiClient.post<
      ApiSuccessResponse<CreateEmployeeResponse>
    >("/employees", payload);
    return response.data;
  },

  async update(
    id: number,
    payload: UpdateEmployeePayload
  ): Promise<ApiSuccessResponse<Employee>> {
    const response = await apiClient.put<ApiSuccessResponse<Employee>>(
      `/employees/${id}`,
      payload
    );
    return response.data;
  },

  async updateStatus(
    id: number,
    isActive: boolean
  ): Promise<ApiSuccessResponse<Employee>> {
    const response = await apiClient.patch<ApiSuccessResponse<Employee>>(
      `/employees/${id}/status`,
      { is_active: isActive }
    );
    return response.data;
  },

  async resetDevice(id: number): Promise<ApiSuccessResponse<Employee>> {
    const response = await apiClient.post<ApiSuccessResponse<Employee>>(
      `/employees/${id}/reset-device`
    );
    return response.data;
  },

  async sendPasswordResetEmail(email: string): Promise<void> {
    await apiClient.post("/auth/forgot-password", { email });
  },
};
