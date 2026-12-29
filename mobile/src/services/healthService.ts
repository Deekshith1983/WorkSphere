import type { ApiSuccessResponse } from "../types";
import { apiClient } from "./apiClient";

export interface HealthData {
  status: string;
  service: string;
  database: string;
}

export const healthService = {
  async check(): Promise<ApiSuccessResponse<HealthData>> {
    const response = await apiClient.get<ApiSuccessResponse<HealthData>>("/health");
    return response.data;
  },
};
