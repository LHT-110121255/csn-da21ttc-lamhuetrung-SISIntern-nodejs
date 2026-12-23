import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from './Button';
import { Select } from './FormControls';

export interface PaginationProps {
  page: number;
  limit: number;
  total: number;
  onPageChange: (page: number) => void;
  onLimitChange?: (limit: number) => void;
  pageSizeOptions?: number[];
}

export function Pagination({
  page,
  limit,
  total,
  onPageChange,
  onLimitChange,
  pageSizeOptions = [10, 20, 50],
}: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = total === 0 ? 0 : (safePage - 1) * limit + 1;
  const end = Math.min(total, safePage * limit);

  const getPageNumbers = () => {
    const pages: number[] = [];
    const maxVisible = 5;
    let from = Math.max(1, safePage - 2);
    const to = Math.min(totalPages, from + maxVisible - 1);
    if (to - from + 1 < maxVisible) {
      from = Math.max(1, to - maxVisible + 1);
    }
    for (let i = from; i <= to; i++) pages.push(i);
    return pages;
  };

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 border-t border-[#DBEAFE] bg-slate-50/60 text-xs text-slate-600">
      <div className="flex items-center gap-3 flex-wrap">
        <span>
          Hiển thị <strong className="font-mono text-slate-900">{start}–{end}</strong> /{' '}
          <strong className="font-mono text-slate-900">{total}</strong> mục
        </span>
        {onLimitChange && (
          <div className="flex items-center gap-1.5">
            <span>Số dòng:</span>
            <Select
              className="h-7 w-16 text-xs py-0 px-2"
              value={limit}
              onChange={(e) => {
                onLimitChange(Number(e.target.value));
                onPageChange(1);
              }}
            >
              {pageSizeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </Select>
          </div>
        )}
      </div>

      <div className="flex items-center gap-1">
        <Button
          variant="outline"
          size="sm"
          className="h-7 px-2"
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
          aria-label="Trang trước"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Trước</span>
        </Button>

        {getPageNumbers().map((p) => (
          <Button
            key={p}
            variant={p === safePage ? 'primary' : 'outline'}
            size="sm"
            className="h-7 w-7 px-0 font-mono"
            onClick={() => onPageChange(p)}
          >
            {p}
          </Button>
        ))}

        <Button
          variant="outline"
          size="sm"
          className="h-7 px-2"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(safePage + 1)}
          aria-label="Trang sau"
        >
          <span className="hidden sm:inline">Sau</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}
