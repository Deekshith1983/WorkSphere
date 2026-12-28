import type { Request, Response } from "express";

import { attendanceService } from "../services/attendance.service";
import { sendSuccess } from "../utils/apiResponse";
import { asyncHandler } from "../utils/asyncHandler";
import type {
  AttendanceActionInput,
  ListAttendanceQuery,
  MyAttendanceQuery,
} from "../validators/attendance.validator";

export const attendanceController = {
  checkIn: asyncHandler(async (req: Request, res: Response) => {
    const result = attendanceService.checkIn(
      req.user!.id,
      req.body as AttendanceActionInput,
      req.file
    );
    sendSuccess(res, result, "Check-in recorded successfully.", 201);
  }),

  checkOut: asyncHandler(async (req: Request, res: Response) => {
    const result = attendanceService.checkOut(
      req.user!.id,
      req.body as AttendanceActionInput,
      req.file
    );
    sendSuccess(res, result, "Check-out recorded successfully.");
  }),

  today: asyncHandler(async (req: Request, res: Response) => {
    const result = attendanceService.getToday(req.user!.id);
    sendSuccess(res, result, "Today's attendance status retrieved.");
  }),

  myAttendance: asyncHandler(async (req: Request, res: Response) => {
    const result = attendanceService.listMyAttendance(
      req.user!.id,
      req.query as unknown as MyAttendanceQuery
    );
    sendSuccess(res, result, "Attendance history retrieved successfully.");
  }),

  list: asyncHandler(async (req: Request, res: Response) => {
    const result = attendanceService.listAdminAttendance(
      req.query as unknown as ListAttendanceQuery
    );
    sendSuccess(res, result, "Attendance records retrieved successfully.");
  }),

  getById: asyncHandler(async (req: Request, res: Response) => {
    const result = attendanceService.getAttendanceById(
      Number(req.params.id),
      req.user!
    );
    sendSuccess(res, result, "Attendance details retrieved successfully.");
  }),

  employeeHistory: asyncHandler(async (req: Request, res: Response) => {
    const result = attendanceService.getEmployeeAttendanceHistory(
      Number(req.params.id),
      req.query as unknown as MyAttendanceQuery
    );
    sendSuccess(res, result, "Employee attendance history retrieved.");
  }),
};
