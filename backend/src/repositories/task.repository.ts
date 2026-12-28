import { mapSqliteError, recordNotFoundError } from "../db/errors";
import {
  deleteById,
  exists,
  findMany,
  findOne,
  insertRow,
  updateById,
} from "../db/queryHelpers";
import { getStatement } from "../db/statements";
import { runInTransaction } from "../db/transaction";
import type {
  TaskAttachmentRow,
  TaskPriority,
  TaskRow,
  TaskStatus,
  TaskUpdateRow,
} from "../db/types";

const TASKS_TABLE = "tasks";
const UPDATES_TABLE = "task_updates";
const ATTACHMENTS_TABLE = "task_attachments";

export interface TaskListFilter {
  assignedTo?: number;
  priority?: TaskPriority;
  status?: TaskStatus;
  dueBefore?: string;
  dueAfter?: string;
  search?: string;
  overdue?: boolean;
  page: number;
  limit: number;
}

export const taskRepository = {
  create(data: Omit<TaskRow, "id" | "status"> & { status?: TaskStatus }): number {
    return insertRow(TASKS_TABLE, {
      ...data,
      status: data.status ?? "assigned",
    });
  },

  createWithInitialUpdate(
    data: Omit<TaskRow, "id" | "status"> & { status?: TaskStatus },
    actorUserId: number,
    note: string | null = "Task assigned"
  ): number {
    return runInTransaction(() => {
      const status = data.status ?? "assigned";
      const taskId = insertRow(TASKS_TABLE, { ...data, status });
      insertRow(UPDATES_TABLE, {
        task_id: taskId,
        user_id: actorUserId,
        status,
        note,
      });
      return taskId;
    });
  },

  reassignWithUpdate(
    taskId: number,
    newAssigneeId: number,
    actorUserId: number,
    note: string | null = "Task reassigned"
  ): void {
    runInTransaction(() => {
      const changed = updateById(TASKS_TABLE, taskId, {
        assigned_to: newAssigneeId,
        status: "assigned",
      });
      if (changed === 0) {
        throw recordNotFoundError("Task");
      }
      insertRow(UPDATES_TABLE, {
        task_id: taskId,
        user_id: actorUserId,
        status: "assigned",
        note,
      });
    });
  },

  transitionWithUpdate(
    taskId: number,
    newStatus: TaskStatus,
    actorUserId: number,
    note: string | null = null,
    extraTaskFields: Partial<Omit<TaskRow, "id" | "status">> = {}
  ): void {
    runInTransaction(() => {
      const changed = updateById(TASKS_TABLE, taskId, {
        ...extraTaskFields,
        status: newStatus,
      });
      if (changed === 0) {
        throw recordNotFoundError("Task");
      }
      insertRow(UPDATES_TABLE, {
        task_id: taskId,
        user_id: actorUserId,
        status: newStatus,
        note,
      });
    });
  },

  findById(id: number): TaskRow | undefined {
    return findOne<TaskRow>(TASKS_TABLE, { id });
  },

  findAll(): TaskRow[] {
    return findMany<TaskRow>(TASKS_TABLE, {
      orderBy: { column: "due_at", direction: "ASC" },
    });
  },

  findFiltered(filter: TaskListFilter): { items: TaskRow[]; total: number } {
    const conditions: string[] = [];
    const params: Array<string | number> = [];

    if (typeof filter.assignedTo === "number") {
      conditions.push("assigned_to = ?");
      params.push(filter.assignedTo);
    }

    if (filter.priority) {
      conditions.push("priority = ?");
      params.push(filter.priority);
    }

    if (filter.status) {
      conditions.push("status = ?");
      params.push(filter.status);
    }

    if (filter.dueBefore) {
      conditions.push("datetime(due_at) <= datetime(?)");
      params.push(filter.dueBefore);
    }

    if (filter.dueAfter) {
      conditions.push("datetime(due_at) >= datetime(?)");
      params.push(filter.dueAfter);
    }

    if (filter.search) {
      conditions.push("title LIKE ?");
      params.push(`%${filter.search}%`);
    }

    if (filter.overdue === true) {
      conditions.push(
        "status NOT IN ('submitted', 'approved') AND datetime(due_at) < datetime('now')"
      );
    } else if (filter.overdue === false) {
      conditions.push(
        "(status IN ('submitted', 'approved') OR datetime(due_at) >= datetime('now'))"
      );
    }

    const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    const offset = (filter.page - 1) * filter.limit;

    try {
      const countRow = getStatement(
        `SELECT COUNT(*) AS total FROM ${TASKS_TABLE} ${whereSql}`
      ).get(...params) as { total: number };

      const items = getStatement(
        `SELECT * FROM ${TASKS_TABLE} ${whereSql} ORDER BY datetime(due_at) ASC, id DESC LIMIT ? OFFSET ?`
      ).all(...params, filter.limit, offset) as TaskRow[];

      return { items, total: countRow.total };
    } catch (error) {
      throw mapSqliteError(error);
    }
  },

  updateById(id: number, data: Partial<Omit<TaskRow, "id">>): number {
    return updateById(TASKS_TABLE, id, data);
  },

  deleteById(id: number): number {
    return deleteById(TASKS_TABLE, id);
  },

  exists(id: number): boolean {
    return exists(TASKS_TABLE, { id });
  },

  addUpdate(data: Omit<TaskUpdateRow, "id" | "created_at">): number {
    return insertRow(UPDATES_TABLE, data);
  },

  findUpdates(taskId: number): TaskUpdateRow[] {
    return findMany<TaskUpdateRow>(UPDATES_TABLE, {
      where: { task_id: taskId },
      orderBy: { column: "created_at", direction: "ASC" },
    });
  },

  findLatestRejectionEvent(taskId: number): TaskUpdateRow | undefined {
    try {
      return getStatement(
        `SELECT * FROM ${UPDATES_TABLE}
         WHERE task_id = ?
           AND status IN ('rejection_requested', 'rejection_approved', 'rejection_denied')
         ORDER BY id DESC
         LIMIT 1`
      ).get(taskId) as TaskUpdateRow | undefined;
    } catch (error) {
      throw mapSqliteError(error);
    }
  },

  countApprovedRejectionsForMonth(employeeId: number, yearMonth: string): number {
    try {
      const row = getStatement(
        `SELECT COUNT(*) AS total FROM ${UPDATES_TABLE}
         WHERE user_id = ?
           AND status = 'rejection_approved'
           AND strftime('%Y-%m', created_at) = ?`
      ).get(employeeId, yearMonth) as { total: number };
      return row.total;
    } catch (error) {
      throw mapSqliteError(error);
    }
  },

  addAttachment(data: Omit<TaskAttachmentRow, "id" | "uploaded_at">): number {
    return insertRow(ATTACHMENTS_TABLE, data);
  },

  findAttachmentById(id: number): TaskAttachmentRow | undefined {
    return findOne<TaskAttachmentRow>(ATTACHMENTS_TABLE, { id });
  },

  findAttachments(taskId: number): TaskAttachmentRow[] {
    return findMany<TaskAttachmentRow>(ATTACHMENTS_TABLE, {
      where: { task_id: taskId },
      orderBy: { column: "uploaded_at", direction: "ASC" },
    });
  },
};
