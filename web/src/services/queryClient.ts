import { QueryClient } from "@tanstack/react-query";

import { isApiError } from "./apiError";

const NON_RETRYABLE_STATUS = new Set([400, 401, 403, 404, 409, 422]);

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 5 * 60_000,
      refetchOnWindowFocus: false,
      retry: (failureCount, error) => {
        if (isApiError(error) && NON_RETRYABLE_STATUS.has(error.statusCode)) {
          return false;
        }
        return failureCount < 2;
      },
    },
    mutations: {
      retry: 0,
    },
  },
});
