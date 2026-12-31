import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { MapPin } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";

import { Alert } from "../../../components/feedback/Feedback";
import { Modal } from "../../../components/feedback/Modal";
import {
  DatePicker,
  Select,
  Textarea,
  TextInput,
} from "../../../components/forms/FormControls";
import { Button } from "../../../components/ui/Button";
import { isApiError } from "../../../services/apiError";
import { useEmployeesList } from "../../employees/hooks/useEmployees";
import { useAssignTask, useCreateTask, useUpdateTask } from "../hooks/useTasks";
import { taskFormSchema, type TaskFormValues } from "../schemas/task.schemas";
import type { TaskItem } from "../types/task.types";
import { MapPickerModal } from "./MapPickerModal";

function toLocalDatetimeInput(iso?: string | null): string {
  if (!iso) {
    const d = new Date(Date.now() + 24 * 60 * 60 * 1000);
    d.setMinutes(0, 0, 0);
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function todayDateStr(): string {
  return new Date().toISOString().slice(0, 10);
}

export interface TaskFormModalProps {
  open: boolean;
  task?: TaskItem | null;
  excludedEmployeeIds?: number[];
  defaultAssigneeId?: number;
  lockAssignee?: boolean;
  titleOverride?: string;
  onClose: () => void;
  onSaved: (message: string) => void;
}

export function TaskFormModal({
  open,
  task,
  excludedEmployeeIds = [],
  defaultAssigneeId,
  lockAssignee = false,
  titleOverride,
  onClose,
  onSaved,
}: TaskFormModalProps) {
  const isEdit = Boolean(task);
  const createMutation = useCreateTask();
  const updateMutation = useUpdateTask(task?.id ?? 0);
  const assignMutation = useAssignTask();

  const employeesQuery = useEmployeesList({
    is_active: "true",
    limit: 100,
    sort_by: "name",
    sort_order: "asc",
  });

  const [mapOpen, setMapOpen] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    control,
    formState: { errors },
  } = useForm<TaskFormValues>({
    resolver: zodResolver(taskFormSchema),
    defaultValues: {
      title: "",
      description: "",
      assigned_to: "",
      priority: "Medium",
      start_date: todayDateStr(),
      due_at: toLocalDatetimeInput(),
      latitude: 12.9784,
      longitude: 77.6408,
      radius_m: 250,
    },
  });

  useEffect(() => {
    if (!open) return;
    if (task) {
      reset({
        title: task.title,
        description: task.description ?? "",
        assigned_to:
          task.assigned_to && !excludedEmployeeIds.includes(task.assigned_to)
            ? String(task.assigned_to)
            : "",
        priority: task.priority,
        start_date: task.start_date,
        due_at: toLocalDatetimeInput(task.due_at),
        latitude: task.latitude ?? 12.9784,
        longitude: task.longitude ?? 77.6408,
        radius_m: task.radius_m ?? 250,
      });
    } else {
      reset({
        title: "",
        description: "",
        assigned_to: defaultAssigneeId ? String(defaultAssigneeId) : "",
        priority: "Medium",
        start_date: todayDateStr(),
        due_at: toLocalDatetimeInput(),
        latitude: 12.9784,
        longitude: 77.6408,
        radius_m: 250,
      });
    }
  }, [open, task, reset, defaultAssigneeId, excludedEmployeeIds]);

  const lat = useWatch({ control, name: "latitude" });
  const lng = useWatch({ control, name: "longitude" });
  const radius = useWatch({ control, name: "radius_m" });
  const priority = useWatch({ control, name: "priority" });

  const employeeOptions = (employeesQuery.data?.data.items ?? []).map((emp) => {
    const isExcluded = excludedEmployeeIds.includes(emp.id);
    return {
      value: String(emp.id),
      label: `${emp.name} (${emp.employee_code ?? `#${emp.id}`})${
        isExcluded ? " — Rejection approved" : ""
      }`,
      disabled: isExcluded,
    };
  });

  const submitting =
    createMutation.isPending ||
    updateMutation.isPending ||
    assignMutation.isPending;

  const onSubmit = async (values: TaskFormValues) => {
    setServerError(null);
    const dueIso = new Date(values.due_at).toISOString();
    const assignedId = Number(values.assigned_to);

    if (excludedEmployeeIds.includes(assignedId)) {
      setServerError(
        "Cannot reassign to the employee whose rejection request was approved."
      );
      return;
    }

    try {
      if (isEdit && task) {
        await updateMutation.mutateAsync({
          title: values.title,
          description: values.description || null,
          priority: values.priority,
          start_date: values.start_date,
          due_at: dueIso,
          latitude: values.latitude,
          longitude: values.longitude,
          radius_m: values.radius_m,
        });

        if (assignedId !== task.assigned_to) {
          await assignMutation.mutateAsync({
            id: task.id,
            assignedTo: assignedId,
          });
        }
        onSaved("Task updated successfully.");
      } else {
        await createMutation.mutateAsync({
          title: values.title,
          description: values.description || null,
          assigned_to: assignedId,
          priority: values.priority,
          start_date: values.start_date,
          due_at: dueIso,
          latitude: values.latitude,
          longitude: values.longitude,
          radius_m: values.radius_m,
        });
        onSaved("Task created and assigned successfully.");
      }
      onClose();
    } catch (err) {
      setServerError(
        isApiError(err) ? err.message : "Unable to save task right now."
      );
    }
  };

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title={titleOverride ?? (isEdit ? "Edit Task" : "Create Task")}
        description={
          isEdit
            ? "Update task schedule, priority, location, or assignee."
            : "Assign a new task with a verified site location and attendance radius."
        }
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" form="task-form" loading={submitting}>
              {isEdit ? "Save Changes" : "Create Task"}
            </Button>
          </>
        }
      >
        <form
          id="task-form"
          onSubmit={handleSubmit(onSubmit)}
          style={{ display: "grid", gap: "var(--space-4)" }}
          noValidate
        >
          {serverError && <Alert tone="error">{serverError}</Alert>}

          <TextInput
            label="Task title"
            required
            placeholder="Indiranagar Metro Site Inspection"
            error={errors.title?.message}
            {...register("title")}
          />

          <Textarea
            label="Description & instructions"
            placeholder="Describe the work to complete and any proof photo expectations..."
            error={errors.description?.message}
            {...register("description")}
          />

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--space-3)" }}>
            <Select
              label="Assigned employee"
              required
              disabled={lockAssignee}
              placeholder="Select active employee"
              options={employeeOptions}
              helperText={
                lockAssignee
                  ? "Pre-selected from this employee's profile."
                  : undefined
              }
              error={errors.assigned_to?.message}
              {...register("assigned_to")}
            />
            <Select
              label="Priority"
              required
              options={[
                { value: "High", label: "High" },
                { value: "Medium", label: "Medium" },
                { value: "Low", label: "Low" },
              ]}
              helperText={
                priority === "High"
                  ? "High-priority tasks cannot be rejected by employees."
                  : "Eligible for employee rejection request (max 1 approved/month)."
              }
              error={errors.priority?.message}
              {...register("priority")}
            />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--space-3)" }}>
            <DatePicker
              label="Start date"
              required
              error={errors.start_date?.message}
              {...register("start_date")}
            />
            <TextInput
              label="Deadline (date & time)"
              type="datetime-local"
              required
              error={errors.due_at?.message}
              {...register("due_at")}
            />
          </div>

          {/* Location Selector opening MapPickerModal */}
          <div
            style={{
              padding: "var(--space-4)",
              borderRadius: "var(--radius-md)",
              backgroundColor: "var(--color-bg)",
              border: "var(--border-default)",
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "var(--space-3)",
            }}
          >
            <div>
              <div style={{ fontSize: "var(--text-sm)", fontWeight: 600 }}>
                Task Location & Attendance Radius *
              </div>
              <div
                className="tabular-nums"
                style={{
                  marginTop: 4,
                  fontSize: "var(--text-xs)",
                  color: "var(--color-text-secondary)",
                }}
              >
                {Number.isFinite(lat) && Number.isFinite(lng)
                  ? `${lat.toFixed(5)}°, ${lng.toFixed(5)}° · Radius ${radius}m`
                  : "No location selected yet"}
              </div>
              {(errors.latitude || errors.longitude || errors.radius_m) && (
                <div
                  style={{
                    marginTop: 4,
                    fontSize: "var(--text-xs)",
                    color: "var(--color-error)",
                  }}
                >
                  {errors.latitude?.message ||
                    errors.longitude?.message ||
                    errors.radius_m?.message}
                </div>
              )}
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              leftIcon={<MapPin size={15} />}
              onClick={() => setMapOpen(true)}
            >
              Select on Map
            </Button>
          </div>
        </form>
      </Modal>

      <MapPickerModal
        open={mapOpen}
        initialValue={{ latitude: lat, longitude: lng, radius_m: radius }}
        onClose={() => setMapOpen(false)}
        onSelect={(picked) => {
          setValue("latitude", picked.latitude, { shouldValidate: true });
          setValue("longitude", picked.longitude, { shouldValidate: true });
          setValue("radius_m", picked.radius_m, { shouldValidate: true });
        }}
      />
    </>
  );
}
