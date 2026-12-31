import fs from "fs";

import { env } from "../config/env";
import { runInTransaction } from "../db/transaction";
import type { TaskAttachmentRow, TaskRow, TaskUpdateRow } from "../db/types";
import {
  attendanceRepository,
  issueRepository,
  settingsRepository,
  taskRepository,
  userRepository,
} from "../repositories";
import { notificationService } from "./notification.service";
import { AppError } from "../utils/appError";
import type { SafeUser } from "../utils/auth";
import { calculateDistanceMeters, getLocalDateAndTime } from "../utils/geo";
import type {
  AssignTaskInput,
  CreateTaskInput,
  ListTasksQuery,
  MyTasksQuery,
  ProgressUpdateInput,
  RejectionDecisionInput,
  RejectionRequestInput,
  ReviewTaskInput,
  UpdateTaskInput,
} from "../validators/task.validator";

const MAX_APPROVED_REJECTIONS_PER_MONTH = 1;

export interface TaskResponse extends TaskRow {
  assigned_to_name: string | null;
  assigned_to_code: string | null;
  is_overdue: boolean;
  rejection_status: "none" | "pending" | "approved" | "denied";
}

export interface AttachmentResponse extends TaskAttachmentRow {
  url: string;
}

function currentYearMonth(): string {
  return new Date().toISOString().slice(0, 7); // YYYY-MM (UTC calendar month)
}

function computeIsOverdue(task: TaskRow): boolean {
  if (task.status === "submitted" || task.status === "approved") {
    return false;
  }
  const dueMs = new Date(task.due_at).getTime();
  if (Number.isNaN(dueMs)) {
    return false;
  }
  return dueMs < Date.now();
}

function getRejectionStatus(
  taskId: number
): "none" | "pending" | "approved" | "denied" {
  const latest = taskRepository.findLatestRejectionEvent(taskId);
  if (!latest) return "none";
  if (latest.status === "rejection_requested") return "pending";
  if (latest.status === "rejection_approved") return "approved";
  return "denied";
}

function formatTask(task: TaskRow): TaskResponse {
  const assignee = task.assigned_to
    ? userRepository.findById(task.assigned_to)
    : undefined;
  return {
    ...task,
    assigned_to_name: assignee?.name ?? null,
    assigned_to_code: assignee?.employee_code ?? null,
    is_overdue: computeIsOverdue(task),
    rejection_status: getRejectionStatus(task.id),
  };
}

function getOriginalIssueSummary(issueId: number | null) {
  if (!issueId) return null;
  const issue = issueRepository.findById(issueId);
  if (!issue) return null;
  return {
    id: issue.id,
    title: issue.title,
    status: issue.status,
  };
}

function getOriginalIssueDetails(issueId: number | null) {
  if (!issueId) return null;
  const issue = issueRepository.findById(issueId);
  if (!issue) return null;
  return {
    id: issue.id,
    title: issue.title,
    description: issue.description,
    latitude: issue.latitude,
    longitude: issue.longitude,
    status: issue.status,
    created_at: issue.created_at,
    attachments: issueRepository.findAttachments(issue.id).map((att) => ({
      ...att,
      url: `/api/v1/files/issue/${att.id}`,
    })),
  };
}

function formatAttachment(att: TaskAttachmentRow): AttachmentResponse {
  return {
    ...att,
    url: `/api/v1/files/task/${att.id}`,
  };
}

function ensureEmployeeExists(employeeId: number) {
  const user = userRepository.findById(employeeId);
  if (!user || user.role !== "employee") {
    throw AppError.notFound("Assigned employee not found.", "EMPLOYEE_NOT_FOUND");
  }
  if (user.is_active !== 1) {
    throw AppError.badRequest(
      "Cannot assign a task to an inactive employee.",
      "EMPLOYEE_INACTIVE"
    );
  }
  return user;
}

function getTaskOrThrow(taskId: number): TaskRow {
  const task = taskRepository.findById(taskId);
  if (!task) {
    throw AppError.notFound("Task not found.", "TASK_NOT_FOUND");
  }
  return task;
}

function ensureTaskAccess(task: TaskRow, user: SafeUser): void {
  if (user.role === "admin") return;
  if (task.assigned_to !== user.id) {
    throw AppError.forbidden("You do not have permission to access this task.");
  }
}

/**
 * Enforces that a location-based task can only be updated/submitted/attached
 * when today's attendance has a check-in OR check-out within the task's geofence radius.
 * Tasks without coordinates are unrestricted.
 */
function ensureAttendanceMatchesTaskSite(task: TaskRow, employeeId: number): void {
  if (task.latitude === null || task.longitude === null) {
    return;
  }

  const { dateStr } = getLocalDateAndTime(new Date(), env.OFFICE_TIMEZONE);
  const attendance = attendanceRepository.findByUserAndDate(employeeId, dateStr);

  if (!attendance || !attendance.check_in_time) {
    throw AppError.forbidden(
      "Check in at this task's location today before updating or submitting it.",
      "ATTENDANCE_REQUIRED_FOR_SITE"
    );
  }

  const defaultRadius = settingsRepository.getOfficeSettings()?.radius_m ?? 100;
  const allowedRadius = task.radius_m ?? defaultRadius;

  const points: Array<{ label: string; lat: number; lng: number }> = [];
  if (attendance.check_in_latitude !== null && attendance.check_in_longitude !== null) {
    points.push({
      label: "check-in",
      lat: attendance.check_in_latitude,
      lng: attendance.check_in_longitude,
    });
  }
  if (attendance.check_out_latitude !== null && attendance.check_out_longitude !== null) {
    points.push({
      label: "check-out",
      lat: attendance.check_out_latitude,
      lng: attendance.check_out_longitude,
    });
  }

  const matched = points.some(
    (p) =>
      calculateDistanceMeters(p.lat, p.lng, task.latitude!, task.longitude!) <=
      allowedRadius
  );

  if (!matched) {
    const closest = points.reduce(
      (min, p) =>
        Math.min(
          min,
          calculateDistanceMeters(p.lat, p.lng, task.latitude!, task.longitude!)
        ),
      Infinity
    );
    const distText = Number.isFinite(closest)
      ? ` Closest today: ${Math.round(closest)} m (allowed: ${allowedRadius} m).`
      : "";
    throw AppError.forbidden(
      `You can only update tasks at today's checked-in or checked-out site.${distText}`,
      "SITE_MISMATCH"
    );
  }
}

export const taskService = {
  createTask(adminId: number, input: CreateTaskInput): TaskResponse {
    ensureEmployeeExists(input.assigned_to);

    if (input.issue_id && !issueRepository.exists(input.issue_id)) {
      throw AppError.notFound("Linked issue not found.", "ISSUE_NOT_FOUND");
    }

    const taskId = taskRepository.createWithInitialUpdate(
      {
        title: input.title,
        description: input.description ?? null,
        assigned_to: input.assigned_to,
        created_by: adminId,
        priority: input.priority,
        start_date: input.start_date,
        due_at: input.due_at,
        latitude: input.latitude ?? null,
        longitude: input.longitude ?? null,
        radius_m: input.radius_m ?? null,
        issue_id: input.issue_id ?? null,
      },
      adminId,
      `Assigned to employee #${input.assigned_to}`
    );

    const created = formatTask(getTaskOrThrow(taskId));
    if (created.issue_id) {
      issueRepository.updateById(created.issue_id, {
        assigned_to: created.assigned_to,
        due_at: created.due_at,
        status: "assigned",
      });
    }
    notificationService.dispatchSafely(
      notificationService.notifyUser(input.assigned_to, {
        type: "task_assigned",
        title: "New Task Assigned",
        body: `You have been assigned: ${created.title}`,
        relatedId: created.id,
      })
    );
    return created;
  },

  listTasks(query: ListTasksQuery) {
    const { items, total } = taskRepository.findFiltered({
      assignedTo: query.assigned_to,
      priority: query.priority,
      status: query.status,
      dueBefore: query.due_before,
      dueAfter: query.due_after,
      search: query.search,
      overdue: query.overdue,
      page: query.page,
      limit: query.limit,
    });

    return {
      items: items.map(formatTask),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        total_pages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  },

  listMyTasks(employeeId: number, query: MyTasksQuery) {
    const taskResult = taskRepository.findFiltered({
      assignedTo: employeeId,
      priority: query.priority,
      status: query.status,
      overdue: query.overdue,
      page: 1,
      limit: 500,
    });

    const taskItems = taskResult.items.map((t) => ({
      ...formatTask(t),
      item_type: "task" as const,
      origin: t.issue_id ? ("issue" as const) : ("task" as const),
      original_issue: getOriginalIssueSummary(t.issue_id),
    }));

    // Include directly assigned issues (not converted to tasks) when no
    // task-specific priority/status filter excludes them.
    let issueItems: Array<Record<string, unknown>> = [];
    if (!query.priority && !query.status) {
      const directIssues = issueRepository.findDirectAssignedForEmployee(employeeId);
      issueItems = directIssues
        .map((issue) => {
          const isOverdue =
            issue.status !== "completed" &&
            issue.status !== "resolved" &&
            issue.status !== "closed" &&
            issue.due_at !== null &&
            new Date(issue.due_at).getTime() < Date.now();
          return {
            ...issue,
            item_type: "issue" as const,
            is_overdue: isOverdue,
          };
        })
        .filter((item) =>
          typeof query.overdue === "boolean" ? item.is_overdue === query.overdue : true
        );
    }

    const combined = [...taskItems, ...issueItems].sort((a, b) => {
      const aDate = new Date(
        String((a as { due_at?: string | null; created_at?: string }).due_at ?? (a as { created_at?: string }).created_at ?? 0)
      ).getTime();
      const bDate = new Date(
        String((b as { due_at?: string | null; created_at?: string }).due_at ?? (b as { created_at?: string }).created_at ?? 0)
      ).getTime();
      return aDate - bDate;
    });

    const total = combined.length;
    const offset = (query.page - 1) * query.limit;
    const items = combined.slice(offset, offset + query.limit);

    return {
      items,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        total_pages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  },

  getTaskDetails(taskId: number, user: SafeUser) {
    const task = getTaskOrThrow(taskId);
    ensureTaskAccess(task, user);

    const updates = taskRepository.findUpdates(taskId);
    const month = currentYearMonth();
    const targetEmployeeId =
      user.role === "employee" ? user.id : task.assigned_to;
    const approvedThisMonth =
      targetEmployeeId != null
        ? taskRepository.countApprovedRejectionsForMonth(targetEmployeeId, month)
        : 0;
    const latestRejection = taskRepository.findLatestRejectionEvent(taskId);
    const latestRequest =
      [...updates].reverse().find((u) => u.status === "rejection_requested") ??
      null;
    const latestDecision =
      latestRejection &&
      (latestRejection.status === "rejection_approved" ||
        latestRejection.status === "rejection_denied")
        ? latestRejection
        : null;
    const limitReached = approvedThisMonth >= MAX_APPROVED_REJECTIONS_PER_MONTH;
    const canRequest =
      user.role === "employee" &&
      task.assigned_to === user.id &&
      task.status === "assigned" &&
      task.priority !== "High" &&
      latestRejection?.status !== "rejection_requested" &&
      latestRejection?.status !== "rejection_denied" &&
      !limitReached;

    return {
      ...formatTask(task),
      origin: task.issue_id ? ("issue" as const) : ("task" as const),
      original_issue: getOriginalIssueDetails(task.issue_id),
      updates,
      attachments: taskRepository.findAttachments(taskId).map(formatAttachment),
      rejection_summary: {
        month,
        approved_this_month: approvedThisMonth,
        max_per_month: MAX_APPROVED_REJECTIONS_PER_MONTH,
        limit_reached: limitReached,
        can_request: canRequest,
        latest_request: latestRequest
          ? {
              reason: latestRequest.note,
              created_at: latestRequest.created_at,
            }
          : null,
        latest_decision: latestDecision
          ? {
              status: latestDecision.status,
              note: latestDecision.note,
              created_at: latestDecision.created_at,
            }
          : null,
      },
    };
  },

  updateTask(taskId: number, input: UpdateTaskInput): TaskResponse {
    getTaskOrThrow(taskId);
    taskRepository.updateById(taskId, input);
    return formatTask(getTaskOrThrow(taskId));
  },

  assignTask(
    taskId: number,
    adminId: number,
    input: AssignTaskInput
  ): TaskResponse {
    const task = getTaskOrThrow(taskId);
    ensureEmployeeExists(input.assigned_to);

    const nextLat = input.latitude ?? task.latitude;
    const nextLng = input.longitude ?? task.longitude;
    const nextRadius = input.radius_m ?? task.radius_m;

    if (nextLat === null || nextLng === null || nextRadius === null) {
      throw AppError.badRequest(
        "Task location (latitude, longitude, and radius_m) is required before assigning.",
        "TASK_LOCATION_REQUIRED"
      );
    }

    if (
      input.latitude !== undefined ||
      input.longitude !== undefined ||
      input.radius_m !== undefined
    ) {
      taskRepository.updateById(taskId, {
        latitude: nextLat,
        longitude: nextLng,
        radius_m: nextRadius,
      });
    }

    const actionLabel =
      task.assigned_to === null
        ? `Assigned to employee #${input.assigned_to}`
        : `Reassigned from employee #${task.assigned_to} to employee #${input.assigned_to}`;
    const note = input.note ? `${actionLabel}: ${input.note}` : actionLabel;

    taskRepository.reassignWithUpdate(taskId, input.assigned_to, adminId, note);
    const updated = formatTask(getTaskOrThrow(taskId));
    if (updated.issue_id) {
      issueRepository.updateById(updated.issue_id, {
        assigned_to: input.assigned_to,
        status: "assigned",
      });
    }
    notificationService.dispatchSafely(
      notificationService.notifyUser(input.assigned_to, {
        type: "task_reassigned",
        title: "Task Assigned",
        body: `Task assigned to you: ${updated.title}`,
        relatedId: updated.id,
      })
    );
    return updated;
  },

  acceptTask(taskId: number, employeeId: number): TaskResponse {
    const task = getTaskOrThrow(taskId);
    if (task.assigned_to !== employeeId) {
      throw AppError.forbidden("You can only accept your own assigned tasks.");
    }
    if (task.status !== "assigned") {
      throw AppError.conflict(
        `Task cannot be accepted from status '${task.status}'.`,
        "INVALID_TASK_STATUS"
      );
    }

    taskRepository.transitionWithUpdate(
      taskId,
      "accepted",
      employeeId,
      "Task accepted"
    );
    const updated = formatTask(getTaskOrThrow(taskId));

    // When an employee accepts a converted issue-task, notify ONLY the original reporter
    if (updated.issue_id) {
      const linkedIssue = issueRepository.findById(updated.issue_id);
      if (linkedIssue) {
        issueRepository.updateById(linkedIssue.id, { status: "in_progress" });
        if (linkedIssue.reported_by !== employeeId) {
          notificationService.dispatchSafely(
            notificationService.notifyUser(linkedIssue.reported_by, {
              type: "issue_in_progress",
              title: "Issue In Progress",
              body: `Your reported issue "${linkedIssue.title}" is now in progress.`,
              relatedId: linkedIssue.id,
            })
          );
        }
      }
    }

    return updated;
  },

  requestRejection(
    taskId: number,
    employeeId: number,
    input: RejectionRequestInput
  ): TaskResponse {
    const result = runInTransaction(() => {
      const task = getTaskOrThrow(taskId);
      if (task.assigned_to !== employeeId) {
        throw AppError.forbidden("You can only request rejection for your own tasks.");
      }

      if (task.priority === "High") {
        throw AppError.badRequest(
          "High-priority tasks cannot be rejected.",
          "HIGH_PRIORITY_NOT_REJECTABLE"
        );
      }

      if (task.status !== "assigned") {
        throw AppError.conflict(
          `Rejection requests are only allowed for newly assigned tasks (current status: '${task.status}').`,
          "INVALID_TASK_STATUS"
        );
      }

      const latestRejection = taskRepository.findLatestRejectionEvent(taskId);
      if (latestRejection && latestRejection.status === "rejection_requested") {
        throw AppError.conflict(
          "A rejection request is already pending Admin review for this task.",
          "REJECTION_ALREADY_PENDING"
        );
      }
      if (latestRejection && latestRejection.status === "rejection_denied") {
        throw AppError.conflict(
          "Your previous rejection request for this task was already denied. You cannot reject it again.",
          "REJECTION_ALREADY_DENIED"
        );
      }

      const month = currentYearMonth();
      const approvedCount = taskRepository.countApprovedRejectionsForMonth(
        employeeId,
        month
      );
      if (approvedCount >= MAX_APPROVED_REJECTIONS_PER_MONTH) {
        throw AppError.conflict(
          `Monthly rejection limit reached (${MAX_APPROVED_REJECTIONS_PER_MONTH} approved rejection per calendar month).`,
          "REJECTION_LIMIT_REACHED"
        );
      }

      // Note: Does NOT release the employee or change tasks.status
      taskRepository.addUpdate({
        task_id: taskId,
        user_id: employeeId,
        status: "rejection_requested",
        note: input.reason,
      });

      return formatTask(getTaskOrThrow(taskId));
    });
    notificationService.dispatchSafely(
      notificationService.notifyAdmins({
        type: "task_rejection_requested",
        title: "Task Rejection Requested",
        body: `Employee #${employeeId} requested rejection for: ${result.title}`,
        relatedId: result.id,
      })
    );
    return result;
  },

  decideRejection(
    taskId: number,
    adminId: number,
    input: RejectionDecisionInput
  ): TaskResponse {
    let requestingEmployeeId = 0;
    const result = runInTransaction(() => {
      const task = getTaskOrThrow(taskId);
      const pending = taskRepository.findLatestRejectionEvent(taskId);

      if (!pending || pending.status !== "rejection_requested") {
        throw AppError.conflict(
          "No pending rejection request found for this task.",
          "NO_PENDING_REJECTION"
        );
      }

      requestingEmployeeId = pending.user_id;

      if (input.decision === "approve") {
        const month = currentYearMonth();
        const approvedCount = taskRepository.countApprovedRejectionsForMonth(
          requestingEmployeeId,
          month
        );
        if (approvedCount >= MAX_APPROVED_REJECTIONS_PER_MONTH) {
          throw AppError.conflict(
            `Cannot approve: employee already has ${MAX_APPROVED_REJECTIONS_PER_MONTH} approved rejection in ${month}.`,
            "REJECTION_LIMIT_REACHED"
          );
        }

        const note = input.note
          ? `Approved by Admin #${adminId}: ${input.note}`
          : `Approved by Admin #${adminId} (Reason: ${pending.note ?? ""})`;

        // Record under requestingEmployeeId so monthly quota queries are exact
        taskRepository.addUpdate({
          task_id: taskId,
          user_id: requestingEmployeeId,
          status: "rejection_approved",
          note,
        });

        // Release the employee from the task
        taskRepository.updateById(taskId, {
          assigned_to: null,
          status: "rejected",
        });
      } else {
        const note = input.note
          ? `Denied by Admin #${adminId}: ${input.note}`
          : `Denied by Admin #${adminId}`;

        taskRepository.addUpdate({
          task_id: taskId,
          user_id: requestingEmployeeId,
          status: "rejection_denied",
          note,
        });
      }

      return formatTask(getTaskOrThrow(taskId));
    });

    if (input.decision === "approve") {
      notificationService.dispatchSafely(
        notificationService.notifyUser(requestingEmployeeId, {
          type: "task_rejection_approved",
          title: "Rejection Request Approved",
          body: `Your rejection request for "${result.title}" was approved.`,
          relatedId: result.id,
        })
      );
    } else {
      notificationService.dispatchSafely(
        notificationService.notifyUser(requestingEmployeeId, {
          type: "task_rejection_denied",
          title: "Rejection Request Denied",
          body: `Your rejection request for "${result.title}" was rejected. The task has been assigned to you.`,
          relatedId: result.id,
        })
      );
    }

    return result;
  },

  startTask(taskId: number, employeeId: number): TaskResponse {
    const task = getTaskOrThrow(taskId);
    if (task.assigned_to !== employeeId) {
      throw AppError.forbidden("You can only start your own assigned tasks.");
    }
    if (task.status !== "accepted") {
      throw AppError.conflict(
        `Task must be accepted before starting (current status: '${task.status}').`,
        "INVALID_TASK_STATUS"
      );
    }

    taskRepository.transitionWithUpdate(
      taskId,
      "in_progress",
      employeeId,
      "Task started"
    );
    const updated = formatTask(getTaskOrThrow(taskId));
    if (updated.issue_id) {
      const linkedIssue = issueRepository.findById(updated.issue_id);
      if (linkedIssue && linkedIssue.status !== "in_progress") {
        issueRepository.updateById(updated.issue_id, { status: "in_progress" });
        if (linkedIssue.reported_by !== employeeId) {
          notificationService.dispatchSafely(
            notificationService.notifyUser(linkedIssue.reported_by, {
              type: "issue_in_progress",
              title: "Issue In Progress",
              body: `Work has started on your reported issue "${linkedIssue.title}".`,
              relatedId: linkedIssue.id,
            })
          );
        }
      }
    }
    return updated;
  },

  addProgressUpdate(
    taskId: number,
    employeeId: number,
    input: ProgressUpdateInput
  ): TaskUpdateRow[] {
    const task = getTaskOrThrow(taskId);
    if (task.assigned_to !== employeeId) {
      throw AppError.forbidden("You can only update your own assigned tasks.");
    }
    if (task.status !== "in_progress") {
      throw AppError.conflict(
        "Progress updates can only be added while the task is in progress.",
        "INVALID_TASK_STATUS"
      );
    }

    ensureAttendanceMatchesTaskSite(task, employeeId);

    taskRepository.addUpdate({
      task_id: taskId,
      user_id: employeeId,
      status: task.status,
      note: input.note,
    });
    return taskRepository.findUpdates(taskId);
  },

  addAttachments(
    taskId: number,
    employeeId: number,
    files: Express.Multer.File[]
  ): AttachmentResponse[] {
    const task = getTaskOrThrow(taskId);
    if (task.assigned_to !== employeeId) {
      for (const file of files) {
        fs.rmSync(file.path, { force: true });
      }
      throw AppError.forbidden("You can only upload attachments to your own tasks.");
    }

    if (files.length === 0) {
      throw AppError.badRequest("Please upload at least one image file.", "NO_FILES");
    }

    try {
      ensureAttendanceMatchesTaskSite(task, employeeId);
    } catch (error) {
      for (const file of files) {
        fs.rmSync(file.path, { force: true });
      }
      throw error;
    }

    try {
      const created: AttachmentResponse[] = [];
      for (const file of files) {
        const relativePath = `tasks/${file.filename}`;
        const id = taskRepository.addAttachment({
          task_id: taskId,
          file_path: relativePath,
        });
        created.push(formatAttachment(taskRepository.findAttachmentById(id)!));
      }
      return created;
    } catch (error) {
      for (const file of files) {
        fs.rmSync(file.path, { force: true });
      }
      throw error;
    }
  },

  submitTask(taskId: number, employeeId: number, note?: string): TaskResponse {
    const task = getTaskOrThrow(taskId);
    if (task.assigned_to !== employeeId) {
      throw AppError.forbidden("You can only submit your own assigned tasks.");
    }
    if (task.status !== "in_progress") {
      throw AppError.conflict(
        `Only in-progress tasks can be submitted (current status: '${task.status}').`,
        "INVALID_TASK_STATUS"
      );
    }

    ensureAttendanceMatchesTaskSite(task, employeeId);

    taskRepository.transitionWithUpdate(
      taskId,
      "submitted",
      employeeId,
      note ?? "Work submitted for review"
    );
    const updated = formatTask(getTaskOrThrow(taskId));
    if (updated.issue_id) {
      issueRepository.updateById(updated.issue_id, { status: "completed" });
      const linkedIssue = issueRepository.findById(updated.issue_id);
      if (linkedIssue && linkedIssue.reported_by !== employeeId) {
        notificationService.dispatchSafely(
          notificationService.notifyUser(linkedIssue.reported_by, {
            type: "issue_completed",
            title: "Issue Completed",
            body: `Your reported issue "${linkedIssue.title}" has been completed.`,
            relatedId: linkedIssue.id,
          })
        );
      }
    }
    notificationService.dispatchSafely(
      notificationService.notifyAdmins({
        type: "task_submitted",
        title: "Task Submitted for Review",
        body: `Employee #${employeeId} submitted: ${updated.title}`,
        relatedId: updated.id,
      })
    );
    return updated;
  },

  reviewTask(
    taskId: number,
    adminId: number,
    input: ReviewTaskInput
  ): TaskResponse {
    const task = getTaskOrThrow(taskId);
    if (task.status !== "submitted") {
      throw AppError.conflict(
        `Only submitted tasks can be reviewed (current status: '${task.status}').`,
        "INVALID_TASK_STATUS"
      );
    }

    if (input.decision === "approve") {
      if (task.issue_id) {
        issueRepository.approveTaskAndResolveIssue(
          taskId,
          task.issue_id,
          adminId,
          input.note ?? "Work approved; linked issue resolved"
        );
      } else {
        taskRepository.transitionWithUpdate(
          taskId,
          "approved",
          adminId,
          input.note ?? "Work approved"
        );
      }
    } else {
      const updateNote = input.note ?? "Changes requested";
      const noteWithDeadline = input.due_at
        ? `${updateNote} (Deadline updated to ${input.due_at})`
        : updateNote;

      taskRepository.transitionWithUpdate(
        taskId,
        "in_progress",
        adminId,
        noteWithDeadline
      );
      if (input.due_at) {
        taskRepository.updateById(taskId, { due_at: input.due_at });
      }
      if (task.issue_id) {
        issueRepository.updateById(task.issue_id, { status: "in_progress" });
      }
    }

    const updated = formatTask(getTaskOrThrow(taskId));
    if (updated.assigned_to) {
      if (input.decision === "approve") {
        notificationService.dispatchSafely(
          notificationService.notifyUser(updated.assigned_to, {
            type: "task_approved",
            title: "Task Approved",
            body: `Your work on "${updated.title}" has been approved.`,
            relatedId: updated.id,
          })
        );
      } else {
        notificationService.dispatchSafely(
          notificationService.notifyUser(updated.assigned_to, {
            type: "task_changes_requested",
            title: "Changes Requested",
            body: `Admin requested changes on "${updated.title}".`,
            relatedId: updated.id,
          })
        );
      }
    }
    return updated;
  },

  getTaskUpdates(taskId: number, user: SafeUser): TaskUpdateRow[] {
    const task = getTaskOrThrow(taskId);
    ensureTaskAccess(task, user);
    return taskRepository.findUpdates(taskId);
  },
};
