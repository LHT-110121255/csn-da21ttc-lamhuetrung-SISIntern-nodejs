import React from 'react';
import { RotateCcw, Search, X } from 'lucide-react';
import { Input } from './FormControls';
import { Button } from './Button';

interface ListToolbarProps {
  search: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  children?: React.ReactNode;
  hasActiveFilters?: boolean;
  onReset?: () => void;
}

export function ListToolbar({
  search,
  onSearchChange,
  searchPlaceholder = 'Tìm kiếm...',
  children,
  hasActiveFilters,
  onReset,
}: ListToolbarProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 mb-4 flex-wrap">
      <div className="relative flex-1 min-w-[220px]">
        <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
        <Input
          className="pl-9 pr-8"
          placeholder={searchPlaceholder}
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
        />
        {search && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-700"
            aria-label="Xóa từ khóa"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
      {children}
      {hasActiveFilters && onReset && (
        <Button variant="ghost" size="sm" onClick={onReset} className="shrink-0">
          <RotateCcw className="h-3.5 w-3.5" /> Đặt lại
        </Button>
      )}
    </div>
  );
}
