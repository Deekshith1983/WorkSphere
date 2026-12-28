import { mapSqliteError, recordNotFoundError } from "../db/errors";
import {
  deleteById,
  exists,
  findMany,
  findOne,
  insertRow,
  updateById,
  type WhereClause,
} from "../db/queryHelpers";
import { getStatement } from "../db/statements";
import { runInTransaction } from "../db/transaction";
import type {
  IssueAttachmentRow,
  IssueRow,
  IssueStatus,
  TaskRow,
} from "../db/types";

const ISSUES_TABLE = "issues";
const ATTACHMENTS_TABLE = "issue_attachments";
const TASKS_TABLE = "tasks";
const TASK_UPDATES_TABLE = "task_updates";

export interface IssueListFilter {
  reportedBy?: number;
  assignedTo?: number;
  status?: IssueStatus;
  fromDate?: string;
  toDate?: string;
  search?: string;
  page: number;
  limit: number;
}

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
    note: string | null = "Task approved; linked issue completed"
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
      const issueChanged = updateById(ISSUES_TABLE, issueId, { status: "completed" });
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

  findFiltered(filter: IssueListFilter): { items: IssueRow[]; total: number } {
    const conditions: string[] = [];
    const params: Array<string | number> = [];

    if (typeof filter.reportedBy === "number") {
      conditions.push("reported_by = ?");
      params.push(filter.reportedBy);
    }

    if (typeof filter.assignedTo === "number") {
      conditions.push("assigned_to = ?");
      params.push(filter.assignedTo);
    }

    if (filter.status) {
      conditions.push("status = ?");
      params.push(filter.status);
    }

    if (filter.fromDate) {
      conditions.push("date(created_at) >= date(?)");
      params.push(filter.fromDate);
    }

    if (filter.toDate) {
      conditions.push("date(created_at) <= date(?)");
      params.push(filter.toDate);
    }

    if (filter.search) {
      const pattern = `%${filter.search}%`;
      conditions.push("(title LIKE ? OR description LIKE ?)");
      params.push(pattern, pattern);
    }

    const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    const offset = (filter.page - 1) * filter.limit;

    try {
      const countRow = getStatement(
        `SELECT COUNT(*) AS total FROM ${ISSUES_TABLE} ${whereSql}`
      ).get(...params) as { total: number };

      const items = getStatement(
        `SELECT * FROM ${ISSUES_TABLE} ${whereSql} ORDER BY datetime(created_at) DESC, id DESC LIMIT ? OFFSET ?`
      ).all(...params, filter.limit, offset) as IssueRow[];

      return { items, total: countRow.total };
    } catch (error) {
      throw mapSqliteError(error);
    }
  },

  /**
   * Issues directly assigned to the employee that have NOT been converted into
   * a formal task (so unified My Tasks never duplicates work items).
   */
  findDirectAssignedForEmployee(employeeId: number): IssueRow[] {
    try {
      return getStatement(
        `SELECT i.* FROM ${ISSUES_TABLE} i
         WHERE i.assigned_to = ?
           AND NOT EXISTS (SELECT 1 FROM ${TASKS_TABLE} t WHERE t.issue_id = i.id)
         ORDER BY datetime(COALESCE(i.due_at, i.created_at)) ASC, i.id DESC`
      ).all(employeeId) as IssueRow[];
    } catch (error) {
      throw mapSqliteError(error);
    }
  },

  findLinkedTask(issueId: number): TaskRow | undefined {
    return findOne<TaskRow>(TASKS_TABLE, { issue_id: issueId });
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

  findAttachmentById(id: number): IssueAttachmentRow | undefined {
    return findOne<IssueAttachmentRow>(ATTACHMENTS_TABLE, { id });
  },

  findAttachments(issueId: number): IssueAttachmentRow[] {
    return findMany<IssueAttachmentRow>(ATTACHMENTS_TABLE, {
      where: { issue_id: issueId },
      orderBy: { column: "uploaded_at", direction: "ASC" },
    });
  },
};
