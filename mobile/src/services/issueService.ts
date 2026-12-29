import { apiClient } from "./apiClient";

/**
 * Issue API service — methods will be added in the Issues step.
 * Endpoints: /issues, /issues/my-issues, /issues/assigned, /issues/:id, /start, /complete, /attachments
 */
export const issueService = {
  client: apiClient,
};
