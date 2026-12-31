import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { dashboardKeys } from "../../dashboard/hooks/useDashboard";
import { announcementService } from "../services/announcementService";
import type {
  AnnouncementListParams,
  CreateAnnouncementPayload,
} from "../types/announcement.types";

export const announcementKeys = {
  all: ["announcements"] as const,
  list: (params: AnnouncementListParams) =>
    ["announcements", "list", params] as const,
  summary: ["announcements", "summary"] as const,
  detail: (id: number) => ["announcements", "detail", id] as const,
};

export function useAnnouncementsList(params: AnnouncementListParams) {
  return useQuery({
    queryKey: announcementKeys.list(params),
    queryFn: () => announcementService.list(params),
    staleTime: 20_000,
  });
}

export function useAnnouncementsSummary() {
  return useQuery({
    queryKey: announcementKeys.summary,
    queryFn: () => announcementService.list({ page: 1, limit: 100 }),
    staleTime: 20_000,
  });
}

export function useAnnouncementDetails(id: number | null) {
  return useQuery({
    queryKey: announcementKeys.detail(id ?? 0),
    queryFn: () => announcementService.getById(id!),
    enabled: id != null && Number.isInteger(id) && id > 0,
  });
}

export function useCreateAnnouncement() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateAnnouncementPayload) =>
      announcementService.create(payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: announcementKeys.all });
      void qc.invalidateQueries({ queryKey: dashboardKeys.overview });
    },
  });
}
