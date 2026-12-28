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
import type {
  TaskAttachmentRow,
  TaskRow,
  TaskStatus,
  TaskUpdateRow,
} from "../db/types";

const TASKS_TABLE = "tasks";
const UPDATES_TABLE = "task_updates";
const ATTACHMENTS_TABLE = "task_attachments";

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

  findById(id: number): TaskRow | undefined {
    return findOne<TaskRow>(TASKS_TABLE, { id });
  },

  findAll(filters: WhereClause = {}): TaskRow[] {
    return findMany<TaskRow>(TASKS_TABLE, {
      where: filters,
      orderBy: { column: "due_at", direction: "ASC" },
    });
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

  addAttachment(data: Omit<TaskAttachmentRow, "id" | "uploaded_at">): number {
    return insertRow(ATTACHMENTS_TABLE, data);
  },

  findAttachments(taskId: number): TaskAttachmentRow[] {
    return findMany<TaskAttachmentRow>(ATTACHMENTS_TABLE, {
      where: { task_id: taskId },
      orderBy: { column: "uploaded_at", direction: "ASC" },
    });
  },
};
