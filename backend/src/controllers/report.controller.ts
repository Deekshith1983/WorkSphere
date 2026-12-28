import type { Request, Response } from "express";

import { reportService } from "../services/report.service";
import { sendSuccess } from "../utils/apiResponse";
import { asyncHandler } from "../utils/asyncHandler";
import type {
  AttendanceReportQuery,
  BaseReportQuery,
  IssueReportQuery,
  TaskReportQuery,
} from "../validators/report.validator";

export const reportController = {
  dashboardOverview: asyncHandler(async (_req: Request, res: Response) => {
    sendSuccess(
      res,
      reportService.getDashboardOverview(),
      "Dashboard overview retrieved successfully."
    );
  }),

  dashboardAttendanceSummary: asyncHandler(async (_req: Request, res: Response) => {
    sendSuccess(
      res,
      reportService.getTodayAttendanceSummary(),
      "Today's attendance summary retrieved successfully."
    );
  }),

  dashboardTaskSummary: asyncHandler(async (req: Request, res: Response) => {
    sendSuccess(
      res,
      reportService.getTaskSummary(req.query as unknown as BaseReportQuery),
      "Task summary retrieved successfully."
    );
  }),

  employeesReport: asyncHandler(async (req: Request, res: Response) => {
    sendSuccess(
      res,
      reportService.getEmployeePerformanceList(
        req.query as unknown as BaseReportQuery
      ),
      "Employee performance report retrieved successfully."
    );
  }),

  employeeReportById: asyncHandler(async (req: Request, res: Response) => {
    sendSuccess(
      res,
      reportService.getEmployeePerformanceById(
        Number(req.params.id),
        req.query as unknown as BaseReportQuery
      ),
      "Employee performance retrieved successfully."
    );
  }),

  tasksReport: asyncHandler(async (req: Request, res: Response) => {
    sendSuccess(
      res,
      reportService.getTaskReport(req.query as unknown as TaskReportQuery),
      "Task report retrieved successfully."
    );
  }),

  attendanceReport: asyncHandler(async (req: Request, res: Response) => {
    sendSuccess(
      res,
      reportService.getAttendanceReport(
        req.query as unknown as AttendanceReportQuery
      ),
      "Attendance report retrieved successfully."
    );
  }),

  issuesReport: asyncHandler(async (req: Request, res: Response) => {
    sendSuccess(
      res,
      reportService.getIssueReport(req.query as unknown as IssueReportQuery),
      "Issue report retrieved successfully."
    );
  }),
};
