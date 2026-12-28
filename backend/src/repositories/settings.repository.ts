import { findMany, insertRow, updateById } from "../db/queryHelpers";
import type { OfficeSettingsRow } from "../db/types";

const TABLE = "office_settings";

export const settingsRepository = {
  getOfficeSettings(): OfficeSettingsRow | undefined {
    const rows = findMany<OfficeSettingsRow>(TABLE, {
      orderBy: { column: "id", direction: "ASC" },
      limit: 1,
    });
    return rows[0];
  },

  upsertOfficeSettings(data: Omit<OfficeSettingsRow, "id">): number {
    const current = this.getOfficeSettings();
    if (!current) {
      return insertRow(TABLE, data);
    }
    updateById(TABLE, current.id, data);
    return current.id;
  },
};
