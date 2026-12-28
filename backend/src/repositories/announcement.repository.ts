import {
  deleteById,
  findMany,
  findOne,
  insertRow,
} from "../db/queryHelpers";
import type { AnnouncementRow } from "../db/types";

const TABLE = "announcements";

export const announcementRepository = {
  create(data: Omit<AnnouncementRow, "id" | "created_at">): number {
    return insertRow(TABLE, data);
  },

  findById(id: number): AnnouncementRow | undefined {
    return findOne<AnnouncementRow>(TABLE, { id });
  },

  findAll(): AnnouncementRow[] {
    return findMany<AnnouncementRow>(TABLE, {
      orderBy: { column: "created_at", direction: "DESC" },
    });
  },

  deleteById(id: number): number {
    return deleteById(TABLE, id);
  },
};
