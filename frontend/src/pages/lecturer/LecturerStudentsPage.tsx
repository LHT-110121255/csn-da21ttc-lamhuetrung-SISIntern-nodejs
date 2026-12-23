import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { ApiResponse, Application } from '@/types';
import { Card, CardContent } from '@/components/ui/Card';
import { Select } from '@/components/ui/FormControls';
import { ApplicationStatusBadge } from '@/components/ui/StatusBadge';
import { ListToolbar } from '@/components/ui/ListToolbar';
import { Pagination } from '@/components/ui/Pagination';
import { EmptyState, LoadingState, PageHeader } from '@/components/ui/States';

export function LecturerStudentsPage() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const { data: apps, isLoading } = useQuery({
    queryKey: ['applications', 'lecturer'],
    queryFn: async () => {
      const res = await api.get<ApiResponse<Application[]>>('/applications');
      return res.data.data;
    },
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (apps ?? []).filter((a) => {
      if (statusFilter && a.status !== statusFilter) return false;
      if (q) {
        const hay = [
          a.student?.fullName,
          a.student?.studentProfile?.studentCode,
          a.student?.studentProfile?.className,
          a.position?.company?.name,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [apps, search, statusFilter]);

  const paginated = useMemo(
    () => filtered.slice((page - 1) * limit, page * limit),
    [filtered, page, limit]
  );

  return (
    <div>
      <PageHeader
        title="Sinh viên Hướng dẫn"
        description="Danh sách sinh viên được phân công hướng dẫn thực tập."
      />

      <ListToolbar
        search={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Tìm theo tên sinh viên, MSSV, lớp, doanh nghiệp..."
        hasActiveFilters={Boolean(search || statusFilter)}
        onReset={() => {
          setSearch('');
          setStatusFilter('');
          setPage(1);
        }}
      >
        <Select
          className="sm:w-48"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Tất cả trạng thái</option>
          <option value="CONFIRMED">Khoa đã xác nhận</option>
          <option value="IN_PROGRESS">Đang thực tập</option>
          <option value="COMPLETED">Hoàn thành</option>
        </Select>
      </ListToolbar>

      {isLoading ? (
        <LoadingState />
      ) : !filtered.length ? (
        <EmptyState title="Không tìm thấy sinh viên nào" />
      ) : (
        <Card>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-[#DBEAFE] text-left text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">MSSV</th>
                  <th className="px-4 py-3">Sinh viên</th>
                  <th className="px-4 py-3">Doanh nghiệp</th>
                  <th className="px-4 py-3">Vị trí</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  <th className="px-4 py-3">Điểm tổng kết</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginated.map((app) => (
                  <tr key={app.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">
                      {app.student?.studentProfile?.studentCode ?? '—'}
                    </td>
                    <td className="px-4 py-3 font-medium text-[#1E3A8A]">
                      {app.student?.fullName}
                    </td>
                    <td className="px-4 py-3 text-slate-700">{app.position?.company?.name}</td>
                    <td className="px-4 py-3 text-slate-600">{app.position?.title}</td>
                    <td className="px-4 py-3">
                      <ApplicationStatusBadge status={app.status} />
                    </td>
                    <td className="px-4 py-3 font-mono font-semibold text-emerald-700">
                      {app.evaluation?.finalScore != null
                        ? `${app.evaluation.finalScore} (${app.evaluation.grade ?? ''})`
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
          <Pagination
            page={page}
            limit={limit}
            total={filtered.length}
            onPageChange={setPage}
            onLimitChange={setLimit}
          />
        </Card>
      )}
    </div>
  );
}
