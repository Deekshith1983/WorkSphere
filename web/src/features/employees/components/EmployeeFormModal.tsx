import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { Alert } from "../../../components/feedback/Feedback";
import { Modal } from "../../../components/feedback/Modal";
import { PasswordInput, TextInput } from "../../../components/forms/FormControls";
import { Button } from "../../../components/ui/Button";
import { isApiError } from "../../../services/apiError";
import { useCreateEmployee, useUpdateEmployee } from "../hooks/useEmployees";
import {
  createEmployeeFormSchema,
  editEmployeeFormSchema,
  type CreateEmployeeFormValues,
  type EditEmployeeFormValues,
} from "../schemas/employee.schemas";
import type { CreateEmployeeResponse, Employee } from "../types/employee.types";

export interface AddEmployeeModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (result: CreateEmployeeResponse) => void;
}

export function AddEmployeeModal({
  open,
  onClose,
  onCreated,
}: AddEmployeeModalProps) {
  const createMutation = useCreateEmployee();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateEmployeeFormValues>({
    resolver: zodResolver(createEmployeeFormSchema),
    defaultValues: {
      employee_code: "",
      name: "",
      email: "",
      phone: "",
      designation: "",
      password: "",
    },
  });

  useEffect(() => {
    if (open) {
      reset();
    }
  }, [open, reset]);

  const onSubmit = async (values: CreateEmployeeFormValues) => {
    setServerError(null);
    try {
      const res = await createMutation.mutateAsync({
        employee_code: values.employee_code,
        name: values.name,
        email: values.email,
        phone: values.phone ? values.phone : null,
        designation: values.designation ? values.designation : null,
        ...(values.password ? { password: values.password } : {}),
      });
      onCreated(res.data);
      onClose();
    } catch (err) {
      setServerError(
        isApiError(err) ? err.message : "Unable to create employee account."
      );
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add Employee"
      description="Create an employee account and email their temporary WorkSphere app credentials."
      footer={
        <>
          <Button
            variant="outline"
            onClick={onClose}
            disabled={createMutation.isPending}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="add-employee-form"
            loading={createMutation.isPending}
          >
            Create Employee
          </Button>
        </>
      }
    >
      <form
        id="add-employee-form"
        onSubmit={handleSubmit(onSubmit)}
        style={{ display: "grid", gap: "var(--space-4)" }}
        noValidate
      >
        {serverError && <Alert tone="error">{serverError}</Alert>}

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--space-3)" }}>
          <TextInput
            label="Employee code"
            required
            placeholder="WS-1005"
            error={errors.employee_code?.message}
            {...register("employee_code")}
          />
          <TextInput
            label="Designation"
            placeholder="Field Technician"
            error={errors.designation?.message}
            {...register("designation")}
          />
        </div>

        <TextInput
          label="Full name"
          required
          placeholder="Arjun Mehta"
          error={errors.name?.message}
          {...register("name")}
        />

        <TextInput
          label="Email address"
          type="email"
          required
          placeholder="arjun@worksphere.io"
          helperText="App login credentials will be emailed to this address."
          error={errors.email?.message}
          {...register("email")}
        />

        <TextInput
          label="Phone number"
          placeholder="10-digit mobile number"
          maxLength={10}
          error={errors.phone?.message}
          {...register("phone")}
        />

        <PasswordInput
          label="Temporary password (optional)"
          placeholder="Leave blank to auto-generate"
          helperText="Employee will be required to change it on first login."
          error={errors.password?.message}
          {...register("password")}
        />
      </form>
    </Modal>
  );
}

export interface EditEmployeeModalProps {
  open: boolean;
  employee: Employee | null;
  onClose: () => void;
  onUpdated: () => void;
}

export function EditEmployeeModal({
  open,
  employee,
  onClose,
  onUpdated,
}: EditEmployeeModalProps) {
  const updateMutation = useUpdateEmployee(employee?.id ?? 0);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EditEmployeeFormValues>({
    resolver: zodResolver(editEmployeeFormSchema),
    defaultValues: {
      employee_code: employee?.employee_code ?? "",
      name: employee?.name ?? "",
      email: employee?.email ?? "",
      phone: employee?.phone ?? "",
      designation: employee?.designation ?? "",
    },
  });

  useEffect(() => {
    if (open && employee) {
      reset({
        employee_code: employee.employee_code ?? "",
        name: employee.name,
        email: employee.email,
        phone: employee.phone ?? "",
        designation: employee.designation ?? "",
      });
    }
  }, [open, employee, reset]);

  const onSubmit = async (values: EditEmployeeFormValues) => {
    if (!employee) return;
    setServerError(null);
    try {
      await updateMutation.mutateAsync({
        employee_code: values.employee_code,
        name: values.name,
        email: values.email,
        phone: values.phone ? values.phone : null,
        designation: values.designation ? values.designation : null,
      });
      onUpdated();
      onClose();
    } catch (err) {
      setServerError(
        isApiError(err) ? err.message : "Unable to update employee."
      );
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Edit Employee"
      description={employee ? `Updating ${employee.name}` : undefined}
      footer={
        <>
          <Button
            variant="outline"
            onClick={onClose}
            disabled={updateMutation.isPending}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="edit-employee-form"
            loading={updateMutation.isPending}
          >
            Save Changes
          </Button>
        </>
      }
    >
      <form
        id="edit-employee-form"
        onSubmit={handleSubmit(onSubmit)}
        style={{ display: "grid", gap: "var(--space-4)" }}
        noValidate
      >
        {serverError && <Alert tone="error">{serverError}</Alert>}

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--space-3)" }}>
          <TextInput
            label="Employee code"
            required
            error={errors.employee_code?.message}
            {...register("employee_code")}
          />
          <TextInput
            label="Designation"
            error={errors.designation?.message}
            {...register("designation")}
          />
        </div>

        <TextInput
          label="Full name"
          required
          error={errors.name?.message}
          {...register("name")}
        />

        <TextInput
          label="Email address"
          type="email"
          required
          error={errors.email?.message}
          {...register("email")}
        />

        <TextInput
          label="Phone number"
          placeholder="10-digit mobile number"
          maxLength={10}
          error={errors.phone?.message}
          {...register("phone")}
        />
      </form>
    </Modal>
  );
}
