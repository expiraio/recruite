"use client";

import { Button } from "@/components/ui/button";

function getPageNumbers(page: number, totalPages: number): (number | "ellipsis")[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages: (number | "ellipsis")[] = [1];
  const low = Math.max(2, page - 1);
  const high = Math.min(totalPages - 1, page + 1);
  if (low > 2) pages.push("ellipsis");
  for (let p = low; p <= high; p++) pages.push(p);
  if (high < totalPages - 1) pages.push("ellipsis");
  if (totalPages > 1) pages.push(totalPages);
  return pages;
}

export function PaginationBar({
  page,
  totalPages,
  onPageChange,
  total,
  pageSize,
  pageSizeOptions,
  onPageSizeChange,
  className = "",
  label = "résultats",
}: {
  page: number;
  totalPages: number;
  onPageChange: (p: number) => void;
  total?: number;
  pageSize?: number;
  pageSizeOptions?: number[];
  onPageSizeChange?: (size: number) => void;
  className?: string;
  label?: string;
}) {
  if (totalPages <= 1 && !total && !pageSizeOptions?.length) return null;
  const pageNumbers = totalPages > 1 ? getPageNumbers(page, totalPages) : [];
  const from = total != null && pageSize ? (page - 1) * pageSize + 1 : null;
  const to = total != null && pageSize ? Math.min(page * pageSize, total) : null;
  const showPerPage = pageSizeOptions != null && pageSizeOptions.length > 0 && onPageSizeChange != null && pageSize != null;

  return (
    <div className={`pagination-bar flex flex-wrap items-center justify-between gap-4 ${className}`} role="group" aria-label="Navigation des pages">
      <div className="flex flex-wrap items-center gap-4 order-1">
        {total != null && from != null && to != null && (
          <span className="pagination-range text-sm text-[var(--muted-foreground)]">
            {from}&ndash;{to} sur {total} {label}
          </span>
        )}
        {showPerPage && (
          <span className="flex items-center gap-2 text-sm text-[var(--muted-foreground)]">
            <span>Par page</span>
            <span className="flex gap-1">
              {pageSizeOptions.map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => onPageSizeChange(size)}
                  className={`min-h-[44px] min-w-[44px] rounded-full px-2.5 py-1 text-sm font-medium transition-colors ${
                    pageSize === size
                      ? "bg-[var(--primary)] text-[var(--primary-foreground)]"
                      : "hover:bg-[var(--muted)] text-[var(--foreground)]"
                  }`}
                  aria-label={`${size} par page`}
                  aria-current={pageSize === size ? "true" : undefined}
                >
                  {size}
                </button>
              ))}
            </span>
          </span>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2 order-2">
        <Button
        variant="outline"
        size="sm"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        className="min-h-[44px] min-w-[44px] rounded-full"
        aria-label="Page précédente"
      >
        Précédent
      </Button>
      {pageNumbers.length > 0 && (
        <nav className="flex items-center gap-1" aria-label="Pagination">
          {pageNumbers.map((p, i) =>
            p === "ellipsis" ? (
              <span key={`ellipsis-${i}`} className="px-2 text-[var(--muted-foreground)]" aria-hidden>
                …
              </span>
            ) : (
              <Button
                key={p}
                variant={p === page ? "default" : "outline"}
                size="sm"
                onClick={() => onPageChange(p)}
                className="h-11 min-w-[44px] rounded-full px-3 font-medium"
                aria-label={`Page ${p}`}
                aria-current={p === page ? "page" : undefined}
              >
                {p}
              </Button>
            )
          )}
        </nav>
      )}
        <Button
        variant="outline"
        size="sm"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
        className="min-h-[44px] min-w-[44px] rounded-full"
        aria-label="Page suivante"
      >
        Suivant
      </Button>
      </div>
    </div>
  );
}
