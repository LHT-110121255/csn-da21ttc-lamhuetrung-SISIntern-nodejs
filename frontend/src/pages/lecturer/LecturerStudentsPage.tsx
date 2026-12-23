import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { ApiResponse, Application } from '@/types';
import { Card, CardContent } from '@/components/ui/Card';
import { ApplicationStatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState, LoadingState, PageHeader } from '@/components/ui/States';

export function LecturerStudentsPage() {
  const { data: apps, isLoading } = useQuery({
    queryKey: ['applications', 'lecturer'],
    queryFn: async () => {
      const res = await api.get<ApiResponse<Application[]>>('/applications');
      return res.data.data;
    },
  });

  return (
    <div>
      <PageHeader
        title="Sinh viên Hướng dẫn"
        description="Danh sách sinh viên được phân công hướng dẫn thực tập."
      />

      {isLoading ? (
        <LoadingState />
      ) : !apps?.length ? (
        <EmptyState title="Chưa có sinh viên nào được phân công" />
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
                {apps.map((app) => (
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
        </Card>
      )}
    </div>
  );
}
