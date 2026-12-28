import fs from "fs";

import { runInTransaction } from "../db/transaction";
import type { IssueAttachmentRow, IssueRow } from "../db/types";
import {
  issueRepository,
  taskRepository,
  userRepository,
} from "../repositories";
import { AppError } from "../utils/appError";
import type { SafeUser } from "../utils/auth";
import type {
  AssignIssueInput,
  ConvertIssueToTaskInput,
  CreateIssueInput,
  ListIssuesQuery,
  MyIssuesQuery,
} from "../validators/issue.validator";
import { notificationService } from "./notification.service";

export interface IssueAttachmentResponse extends IssueAttachmentRow {
  url: string;
}

export interface IssueResponse extends IssueRow {
  linked_task_id: number | null;
}

function formatAttachment(att: IssueAttachmentRow): IssueAttachmentResponse {
  return {
    ...att,
    url: `/api/v1/files/issue/${att.id}`,
  };
}

function formatIssue(row: IssueRow): IssueResponse {
  const linked = issueRepository.findLinkedTask(row.id);
  return {
    ...row,
    linked_task_id: linked ? linked.id : null,
  };
}

function getIssueOrThrow(id: number): IssueRow {
  const issue = issueRepository.findById(id);
  if (!issue) {
    throw AppError.notFound("Issue not found.", "ISSUE_NOT_FOUND");
  }
  return issue;
}

function ensureActiveEmployee(employeeId: number) {
  const user = userRepository.findById(employeeId);
  if (!user || user.role !== "employee") {
    throw AppError.notFound("Assigned employee not found.", "EMPLOYEE_NOT_FOUND");
  }
  if (user.is_active !== 1) {
    throw AppError.badRequest(
      "Cannot assign an issue to an inactive employee.",
      "EMPLOYEE_INACTIVE"
    );
  }
  return user;
}

function ensureIssueReadAccess(issue: IssueRow, user: SafeUser): void {
  if (user.role === "admin") return;
  if (issue.reported_by !== user.id && issue.assigned_to !== user.id) {
    throw AppError.forbidden("You do not have permission to access this issue.");
  }
}

export const issueService = {
  reportIssue(reporterId: number, input: CreateIssueInput): IssueResponse {
    const id = issueRepository.create({
      reported_by: reporterId,
      assigned_to: null,
      title: input.title,
      description: input.description ?? null,
      latitude: input.latitude ?? null,
      longitude: input.longitude ?? null,
      due_at: null,
    });

    const created = formatIssue(getIssueOrThrow(id));

    notificationService.dispatchSafely(
      notificationService.notifyAdmins({
        type: "issue_reported",
        title: "New Issue Reported",
        body: `Employee #${reporterId} reported: ${created.title}`,
        relatedId: created.id,
      })
    );

    notificationService.dispatchSafely(
      notificationService.notifyUser(reporterId, {
        type: "issue_reported",
        title: "Issue Submitted",
        body: `Your issue "${created.title}" has been reported.`,
        relatedId: created.id,
      })
    );

    return created;
  },

  listIssues(query: ListIssuesQuery) {
    const { items, total } = issueRepository.findFiltered({
      search: query.search,
      status: query.status,
      assignedTo: query.assigned_to,
      reportedBy: query.reported_by,
      fromDate: query.from_date,
      toDate: query.to_date,
      page: query.page,
      limit: query.limit,
    });

    return {
      items: items.map(formatIssue),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        total_pages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  },

  listMyReportedIssues(reporterId: number, query: MyIssuesQuery) {
    const { items, total } = issueRepository.findFiltered({
      reportedBy: reporterId,
      status: query.status,
      page: query.page,
      limit: query.limit,
    });

    return {
      items: items.map(formatIssue),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        total_pages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  },

  listAssignedIssues(employeeId: number, query: MyIssuesQuery) {
    const { items, total } = issueRepository.findFiltered({
      assignedTo: employeeId,
      status: query.status,
      page: query.page,
      limit: query.limit,
    });

    return {
      items: items.map(formatIssue),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        total_pages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  },

  getIssueDetails(issueId: number, user: SafeUser) {
    const issue = getIssueOrThrow(issueId);
    ensureIssueReadAccess(issue, user);

    const reporter = userRepository.findById(issue.reported_by);
    const linkedTask = issueRepository.findLinkedTask(issue.id);

    // Do NOT expose internal rejection discussions or private task notes to the reporter
    const taskSummary = linkedTask
      ? {
          id: linkedTask.id,
          title: linkedTask.title,
          status: linkedTask.status,
          due_at: linkedTask.due_at,
        }
      : null;

    return {
      ...formatIssue(issue),
      reporter_name: reporter?.name ?? null,
      attachments: issueRepository.findAttachments(issueId).map(formatAttachment),
      linked_task: taskSummary,
    };
  },

  assignIssue(
    issueId: number,
    _adminId: number,
    input: AssignIssueInput
  ): IssueResponse {
    const issue = getIssueOrThrow(issueId);
    ensureActiveEmployee(input.assigned_to);

    issueRepository.assignWithStatus(
      issueId,
      input.assigned_to,
      input.due_at ?? issue.due_at ?? null
    );

    const updated = formatIssue(getIssueOrThrow(issueId));

    notificationService.dispatchSafely(
      notificationService.notifyUser(input.assigned_to, {
        type: "issue_assigned",
        title: "Issue Assigned to You",
        body: `You have been assigned issue: ${updated.title}`,
        relatedId: updated.id,
      })
    );

    if (updated.reported_by !== input.assigned_to) {
      notificationService.dispatchSafely(
        notificationService.notifyUser(updated.reported_by, {
          type: "issue_status_updated",
          title: "Issue Assigned",
          body: `Your reported issue "${updated.title}" has been assigned.`,
          relatedId: updated.id,
        })
      );
    }

    return updated;
  },

  startIssue(issueId: number, employeeId: number): IssueResponse {
    const issue = getIssueOrThrow(issueId);
    if (issue.assigned_to !== employeeId) {
      throw AppError.forbidden("You can only start issues assigned to you.");
    }
    if (issue.status !== "assigned") {
      throw AppError.conflict(
        `Issue cannot be started from status '${issue.status}'.`,
        "INVALID_ISSUE_STATUS"
      );
    }

    issueRepository.updateById(issueId, { status: "in_progress" });
    const updated = formatIssue(getIssueOrThrow(issueId));

    notificationService.dispatchSafely(
      notificationService.notifyAdmins({
        type: "issue_in_progress",
        title: "Issue Work Started",
        body: `Employee #${employeeId} started working on: ${updated.title}`,
        relatedId: updated.id,
      })
    );

    if (updated.reported_by !== employeeId) {
      notificationService.dispatchSafely(
        notificationService.notifyUser(updated.reported_by, {
          type: "issue_in_progress",
          title: "Issue In Progress",
          body: `Work has started on your reported issue "${updated.title}".`,
          relatedId: updated.id,
        })
      );
    }

    return updated;
  },

  completeIssue(issueId: number, employeeId: number): IssueResponse {
    const issue = getIssueOrThrow(issueId);
    if (issue.assigned_to !== employeeId) {
      throw AppError.forbidden("You can only complete issues assigned to you.");
    }
    if (issue.status !== "in_progress") {
      throw AppError.conflict(
        `Only in-progress issues can be completed (current status: '${issue.status}').`,
        "INVALID_ISSUE_STATUS"
      );
    }

    issueRepository.updateById(issueId, { status: "completed" });
    const updated = formatIssue(getIssueOrThrow(issueId));

    notificationService.dispatchSafely(
      notificationService.notifyAdmins({
        type: "issue_completed",
        title: "Issue Completed",
        body: `Employee #${employeeId} completed: ${updated.title}`,
        relatedId: updated.id,
      })
    );

    if (updated.reported_by !== employeeId) {
      notificationService.dispatchSafely(
        notificationService.notifyUser(updated.reported_by, {
          type: "issue_completed",
          title: "Issue Completed",
          body: `Your reported issue "${updated.title}" has been completed.`,
          relatedId: updated.id,
        })
      );
    }

    return updated;
  },

  addAttachments(
    issueId: number,
    user: SafeUser,
    files: Express.Multer.File[]
  ): IssueAttachmentResponse[] {
    const issue = getIssueOrThrow(issueId);
    if (
      user.role !== "admin" &&
      issue.reported_by !== user.id &&
      issue.assigned_to !== user.id
    ) {
      for (const file of files) fs.rmSync(file.path, { force: true });
      throw AppError.forbidden("You do not have permission to upload photos to this issue.");
    }

    if (files.length === 0) {
      throw AppError.badRequest("Please upload at least one image file.", "NO_FILES");
    }

    try {
      const created: IssueAttachmentResponse[] = [];
      for (const file of files) {
        const id = issueRepository.addAttachment({
          issue_id: issueId,
          file_path: `issues/${file.filename}`,
        });
        created.push(formatAttachment(issueRepository.findAttachmentById(id)!));
      }
      return created;
    } catch (error) {
      for (const file of files) fs.rmSync(file.path, { force: true });
      throw error;
    }
  },

  convertToTask(
    issueId: number,
    adminId: number,
    input: ConvertIssueToTaskInput
  ) {
    const result = runInTransaction(() => {
      const issue = getIssueOrThrow(issueId);
      ensureActiveEmployee(input.assigned_to);

      const existingTask = issueRepository.findLinkedTask(issueId);
      if (existingTask) {
        throw AppError.conflict(
          "This issue has already been converted into a task.",
          "ISSUE_ALREADY_CONVERTED"
        );
      }

      const taskId = taskRepository.createWithInitialUpdate(
        {
          title: input.title ?? issue.title,
          description: input.description ?? issue.description ?? null,
          assigned_to: input.assigned_to,
          created_by: adminId,
          priority: input.priority,
          start_date: input.start_date,
          due_at: input.due_at,
          latitude: input.latitude ?? issue.latitude ?? null,
          longitude: input.longitude ?? issue.longitude ?? null,
          radius_m: input.radius_m ?? null,
          issue_id: issue.id,
        },
        adminId,
        `Converted from issue #${issue.id}`
      );

      issueRepository.updateById(issueId, {
        assigned_to: input.assigned_to,
        due_at: input.due_at,
        status: "assigned",
      });

      return {
        issue: formatIssue(getIssueOrThrow(issueId)),
        task: taskRepository.findById(taskId)!,
      };
    });

    notificationService.dispatchSafely(
      notificationService.notifyUser(input.assigned_to, {
        type: "task_assigned",
        title: "New Task Assigned",
        body: `You have been assigned: ${result.task.title}`,
        relatedId: result.task.id,
      })
    );

    if (result.issue.reported_by !== input.assigned_to) {
      notificationService.dispatchSafely(
        notificationService.notifyUser(result.issue.reported_by, {
          type: "issue_status_updated",
          title: "Issue Assigned",
          body: `Your reported issue "${result.issue.title}" has been assigned for resolution.`,
          relatedId: result.issue.id,
        })
      );
    }

    return result;
  },
};
