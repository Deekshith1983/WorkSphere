import { recordNotFoundError } from "../db/errors";
import {
  deleteById,
  exists,
  findMany,
  findOne,
  insertRow,
  updateById,
  type WhereClause,
} from "../db/queryHelpers";
import { runInTransaction } from "../db/transaction";
import type { IssueAttachmentRow, IssueRow, IssueStatus } from "../db/types";

const ISSUES_TABLE = "issues";
const ATTACHMENTS_TABLE = "issue_attachments";
const TASKS_TABLE = "tasks";
const TASK_UPDATES_TABLE = "task_updates";

export const issueRepository = {
  create(
    data: Omit<IssueRow, "id" | "status" | "created_at"> & { status?: IssueStatus }
  ): number {
    return insertRow(ISSUES_TABLE, {
      ...data,
      status: data.status ?? "reported",
    });
  },

  assignWithStatus(
    issueId: number,
    assigneeId: number,
    dueAt: string | null = null
  ): void {
    runInTransaction(() => {
      const changed = updateById(ISSUES_TABLE, issueId, {
        assigned_to: assigneeId,
        due_at: dueAt,
        status: "assigned",
      });
      if (changed === 0) {
        throw recordNotFoundError("Issue");
      }
    });
  },

  approveTaskAndResolveIssue(
    taskId: number,
    issueId: number,
    adminUserId: number,
    note: string | null = "Task approved; linked issue resolved"
  ): void {
    runInTransaction(() => {
      const taskChanged = updateById(TASKS_TABLE, taskId, { status: "approved" });
      if (taskChanged === 0) {
        throw recordNotFoundError("Task");
      }
      insertRow(TASK_UPDATES_TABLE, {
        task_id: taskId,
        user_id: adminUserId,
        status: "approved",
        note,
      });
      const issueChanged = updateById(ISSUES_TABLE, issueId, { status: "resolved" });
      if (issueChanged === 0) {
        throw recordNotFoundError("Issue");
      }
    });
  },

  findById(id: number): IssueRow | undefined {
    return findOne<IssueRow>(ISSUES_TABLE, { id });
  },

  findAll(filters: WhereClause = {}): IssueRow[] {
    return findMany<IssueRow>(ISSUES_TABLE, {
      where: filters,
      orderBy: { column: "created_at", direction: "DESC" },
    });
  },

  updateById(id: number, data: Partial<Omit<IssueRow, "id" | "created_at">>): number {
    return updateById(ISSUES_TABLE, id, data);
  },

  deleteById(id: number): number {
    return deleteById(ISSUES_TABLE, id);
  },

  exists(id: number): boolean {
    return exists(ISSUES_TABLE, { id });
  },

  addAttachment(data: Omit<IssueAttachmentRow, "id" | "uploaded_at">): number {
    return insertRow(ATTACHMENTS_TABLE, data);
  },

  findAttachments(issueId: number): IssueAttachmentRow[] {
    return findMany<IssueAttachmentRow>(ATTACHMENTS_TABLE, {
      where: { issue_id: issueId },
      orderBy: { column: "uploaded_at", direction: "ASC" },
    });
  },
};
