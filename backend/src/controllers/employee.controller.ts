import type { Request, Response } from "express";

import { employeeService } from "../services/employee.service";
import { sendSuccess } from "../utils/apiResponse";
import { asyncHandler } from "../utils/asyncHandler";
import type {
  CreateEmployeeInput,
  ListEmployeesQuery,
  UpdateEmployeeInput,
  UpdateEmployeeStatusInput,
  UpdateMyProfileInput,
} from "../validators/employee.validator";

export const employeeController = {
  create: asyncHandler(async (req: Request, res: Response) => {
    const result = await employeeService.createEmployee(
      req.body as CreateEmployeeInput
    );
    sendSuccess(res, result, "Employee account created successfully.", 201);
  }),

  list: asyncHandler(async (req: Request, res: Response) => {
    const result = employeeService.listEmployees(
      req.query as unknown as ListEmployeesQuery
    );
    sendSuccess(res, result, "Employees retrieved successfully.");
  }),

  getById: asyncHandler(async (req: Request, res: Response) => {
    const employee = employeeService.getEmployeeById(Number(req.params.id));
    sendSuccess(res, employee, "Employee retrieved successfully.");
  }),

  update: asyncHandler(async (req: Request, res: Response) => {
    const employee = employeeService.updateEmployee(
      Number(req.params.id),
      req.body as UpdateEmployeeInput
    );
    sendSuccess(res, employee, "Employee updated successfully.");
  }),

  updateStatus: asyncHandler(async (req: Request, res: Response) => {
    const { is_active } = req.body as UpdateEmployeeStatusInput;
    const employee = employeeService.updateEmployeeStatus(
      Number(req.params.id),
      is_active
    );
    sendSuccess(
      res,
      employee,
      is_active
        ? "Employee account activated successfully."
        : "Employee account deactivated successfully."
    );
  }),

  resetDevice: asyncHandler(async (req: Request, res: Response) => {
    const employee = employeeService.resetEmployeeDevice(Number(req.params.id));
    sendSuccess(
      res,
      employee,
      "Employee device reset successfully. They can bind a new device on next login."
    );
  }),

  uploadMyProfilePhoto: asyncHandler(async (req: Request, res: Response) => {
    const employee = employeeService.uploadProfilePhoto(req.user!.id, req.file);
    sendSuccess(res, employee, "Profile photo updated successfully.");
  }),

  deleteMyProfilePhoto: asyncHandler(async (req: Request, res: Response) => {
    const employee = employeeService.deleteProfilePhoto(req.user!.id);
    sendSuccess(res, employee, "Profile photo deleted successfully.");
  }),

  getMe: asyncHandler(async (req: Request, res: Response) => {
    const profile = employeeService.getMyProfile(req.user!.id);
    sendSuccess(res, profile, "Profile retrieved successfully.");
  }),

  updateMe: asyncHandler(async (req: Request, res: Response) => {
    const profile = employeeService.updateMyProfile(
      req.user!.id,
      req.body as UpdateMyProfileInput
    );
    sendSuccess(res, profile, "Profile updated successfully.");
  }),
};
