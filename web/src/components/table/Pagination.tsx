import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "../ui/Button";
import styles from "./Pagination.module.css";

export interface PaginationProps {
  page: number;
  totalPages: number;
  totalItems?: number;
  onPageChange: (nextPage: number) => void;
}

export function Pagination({
  page,
  totalPages,
  totalItems,
  onPageChange,
}: PaginationProps) {
  const safeTotal = Math.max(1, totalPages);

  return (
    <nav className={styles.pagination} aria-label="Pagination">
      <span>
        {totalItems !== undefined
          ? `${totalItems} ${totalItems === 1 ? "record" : "records"}`
          : `Page ${page} of ${safeTotal}`}
      </span>
      <div className={styles.controls}>
        <Button
          variant="outline"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          leftIcon={<ChevronLeft size={14} />}
        >
          Previous
        </Button>
        <span className={styles.pageInfo}>
          {page} / {safeTotal}
        </span>
        <Button
          variant="outline"
          size="sm"
          disabled={page >= safeTotal}
          onClick={() => onPageChange(page + 1)}
          rightIcon={<ChevronRight size={14} />}
        >
          Next
        </Button>
      </div>
    </nav>
  );
}
