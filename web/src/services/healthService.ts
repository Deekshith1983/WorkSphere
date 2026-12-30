import type { ApiSuccessResponse } from "../types/api";
import { apiClient } from "./apiClient";

export interface HealthResponse {
  status: "ok";
  service: string;
  database: "connected";
}

export const healthService = {
  async checkHealth(): Promise<ApiSuccessResponse<HealthResponse>> {
    const response = await apiClient.get<ApiSuccessResponse<HealthResponse>>(
      "/health"
    );
    return response.data;
  },
};
