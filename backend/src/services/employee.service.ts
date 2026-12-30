import crypto from "crypto";
import fs from "fs";
import path from "path";

import { env } from "../config/env";
import type { UserRow } from "../db/types";
import { notificationRepository, userRepository } from "../repositories";
import { emailService } from "./email.service";
import { AppError } from "../utils/appError";
import { getInitials, hashPassword } from "../utils/auth";
import type {
  CreateEmployeeInput,
  ListEmployeesQuery,
  UpdateEmployeeInput,
  UpdateMyProfileInput,
} from "../validators/employee.validator";

export interface PublicEmployee {
  id: number;
  employee_code: string | null;
  name: string;
  initials: string;
  email: string;
  phone: string | null;
  role: "employee" | "admin";
  designation: string | null;
  is_active: boolean;
  has_device_registered: boolean;
  profile_photo_url: string | null;
  must_change_password: boolean;
}

function toPublicEmployee(user: UserRow): PublicEmployee {
  return {
    id: user.id,
    employee_code: user.employee_code,
    name: user.name,
    initials: getInitials(user.name),
    email: user.email,
    phone: user.phone,
    role: user.role,
    designation: user.designation,
    is_active: user.is_active === 1,
    has_device_registered: Boolean(user.device_id),
    profile_photo_url: user.profile_photo_path
      ? `/api/v1/files/profile-photo/${user.id}`
      : null,
    must_change_password: user.must_change_password === 1,
  };
}

function generateTemporaryPassword(): string {
  // 12-char alphanumeric temporary password for initial employee onboarding
  return crypto.randomBytes(9).toString("base64url");
}

function getEmployeeOrThrow(id: number): UserRow {
  const user = userRepository.findById(id);
  if (!user || user.role !== "employee") {
    throw AppError.notFound("Employee not found.", "EMPLOYEE_NOT_FOUND");
  }
  return user;
}

export const employeeService = {
  async createEmployee(input: CreateEmployeeInput): Promise<{
    employee: PublicEmployee;
    temporary_password: string;
    temporary_password_expires_at: string;
    credentials_email_sent: boolean;
    password_change_notice: string;
  }> {
    if (userRepository.existsByEmail(input.email)) {
      throw AppError.conflict(
        "An account with this email already exists.",
        "EMAIL_ALREADY_EXISTS"
      );
    }

    if (userRepository.existsByEmployeeCode(input.employee_code)) {
      throw AppError.conflict(
        "An employee with this employee code already exists.",
        "EMPLOYEE_CODE_EXISTS"
      );
    }

    const tempPassword = input.password ?? generateTemporaryPassword();
    const passwordHash = await hashPassword(tempPassword);
    const expiresAt = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString();

    const id = userRepository.create({
      employee_code: input.employee_code,
      name: input.name,
      email: input.email,
      phone: input.phone ?? null,
      password_hash: passwordHash,
      role: "employee",
      designation: input.designation ?? null,
      device_id: null,
      profile_photo_path: null,
      must_change_password: 1,
      temp_password_expires_at: expiresAt,
    });

    const created = userRepository.findById(id)!;

    let credentialsEmailSent = false;
    try {
      const emailResult = await emailService.sendEmployeeCredentialsEmail({
        to: created.email,
        name: created.name,
        employeeCode: created.employee_code ?? input.employee_code,
        designation: created.designation,
        temporaryPassword: tempPassword,
        expiresAt,
      });
      credentialsEmailSent = emailResult.sent;
    } catch (error) {
      // Never fail employee creation if SMTP delivery fails
      console.error("Failed to send employee credentials email:", error);
    }

    return {
      employee: toPublicEmployee(created),
      temporary_password: tempPassword,
      temporary_password_expires_at: expiresAt,
      credentials_email_sent: credentialsEmailSent,
      password_change_notice:
        "This temporary password expires in 2 days. The employee must change it on their first login.",
    };
  },

  listEmployees(query: ListEmployeesQuery): {
    items: PublicEmployee[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      total_pages: number;
    };
  } {
    const { items, total } = userRepository.findEmployeesPaginated({
      search: query.search,
      designation: query.designation,
      isActive: query.is_active,
      sortBy: query.sort_by,
      sortOrder: query.sort_order,
      page: query.page,
      limit: query.limit,
    });

    return {
      items: items.map(toPublicEmployee),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        total_pages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  },

  getEmployeeById(id: number): PublicEmployee {
    return toPublicEmployee(getEmployeeOrThrow(id));
  },

  updateEmployee(id: number, input: UpdateEmployeeInput): PublicEmployee {
    const existing = getEmployeeOrThrow(id);

    if (input.email && input.email !== existing.email) {
      if (userRepository.existsByEmail(input.email)) {
        throw AppError.conflict(
          "An account with this email already exists.",
          "EMAIL_ALREADY_EXISTS"
        );
      }
    }

    if (input.employee_code && input.employee_code !== existing.employee_code) {
      if (userRepository.existsByEmployeeCode(input.employee_code)) {
        throw AppError.conflict(
          "An employee with this employee code already exists.",
          "EMPLOYEE_CODE_EXISTS"
        );
      }
    }

    userRepository.updateById(id, input);
    return toPublicEmployee(userRepository.findById(id)!);
  },

  updateEmployeeStatus(id: number, isActive: boolean): PublicEmployee {
    getEmployeeOrThrow(id);
    userRepository.updateById(id, { is_active: isActive ? 1 : 0 });
    return toPublicEmployee(userRepository.findById(id)!);
  },

  resetEmployeeDevice(id: number): PublicEmployee {
    getEmployeeOrThrow(id);
    userRepository.updateById(id, { device_id: null });
    notificationRepository.deleteAllDeviceTokensForUser(id);
    return toPublicEmployee(userRepository.findById(id)!);
  },

  uploadProfilePhoto(id: number, file?: Express.Multer.File): PublicEmployee {
    if (!file) {
      throw AppError.badRequest("Please upload a profile photo.", "PHOTO_REQUIRED");
    }

    const existing = userRepository.findById(id);
    if (!existing || existing.role !== "employee") {
      fs.rmSync(file.path, { force: true });
      throw AppError.notFound("Employee not found.", "EMPLOYEE_NOT_FOUND");
    }

    const oldPath = existing.profile_photo_path;
    const relativePath = `profiles/${file.filename}`;
    try {
      userRepository.updateById(id, { profile_photo_path: relativePath });
    } catch (error) {
      fs.rmSync(file.path, { force: true });
      throw error;
    }

    if (oldPath) {
      const uploadRoot = path.resolve(env.UPLOAD_DIR);
      const resolvedOld = path.resolve(uploadRoot, oldPath);
      if (resolvedOld.startsWith(uploadRoot + path.sep)) {
        fs.rmSync(resolvedOld, { force: true });
      }
    }

    return toPublicEmployee(userRepository.findById(id)!);
  },

  deleteProfilePhoto(id: number): PublicEmployee {
    const existing = getEmployeeOrThrow(id);
    const oldPath = existing.profile_photo_path;

    userRepository.updateById(id, { profile_photo_path: null });

    if (oldPath) {
      const uploadRoot = path.resolve(env.UPLOAD_DIR);
      const resolvedOld = path.resolve(uploadRoot, oldPath);
      if (resolvedOld.startsWith(uploadRoot + path.sep)) {
        fs.rmSync(resolvedOld, { force: true });
      }
    }

    return toPublicEmployee(userRepository.findById(id)!);
  },

  getMyProfile(userId: number): PublicEmployee {
    const user = userRepository.findById(userId);
    if (!user) {
      throw AppError.notFound("Employee profile not found.", "EMPLOYEE_NOT_FOUND");
    }
    return toPublicEmployee(user);
  },

  updateMyProfile(userId: number, input: UpdateMyProfileInput): PublicEmployee {
    const user = userRepository.findById(userId);
    if (!user) {
      throw AppError.notFound("Employee profile not found.", "EMPLOYEE_NOT_FOUND");
    }
    userRepository.updateById(userId, input);
    return toPublicEmployee(userRepository.findById(userId)!);
  },
};
