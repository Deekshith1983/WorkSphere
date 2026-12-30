export interface SectionState<T> {
  data: T;
  loading: boolean;
  error: string | null;
}

export interface TaskCounts {
  assigned: number;
  accepted: number;
  in_progress: number;
  submitted: number;
  overdue: number;
  total: number;
}
