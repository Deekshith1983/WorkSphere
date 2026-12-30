import { useQuery } from "@tanstack/react-query";

import { healthService } from "../services/healthService";

export const HEALTH_QUERY_KEY = ["system", "health"] as const;

export function useBackendHealth() {
  return useQuery({
    queryKey: HEALTH_QUERY_KEY,
    queryFn: () => healthService.checkHealth(),
    staleTime: 60_000,
    retry: 1,
  });
}
