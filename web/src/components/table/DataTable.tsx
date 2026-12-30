import type { ReactNode } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";

import { EmptyState, ErrorState, Skeleton } from "../feedback/Feedback";
import styles from "./DataTable.module.css";
import { Pagination, type PaginationProps } from "./Pagination";

export interface TableColumn<T> {
  key: string;
  header: string;
  align?: "left" | "center" | "right";
  sortable?: boolean;
  render: (row: T) => ReactNode;
}

export type SortDirection = "asc" | "desc";

export interface DataTableProps<T> {
  columns: TableColumn<T>[];
  data: T[];
  rowKey: (row: T) => string | number;
  toolbar?: ReactNode;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  sortBy?: string;
  sortDirection?: SortDirection;
  onSortChange?: (key: string) => void;
  pagination?: PaginationProps;
  selectable?: boolean;
  selectedKeys?: Array<string | number>;
  onSelectionChange?: (keys: Array<string | number>) => void;
  rowActions?: (row: T) => ReactNode;
}

export function DataTable<T>({
  columns,
  data,
  rowKey,
  toolbar,
  loading = false,
  error = null,
  onRetry,
  emptyTitle = "No records found",
  emptyDescription = "Try adjusting your search or filter criteria.",
  emptyAction,
  sortBy,
  sortDirection = "asc",
  onSortChange,
  pagination,
  selectable = false,
  selectedKeys = [],
  onSelectionChange,
  rowActions,
}: DataTableProps<T>) {
  const alignClass = (align?: "left" | "center" | "right") =>
    align === "right"
      ? styles.alignRight
      : align === "center"
        ? styles.alignCenter
        : styles.alignLeft;

  const allSelected =
    data.length > 0 && data.every((row) => selectedKeys.includes(rowKey(row)));

  const toggleAll = () => {
    if (!onSelectionChange) return;
    onSelectionChange(allSelected ? [] : data.map(rowKey));
  };

  const toggleRow = (key: string | number) => {
    if (!onSelectionChange) return;
    if (selectedKeys.includes(key)) {
      onSelectionChange(selectedKeys.filter((k) => k !== key));
    } else {
      onSelectionChange([...selectedKeys, key]);
    }
  };

  return (
    <div className={styles.container}>
      {toolbar && <div className={styles.toolbar}>{toolbar}</div>}

      {error ? (
        <ErrorState message={error} onRetry={onRetry} />
      ) : loading ? (
        <div style={{ padding: "var(--space-5)", display: "grid", gap: "var(--space-3)" }}>
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} height={28} />
          ))}
        </div>
      ) : data.length === 0 ? (
        <EmptyState
          title={emptyTitle}
          description={emptyDescription}
          action={emptyAction}
        />
      ) : (
        <div className={styles.scrollWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                {selectable && (
                  <th className={`${styles.th} ${styles.checkCell}`}>
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={toggleAll}
                      aria-label="Select all rows"
                    />
                  </th>
                )}
                {columns.map((col) => {
                  const isSorted = sortBy === col.key;
                  return (
                    <th
                      key={col.key}
                      scope="col"
                      className={`${styles.th} ${alignClass(col.align)}`}
                    >
                      {col.sortable && onSortChange ? (
                        <button
                          type="button"
                          className={styles.sortBtn}
                          onClick={() => onSortChange(col.key)}
                        >
                          <span>{col.header}</span>
                          {isSorted ? (
                            sortDirection === "asc" ? (
                              <ArrowUp size={13} aria-hidden="true" />
                            ) : (
                              <ArrowDown size={13} aria-hidden="true" />
                            )
                          ) : (
                            <ArrowUpDown size={13} aria-hidden="true" />
                          )}
                        </button>
                      ) : (
                        col.header
                      )}
                    </th>
                  );
                })}
                {rowActions && (
                  <th scope="col" className={`${styles.th} ${styles.actionsCell}`}>
                    Actions
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {data.map((row) => {
                const key = rowKey(row);
                return (
                  <tr key={key} className={styles.row}>
                    {selectable && (
                      <td className={`${styles.td} ${styles.checkCell}`}>
                        <input
                          type="checkbox"
                          checked={selectedKeys.includes(key)}
                          onChange={() => toggleRow(key)}
                          aria-label={`Select row ${key}`}
                        />
                      </td>
                    )}
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={`${styles.td} ${alignClass(col.align)}`}
                      >
                        {col.render(row)}
                      </td>
                    ))}
                    {rowActions && (
                      <td className={`${styles.td} ${styles.actionsCell}`}>
                        {rowActions(row)}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {pagination && !error && !loading && data.length > 0 && (
        <Pagination {...pagination} />
      )}
    </div>
  );
}
