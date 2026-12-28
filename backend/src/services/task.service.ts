import fs from "fs";

import { runInTransaction } from "../db/transaction";
import type { TaskAttachmentRow, TaskRow, TaskUpdateRow } from "../db/types";
import {
  issueRepository,
  taskRepository,
  userRepository,
} from "../repositories";
import { notificationService } from "./notification.service";
import { AppError } from "../utils/appError";
import type { SafeUser } from "../utils/auth";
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
  return {
    ...task,
    is_overdue: computeIsOverdue(task),
    rejection_status: getRejectionStatus(task.id),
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
    throw AppError.forbidden(
      "You do not have permission to access this task.",
      "FORBIDDEN"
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
    const { items, total } = taskRepository.findFiltered({
      assignedTo: employeeId,
      priority: query.priority,
      status: query.status,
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

  getTaskDetails(taskId: number, user: SafeUser) {
    const task = getTaskOrThrow(taskId);
    ensureTaskAccess(task, user);

    return {
      ...formatTask(task),
      updates: taskRepository.findUpdates(taskId),
      attachments: taskRepository.findAttachments(taskId).map(formatAttachment),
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

    const actionLabel =
      task.assigned_to === null
        ? `Assigned to employee #${input.assigned_to}`
        : `Reassigned from employee #${task.assigned_to} to employee #${input.assigned_to}`;
    const note = input.note ? `${actionLabel}: ${input.note}` : actionLabel;

    taskRepository.reassignWithUpdate(taskId, input.assigned_to, adminId, note);
    const updated = formatTask(getTaskOrThrow(taskId));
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
    return formatTask(getTaskOrThrow(taskId));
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
          body: `Your rejection request for "${result.title}" was denied. You remain assigned.`,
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
    notificationService.dispatchSafely(
      notificationService.notifyAdmins({
        type: "task_started",
        title: "Task Started",
        body: `Employee #${employeeId} started: ${updated.title}`,
        relatedId: updated.id,
      })
    );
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

    taskRepository.addUpdate({
      task_id: taskId,
      user_id: employeeId,
      status: task.status,
      note: input.note,
    });
    notificationService.dispatchSafely(
      notificationService.notifyAdmins({
        type: "task_progress_updated",
        title: "Task Progress Updated",
        body: `Progress update on "${task.title}": ${input.note.slice(0, 120)}`,
        relatedId: task.id,
      })
    );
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

    taskRepository.transitionWithUpdate(
      taskId,
      "submitted",
      employeeId,
      note ?? "Work submitted for review"
    );
    const updated = formatTask(getTaskOrThrow(taskId));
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
      taskRepository.transitionWithUpdate(
        taskId,
        "in_progress",
        adminId,
        input.note ?? "Changes requested"
      );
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
