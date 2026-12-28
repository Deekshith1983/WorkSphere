import fs from "fs";

import { env } from "../config/env";
import type { AttendanceRow } from "../db/types";
import {
  attendanceRepository,
  settingsRepository,
  userRepository,
} from "../repositories";
import { AppError } from "../utils/appError";
import type { SafeUser } from "../utils/auth";
import {
  calculateDistanceMeters,
  getLocalDateAndTime,
  timeStringToSeconds,
} from "../utils/geo";
import type {
  AttendanceActionInput,
  ListAttendanceQuery,
  MyAttendanceQuery,
} from "../validators/attendance.validator";
import { notificationService } from "./notification.service";

export type DailyAttendanceStatus =
  | "Present"
  | "Incomplete"
  | "Absent"
  | "Upcoming";

export interface AllowedSite {
  source: "task" | "office";
  task_id: number | null;
  label: string;
  latitude: number;
  longitude: number;
  radius_m: number;
}

export interface AttendanceResponse extends Omit<AttendanceRow, "is_late"> {
  is_late: boolean;
  status: DailyAttendanceStatus;
  working_hours: number | null;
  check_in_selfie_url: string | null;
  check_out_selfie_url: string | null;
}

function todayLocal(now = new Date()): { dateStr: string; timeStr: string } {
  return getLocalDateAndTime(now, env.OFFICE_TIMEZONE);
}

function calculateWorkingHours(row: AttendanceRow): number | null {
  if (!row.check_in_time || !row.check_out_time) return null;
  const startMs = new Date(row.check_in_time).getTime();
  const endMs = new Date(row.check_out_time).getTime();
  if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs < startMs) {
    return null;
  }
  return Math.round(((endMs - startMs) / 3_600_000) * 100) / 100;
}

function computeDailyStatus(
  userId: number,
  dateStr: string,
  row?: AttendanceRow,
  todayStr = todayLocal().dateStr
): DailyAttendanceStatus {
  if (row?.check_in_time && row?.check_out_time) return "Present";
  if (row?.check_in_time && !row?.check_out_time) return "Incomplete";
  if (dateStr > todayStr) return "Upcoming";

  const activeTasks = attendanceRepository.findActiveTasksForDate(userId, dateStr);
  return activeTasks.length > 0 ? "Absent" : "Upcoming";
}

function formatAttendance(row: AttendanceRow): AttendanceResponse {
  return {
    ...row,
    is_late: row.is_late === 1,
    status: computeDailyStatus(row.user_id, row.date, row),
    working_hours: calculateWorkingHours(row),
    check_in_selfie_url: row.check_in_selfie_path
      ? `/api/v1/files/attendance-checkin/${row.id}`
      : null,
    check_out_selfie_url: row.check_out_selfie_path
      ? `/api/v1/files/attendance-checkout/${row.id}`
      : null,
  };
}

function getAllowedSites(userId: number, dateStr: string): AllowedSite[] {
  const activeTasks = attendanceRepository.findActiveTasksForDate(userId, dateStr);
  const office = settingsRepository.getOfficeSettings();
  const defaultRadius = office?.radius_m ?? 100;

  const taskSites: AllowedSite[] = activeTasks
    .filter((t) => t.latitude !== null && t.longitude !== null)
    .map((t) => ({
      source: "task" as const,
      task_id: t.id,
      label: t.title,
      latitude: t.latitude!,
      longitude: t.longitude!,
      radius_m: t.radius_m ?? defaultRadius,
    }));

  // Scenario A: active task(s) with location
  if (taskSites.length > 0) {
    return taskSites;
  }

  // Scenario B: fallback to office location
  if (office) {
    return [
      {
        source: "office",
        task_id: null,
        label: "Office",
        latitude: office.latitude,
        longitude: office.longitude,
        radius_m: office.radius_m,
      },
    ];
  }

  return [];
}

function verifyDevice(userId: number, incomingDeviceId: string): void {
  const user = userRepository.findById(userId);
  if (!user) {
    throw AppError.notFound("Employee not found.", "EMPLOYEE_NOT_FOUND");
  }
  if (!user.device_id || user.device_id !== incomingDeviceId.trim()) {
    throw AppError.forbidden(
      "Attendance must be marked from your registered device.",
      "DEVICE_MISMATCH"
    );
  }
}

function verifyLocationWithinAllowedSites(
  userId: number,
  dateStr: string,
  latitude: number,
  longitude: number
): { site: AllowedSite; distanceM: number } {
  const sites = getAllowedSites(userId, dateStr);
  if (sites.length === 0) {
    throw AppError.badRequest(
      "No active task location or office location is configured for attendance.",
      "LOCATION_NOT_CONFIGURED"
    );
  }

  let closestSite = sites[0];
  let closestDistance = Infinity;

  for (const site of sites) {
    const distance = calculateDistanceMeters(
      latitude,
      longitude,
      site.latitude,
      site.longitude
    );
    if (distance < closestDistance) {
      closestDistance = distance;
      closestSite = site;
    }
    if (distance <= site.radius_m) {
      return { site, distanceM: distance };
    }
  }

  throw new AppError(
    403,
    "OUTSIDE_GEOFENCE",
    `You are ${Math.round(closestDistance)}m from ${closestSite.label}, outside the allowed ${closestSite.radius_m}m radius.`,
    {
      distance_m: closestDistance,
      allowed_radius_m: closestSite.radius_m,
      site_label: closestSite.label,
    }
  );
}

function cleanupFile(file?: Express.Multer.File): void {
  if (file?.path) {
    fs.rmSync(file.path, { force: true });
  }
}

export const attendanceService = {
  checkIn(
    employeeId: number,
    input: AttendanceActionInput,
    file?: Express.Multer.File
  ): AttendanceResponse & { matched_site: AllowedSite; distance_m: number } {
    try {
      if (!file) {
        throw AppError.badRequest(
          "A live check-in selfie is required.",
          "SELFIE_REQUIRED"
        );
      }

      if (!input.location_enabled) {
        throw AppError.badRequest(
          "Current location must be enabled to record attendance.",
          "LOCATION_DISABLED"
        );
      }

      verifyDevice(employeeId, input.device_id);

      const now = new Date();
      const { dateStr, timeStr } = todayLocal(now);

      const existing = attendanceRepository.findByUserAndDate(employeeId, dateStr);
      if (existing?.check_in_time) {
        throw AppError.conflict(
          "You have already checked in today.",
          "ALREADY_CHECKED_IN"
        );
      }

      const { site, distanceM } = verifyLocationWithinAllowedSites(
        employeeId,
        dateStr,
        input.latitude,
        input.longitude
      );

      // Compute late status against office_settings.start_time in office timezone
      const office = settingsRepository.getOfficeSettings();
      const isLate = office
        ? timeStringToSeconds(timeStr) > timeStringToSeconds(office.start_time)
        : false;

      const relativePath = `attendance/${file.filename}`;
      const recordId = existing
        ? (attendanceRepository.updateById(existing.id, {
            is_late: isLate ? 1 : 0,
            check_in_time: now.toISOString(),
            check_in_latitude: input.latitude,
            check_in_longitude: input.longitude,
            check_in_selfie_path: relativePath,
          }),
          existing.id)
        : attendanceRepository.create({
            user_id: employeeId,
            date: dateStr,
            is_late: isLate ? 1 : 0,
            check_in_time: now.toISOString(),
            check_in_latitude: input.latitude,
            check_in_longitude: input.longitude,
            check_in_selfie_path: relativePath,
          });

      const created = formatAttendance(attendanceRepository.findById(recordId)!);

      notificationService.dispatchSafely(
        notificationService.notifyUser(employeeId, {
          type: isLate ? "attendance_late" : "attendance_checked_in",
          title: isLate ? "Late Check-in Recorded" : "Checked In",
          body: isLate
            ? `Check-in recorded at ${timeStr} (Late) at ${site.label}.`
            : `Check-in recorded at ${timeStr} at ${site.label}.`,
          relatedId: created.id,
        })
      );

      if (isLate) {
        notificationService.dispatchSafely(
          notificationService.notifyAdmins({
            type: "attendance_late",
            title: "Late Attendance",
            body: `Employee #${employeeId} checked in late at ${timeStr}.`,
            relatedId: created.id,
          })
        );
      }

      return { ...created, matched_site: site, distance_m: distanceM };
    } catch (error) {
      cleanupFile(file);
      throw error;
    }
  },

  checkOut(
    employeeId: number,
    input: AttendanceActionInput,
    file?: Express.Multer.File
  ): AttendanceResponse & { matched_site: AllowedSite; distance_m: number } {
    try {
      if (!file) {
        throw AppError.badRequest(
          "A live check-out selfie is required.",
          "SELFIE_REQUIRED"
        );
      }

      if (!input.location_enabled) {
        throw AppError.badRequest(
          "Current location must be enabled to record attendance.",
          "LOCATION_DISABLED"
        );
      }

      verifyDevice(employeeId, input.device_id);

      const now = new Date();
      const { dateStr, timeStr } = todayLocal(now);

      const existing = attendanceRepository.findByUserAndDate(employeeId, dateStr);
      if (!existing || !existing.check_in_time) {
        throw AppError.conflict(
          "You must check in before checking out.",
          "NOT_CHECKED_IN"
        );
      }

      if (existing.check_out_time) {
        throw AppError.conflict(
          "You have already checked out today.",
          "ALREADY_CHECKED_OUT"
        );
      }

      const { site, distanceM } = verifyLocationWithinAllowedSites(
        employeeId,
        dateStr,
        input.latitude,
        input.longitude
      );

      const relativePath = `attendance/${file.filename}`;
      attendanceRepository.updateById(existing.id, {
        check_out_time: now.toISOString(),
        check_out_latitude: input.latitude,
        check_out_longitude: input.longitude,
        check_out_selfie_path: relativePath,
      });

      const updated = formatAttendance(attendanceRepository.findById(existing.id)!);

      notificationService.dispatchSafely(
        notificationService.notifyUser(employeeId, {
          type: "attendance_checked_out",
          title: "Checked Out",
          body: `Check-out recorded at ${timeStr}. Working hours: ${updated.working_hours ?? 0}h.`,
          relatedId: updated.id,
        })
      );

      return { ...updated, matched_site: site, distance_m: distanceM };
    } catch (error) {
      cleanupFile(file);
      throw error;
    }
  },

  getToday(employeeId: number) {
    const { dateStr } = todayLocal();
    const record = attendanceRepository.findByUserAndDate(employeeId, dateStr);
    const activeTasks = attendanceRepository.findActiveTasksForDate(
      employeeId,
      dateStr
    );
    const allowedSites = getAllowedSites(employeeId, dateStr);
    const status = computeDailyStatus(employeeId, dateStr, record, dateStr);

    return {
      date: dateStr,
      attendance_required: activeTasks.length > 0,
      status,
      record: record ? formatAttendance(record) : null,
      allowed_sites: allowedSites,
    };
  },

  listMyAttendance(employeeId: number, query: MyAttendanceQuery) {
    const { items, total } = attendanceRepository.findFiltered({
      userId: employeeId,
      fromDate: query.from_date,
      toDate: query.to_date,
      page: query.page,
      limit: query.limit,
    });

    return {
      items: items.map(formatAttendance),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        total_pages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  },

  listAdminAttendance(query: ListAttendanceQuery) {
    const targetDate = query.date ?? todayLocal().dateStr;

    // When filtering by Absent or Upcoming for a specific date, synthesize rows
    // across active employees who have no check-in row for that date.
    if (query.status === "Absent" || query.status === "Upcoming") {
      const employees = query.user_id
        ? [userRepository.findById(query.user_id)].filter(
            (u): u is NonNullable<typeof u> => Boolean(u && u.role === "employee")
          )
        : userRepository.findAll({ role: "employee", is_active: 1 });

      const todayStr = todayLocal().dateStr;
      const synthesized: Array<{
        user_id: number;
        employee_name: string;
        date: string;
        status: DailyAttendanceStatus;
        record: AttendanceResponse | null;
      }> = [];

      for (const emp of employees) {
        const rec = attendanceRepository.findByUserAndDate(emp.id, targetDate);
        const status = computeDailyStatus(emp.id, targetDate, rec, todayStr);
        if (status === query.status) {
          synthesized.push({
            user_id: emp.id,
            employee_name: emp.name,
            date: targetDate,
            status,
            record: rec ? formatAttendance(rec) : null,
          });
        }
      }

      const start = (query.page - 1) * query.limit;
      const paged = synthesized.slice(start, start + query.limit);
      return {
        items: paged,
        pagination: {
          page: query.page,
          limit: query.limit,
          total: synthesized.length,
          total_pages: Math.max(1, Math.ceil(synthesized.length / query.limit)),
        },
      };
    }

    const { items, total } = attendanceRepository.findFiltered({
      userId: query.user_id,
      date: query.date,
      fromDate: query.from_date,
      toDate: query.to_date,
      isLate: query.is_late,
      page: query.page,
      limit: query.limit,
    });

    let formatted = items.map(formatAttendance);
    if (query.status) {
      formatted = formatted.filter((r) => r.status === query.status);
    }

    return {
      items: formatted,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        total_pages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  },

  getAttendanceById(id: number, user: SafeUser): AttendanceResponse {
    const row = attendanceRepository.findById(id);
    if (!row) {
      throw AppError.notFound("Attendance record not found.", "ATTENDANCE_NOT_FOUND");
    }
    if (user.role !== "admin" && row.user_id !== user.id) {
      throw AppError.forbidden("You do not have permission to view this attendance record.");
    }
    return formatAttendance(row);
  },

  getEmployeeAttendanceHistory(employeeId: number, query: MyAttendanceQuery) {
    const emp = userRepository.findById(employeeId);
    if (!emp || emp.role !== "employee") {
      throw AppError.notFound("Employee not found.", "EMPLOYEE_NOT_FOUND");
    }
    return this.listMyAttendance(employeeId, query);
  },
};
