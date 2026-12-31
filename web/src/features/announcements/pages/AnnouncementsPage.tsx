import { useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { format, subDays } from "date-fns";
import { Controller, useForm, useWatch } from "react-hook-form";
import toast from "react-hot-toast";
import {
  CalendarClock,
  ChevronRight,
  Megaphone,
  Send,
  User,
  Users,
} from "lucide-react";

import {
  EmptyState,
  ErrorState,
  Skeleton,
} from "../../../components/feedback/Feedback";
import { ConfirmDialog } from "../../../components/feedback/Modal";
import {
  DatePicker,
  SearchInput,
  Select,
  Textarea,
  TextInput,
} from "../../../components/forms/FormControls";
import { FormField } from "../../../components/forms/FormField";
import { PageHeader } from "../../../components/navigation/PageHeader";
import { Pagination } from "../../../components/table/Pagination";
import { Button } from "../../../components/ui/Button";
import { StatCard } from "../../../components/ui/Card";
import { normalizeApiError } from "../../../services/apiError";
import { useEmployeesList } from "../../employees/hooks/useEmployees";
import { AnnouncementDetailsModal } from "../components/AnnouncementDetailsModal";
import {
  formatAnnouncementTimestamp,
  parseAnnouncementDate,
} from "../utils/announcementDate";
import {
  useAnnouncementsList,
  useAnnouncementsSummary,
  useCreateAnnouncement,
} from "../hooks/useAnnouncements";
import {
  createAnnouncementSchema,
  type CreateAnnouncementFormValues,
} from "../schemas/announcement.schema";
import type {
  Announcement,
  AnnouncementTargetType,
} from "../types/announcement.types";
import styles from "./AnnouncementsPage.module.css";

type AudienceFilter = "all_records" | AnnouncementTargetType;
type SortOrder = "newest" | "oldest";

const PAGE_LIMIT = 10;

export function AnnouncementsPage() {
  const [audienceFilter, setAudienceFilter] =
    useState<AudienceFilter>("all_records");
  const [search, setSearch] = useState("");
  const todayStr = format(new Date(), "yyyy-MM-dd");
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [dateFilterActive, setDateFilterActive] = useState(false);
  const [sortOrder, setSortOrder] = useState<SortOrder>("newest");
  const [page, setPage] = useState(1);

  const [pendingValues, setPendingValues] =
    useState<CreateAnnouncementFormValues | null>(null);
  const [selectedAnnouncement, setSelectedAnnouncement] =
    useState<Announcement | null>(null);

  const employeesQuery = useEmployeesList({ is_active: "true", limit: 100 });
  const activeEmployees = useMemo(
    () => employeesQuery.data?.data.items ?? [],
    [employeesQuery.data]
  );

  const listQuery = useAnnouncementsList({
    search: search.trim() || undefined,
    target_type:
      audienceFilter === "all_records" ? undefined : audienceFilter,
    from_date: dateFilterActive && selectedDate ? selectedDate : undefined,
    to_date: dateFilterActive && selectedDate ? selectedDate : undefined,
    page,
    limit: PAGE_LIMIT,
  });

  const summaryQuery = useAnnouncementsSummary();
  const createMutation = useCreateAnnouncement();

  const {
    control,
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm<CreateAnnouncementFormValues>({
    resolver: zodResolver(createAnnouncementSchema),
    defaultValues: {
      target_type: "all",
      target_id: "",
      title: "",
      body: "",
    },
  });

  const selectedTargetType = useWatch({ control, name: "target_type" });
  const titleValue = useWatch({ control, name: "title" }) ?? "";
  const bodyValue = useWatch({ control, name: "body" }) ?? "";

  const summaryStats = useMemo(() => {
    const items = summaryQuery.data?.data.items ?? [];
    const total = summaryQuery.data?.data.pagination.total ?? 0;
    const broadcasts = items.filter((a) => a.target_type === "all").length;
    const targeted = items.filter((a) => a.target_type === "individual").length;
    const weekAgo = subDays(new Date(), 7).getTime();
    const recent = items.filter((a) => {
      const ts = parseAnnouncementDate(a.created_at).getTime();
      return !Number.isNaN(ts) && ts >= weekAgo;
    }).length;
    return { total, broadcasts, targeted, recent };
  }, [summaryQuery.data]);

  const displayedItems = useMemo(() => {
    const items = [...(listQuery.data?.data.items ?? [])];
    if (sortOrder === "oldest") {
      items.sort(
        (a, b) =>
          parseAnnouncementDate(a.created_at).getTime() -
          parseAnnouncementDate(b.created_at).getTime()
      );
    }
    return items;
  }, [listQuery.data, sortOrder]);

  const pagination = listQuery.data?.data.pagination;

  const selectedEmployeeName = useMemo(() => {
    if (!pendingValues || pendingValues.target_type !== "individual") {
      return null;
    }
    const id = Number(pendingValues.target_id);
    return activeEmployees.find((e) => e.id === id)?.name ?? "Selected employee";
  }, [pendingValues, activeEmployees]);

  const handleConfirmPublish = () => {
    if (!pendingValues) return;
    createMutation.mutate(
      {
        title: pendingValues.title.trim(),
        body: pendingValues.body.trim(),
        target_type: pendingValues.target_type,
        target_id:
          pendingValues.target_type === "individual"
            ? Number(pendingValues.target_id)
            : null,
      },
      {
        onSuccess: (res) => {
          const count = res.data.notifications_created;
          toast.success(
            count > 0
              ? `Announcement published and sent to ${count} ${
                  count === 1 ? "employee" : "employees"
                }.`
              : "Announcement published successfully."
          );
          setPendingValues(null);
          reset({
            target_type: "all",
            target_id: "",
            title: "",
            body: "",
          });
          setPage(1);
        },
        onError: (err) => {
          toast.error(normalizeApiError(err).message);
          setPendingValues(null);
        },
      }
    );
  };

  const resetFilters = () => {
    setAudienceFilter("all_records");
    setSearch("");
    setSelectedDate(todayStr);
    setDateFilterActive(false);
    setSortOrder("newest");
    setPage(1);
  };

  const hasFilters =
    audienceFilter !== "all_records" ||
    search.trim().length > 0 ||
    dateFilterActive;

  return (
    <div className={styles.page}>
      <PageHeader
        title="Announcements"
        description="Broadcast updates to everyone or an individual team member"
      />

      <section className={styles.kpiGrid} aria-label="Announcement summary">
        <StatCard
          label="Total Announcements"
          value={summaryQuery.isLoading ? "—" : summaryStats.total}
          description="All published announcements"
          tone="primary"
          icon={<Megaphone size={18} />}
        />
        <StatCard
          label="Broadcasts"
          value={summaryQuery.isLoading ? "—" : summaryStats.broadcasts}
          description="Sent to all active employees"
          tone="accent"
          icon={<Users size={18} />}
        />
        <StatCard
          label="Targeted"
          value={summaryQuery.isLoading ? "—" : summaryStats.targeted}
          description="Sent to a specific employee"
          tone="success"
          icon={<User size={18} />}
        />
        <StatCard
          label="Last 7 Days"
          value={summaryQuery.isLoading ? "—" : summaryStats.recent}
          description="Recently published updates"
          tone="warning"
          icon={<CalendarClock size={18} />}
        />
      </section>

      <div className={styles.mainGrid}>
        {/* Left: Send Announcement Composer */}
        <section
          className={styles.composerCard}
          aria-labelledby="composer-heading"
        >
          <h2 id="composer-heading" className={styles.composerTitle}>
            Send announcement
          </h2>

          <form
            onSubmit={handleSubmit((values) => setPendingValues(values))}
            style={{ display: "grid", gap: "16px" }}
            noValidate
          >
            <FormField id="announcement-audience" label="Audience" required>
              <div
                id="announcement-audience"
                className={styles.audienceToggle}
                role="group"
                aria-label="Target audience"
              >
                <button
                  type="button"
                  className={[
                    styles.audienceBtn,
                    selectedTargetType === "all"
                      ? styles.audienceBtnActive
                      : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  onClick={() => {
                    setValue("target_type", "all", { shouldValidate: true });
                    setValue("target_id", "", { shouldValidate: true });
                  }}
                >
                  <Users size={15} />
                  Everyone ({activeEmployees.length})
                </button>
                <button
                  type="button"
                  className={[
                    styles.audienceBtn,
                    selectedTargetType === "individual"
                      ? styles.audienceBtnActive
                      : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  onClick={() =>
                    setValue("target_type", "individual", {
                      shouldValidate: true,
                    })
                  }
                >
                  <User size={15} />
                  Specific person
                </button>
              </div>
            </FormField>

            {selectedTargetType === "individual" && (
              <Controller
                name="target_id"
                control={control}
                render={({ field }) => (
                  <Select
                    {...field}
                    label="Target employee"
                    required
                    error={errors.target_id?.message}
                    disabled={employeesQuery.isLoading}
                    placeholder={
                      employeesQuery.isLoading
                        ? "Loading active employees..."
                        : "Select an employee"
                    }
                    options={activeEmployees.map((emp) => ({
                      value: String(emp.id),
                      label: `${emp.name} (${emp.employee_code})`,
                    }))}
                  />
                )}
              />
            )}

            <div>
              <TextInput
                {...register("title")}
                label="Subject"
                required
                placeholder="e.g. Afternoon power shutdown in Bay 2"
                maxLength={200}
                error={errors.title?.message}
              />
              <div className={styles.charCount}>
                {titleValue.length} / 200
              </div>
            </div>

            <div>
              <Textarea
                {...register("body")}
                label="Message"
                required
                rows={5}
                placeholder="Write a clear, concise update for the mobile app..."
                maxLength={5000}
                error={errors.body?.message}
              />
              <div className={styles.charCount}>
                {bodyValue.length} / 5000
              </div>
            </div>

            <Button
              type="submit"
              className={styles.publishBtn}
              leftIcon={<Send size={15} />}
              loading={createMutation.isPending}
            >
              Send announcement
            </Button>
          </form>
        </section>

        {/* Right: Sent History */}
        <section
          className={styles.historyCard}
          aria-labelledby="history-heading"
        >
          <div className={styles.historyHeader}>
            <div>
              <h2 id="history-heading" className={styles.historyTitle}>
                Sent history
              </h2>
              <p className={styles.historySub}>
                Recent broadcasts and direct notices
              </p>
            </div>

            <div
              className={styles.filterPills}
              role="group"
              aria-label="Filter by audience"
            >
              {(
                [
                  { key: "all_records", label: "All" },
                  { key: "all", label: "Everyone" },
                  { key: "individual", label: "Direct" },
                ] as const
              ).map((pill) => (
                <button
                  key={pill.key}
                  type="button"
                  className={[
                    styles.pillBtn,
                    audienceFilter === pill.key ? styles.pillBtnActive : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  onClick={() => {
                    setAudienceFilter(pill.key);
                    setPage(1);
                  }}
                >
                  {pill.label}
                </button>
              ))}
            </div>
          </div>

          <div className={styles.historyFilters}>
            <SearchInput
              placeholder="Search announcement title..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              aria-label="Search announcements"
            />
            <DatePicker
              value={selectedDate}
              onChange={(e) => {
                const next = e.target.value;
                setSelectedDate(next || todayStr);
                setDateFilterActive(Boolean(next));
                setPage(1);
              }}
              aria-label="Filter by date"
              title="Filter by date"
            />
            <Select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as SortOrder)}
              aria-label="Sort announcements"
              options={[
                { value: "newest", label: "Newest first" },
                { value: "oldest", label: "Oldest first" },
              ]}
            />
          </div>

          {listQuery.isLoading ? (
            <div className={styles.loadingList}>
              {Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} style={{ display: "grid", gap: "8px" }}>
                  <Skeleton height={18} width="55%" />
                  <Skeleton height={14} width="90%" />
                  <Skeleton height={12} width="25%" />
                </div>
              ))}
            </div>
          ) : listQuery.isError ? (
            <div style={{ padding: "24px" }}>
              <ErrorState
                title="Failed to load announcements"
                message={normalizeApiError(listQuery.error).message}
                onRetry={() => void listQuery.refetch()}
              />
            </div>
          ) : displayedItems.length === 0 ? (
            <div style={{ padding: "32px 24px" }}>
              <EmptyState
                icon={<Megaphone size={24} />}
                title={
                  hasFilters
                    ? "No matching announcements"
                    : "No announcements published yet"
                }
                description={
                  hasFilters
                    ? "Try adjusting your search query, audience filter, or date range."
                    : "Use the form on the left to broadcast your first announcement to employees."
                }
                action={
                  hasFilters ? (
                    <Button variant="outline" size="sm" onClick={resetFilters}>
                      Clear filters
                    </Button>
                  ) : undefined
                }
              />
            </div>
          ) : (
            <div className={styles.list}>
              {displayedItems.map((item) => {
                const isDirect = item.target_type === "individual";
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={styles.historyItem}
                    onClick={() => setSelectedAnnouncement(item)}
                  >
                    <div className={styles.itemTop}>
                      <div className={styles.itemTitleRow}>
                        <span
                          className={
                            isDirect
                              ? styles.audienceBadgeDirect
                              : styles.audienceBadgeAll
                          }
                        >
                          {isDirect
                            ? `To: ${item.target_employee_name ?? "Employee"}`
                            : "Everyone"}
                        </span>
                        <span className={styles.itemTitle}>{item.title}</span>
                      </div>
                      <span className={styles.itemDate}>
                        {formatAnnouncementTimestamp(item.created_at)}
                      </span>
                    </div>

                    <p className={styles.itemBody}>{item.body}</p>

                    <div className={styles.itemFooter}>
                      <span className={styles.itemSender}>
                        Sent by {item.sent_by_name ?? "Admin"}
                      </span>
                      <span className={styles.itemAction}>
                        View details
                        <ChevronRight size={14} />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {pagination && pagination.total > 0 && (
            <div className={styles.paginationWrap}>
              <Pagination
                page={pagination.page}
                totalPages={pagination.total_pages}
                totalItems={pagination.total}
                onPageChange={(nextPage) => setPage(nextPage)}
              />
            </div>
          )}
        </section>
      </div>

      {/* Confirmation Dialog before publishing */}
      <ConfirmDialog
        open={pendingValues != null}
        onClose={() => {
          if (!createMutation.isPending) setPendingValues(null);
        }}
        onConfirm={handleConfirmPublish}
        loading={createMutation.isPending}
        title="Publish announcement?"
        confirmLabel="Publish now"
        description={
          pendingValues
            ? pendingValues.target_type === "all"
              ? `This will publish "${pendingValues.title.trim()}" and send a push notification to all ${activeEmployees.length} active employees.`
              : `This will publish "${pendingValues.title.trim()}" and send a push notification to ${selectedEmployeeName}.`
            : ""
        }
      />

      {/* Details Modal */}
      <AnnouncementDetailsModal
        announcementId={selectedAnnouncement?.id ?? null}
        fallback={selectedAnnouncement}
        onClose={() => setSelectedAnnouncement(null)}
      />
    </div>
  );
}
