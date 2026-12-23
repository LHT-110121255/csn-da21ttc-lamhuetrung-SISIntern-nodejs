import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Download } from 'lucide-react';
import { toast } from 'sonner';
import { api, API_BASE_URL, getErrorMessage, tokenStorage } from '@/lib/api';
import { formatDate } from '@/lib/utils';
import type { ApiResponse, Application } from '@/types';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ApplicationStatusBadge } from '@/components/ui/StatusBadge';
import { Input, Label, Select } from '@/components/ui/FormControls';
import { Modal } from '@/components/ui/Modal';
import { ListToolbar } from '@/components/ui/ListToolbar';
import { Pagination } from '@/components/ui/Pagination';
import { EmptyState, LoadingState, PageHeader } from '@/components/ui/States';

export function AdminApplicationsPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [selected, setSelected] = useState<Application | null>(null);
  const [lecturerId, setLecturerId] = useState('');
  const [facultyNote, setFacultyNote] = useState('');

  const { data: apps, isLoading } = useQuery({
    queryKey: ['applications', 'admin'],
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
          a.position?.company?.name,
          a.position?.title,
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

  const confirmMutation = useMutation({
    mutationFn: async () => {
      if (!selected) return;
      await api.patch(`/applications/${selected.id}/faculty-confirm`, {
        lecturerId: lecturerId.trim() || undefined,
        facultyNote: facultyNote.trim() || undefined,
      });
    },
    onSuccess: () => {
      toast.success('Đã xác nhận hồ sơ và phân công giảng viên');
      qc.invalidateQueries({ queryKey: ['applications'] });
      setSelected(null);
      setLecturerId('');
      setFacultyNote('');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const handleExport = async () => {
    try {
      const token = tokenStorage.getAccessToken();
      const res = await fetch(`${API_BASE_URL}/exports/applications`, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      if (!res.ok) throw new Error('Xuất file thất bại');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `sisintern-applications-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Đã tải xuống danh sách CSV');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Xuất CSV thất bại'));
    }
  };

  return (
    <div>
      <PageHeader
        title="Xác nhận Hồ sơ & Phân công Giảng viên"
        description="Phê duyệt cuối cùng các hồ sơ đã được Doanh nghiệp tiếp nhận và xuất báo cáo CSV."
        actions={
          <Button variant="accent" onClick={handleExport}>
            <Download className="h-4 w-4" /> Xuất CSV Danh sách
          </Button>
        }
      />

      <ListToolbar
        search={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Tìm theo tên sinh viên, MSSV, doanh nghiệp, vị trí..."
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
          <option value="PENDING">Chờ DN duyệt</option>
          <option value="COMPANY_APPROVED">DN đã duyệt</option>
          <option value="COMPANY_REJECTED">DN từ chối</option>
          <option value="CONFIRMED">Khoa đã xác nhận</option>
          <option value="IN_PROGRESS">Đang thực tập</option>
          <option value="COMPLETED">Hoàn thành</option>
          <option value="CANCELLED">Đã hủy</option>
        </Select>
      </ListToolbar>

      {isLoading ? (
        <LoadingState />
      ) : !filtered.length ? (
        <EmptyState title="Không tìm thấy hồ sơ nào" />
      ) : (
        <Card>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-[#DBEAFE] text-left text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">Sinh viên</th>
                  <th className="px-4 py-3">Doanh nghiệp / Vị trí</th>
                  <th className="px-4 py-3">GV Hướng dẫn</th>
                  <th className="px-4 py-3">Ngày nộp</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginated.map((app) => (
                  <tr key={app.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{app.student?.fullName}</p>
                      <p className="text-xs font-mono text-slate-500">
                        {app.student?.studentProfile?.studentCode}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#1E3A8A]">{app.position?.company?.name}</p>
                      <p className="text-xs text-slate-500">{app.position?.title}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">
                      {app.lecturer?.fullName ?? <span className="text-slate-400">Chưa phân công</span>}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-500">
                      {formatDate(app.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <ApplicationStatusBadge status={app.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      {(app.status === 'COMPANY_APPROVED' || app.status === 'PENDING') && (
                        <Button size="sm" onClick={() => setSelected(app)}>
                          <CheckCircle2 className="h-3.5 w-3.5" /> Xác nhận
                        </Button>
                      )}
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

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title="Xác nhận hồ sơ & Phân công Giảng viên"
        description={selected?.student?.fullName}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            confirmMutation.mutate();
          }}
          className="space-y-4"
        >
          <div>
            <Label>ID Giảng viên hướng dẫn (tùy chọn)</Label>
            <Input
              value={lecturerId}
              onChange={(e) => setLecturerId(e.target.value)}
              placeholder="Để trống để giữ giảng viên mặc định"
            />
          </div>
          <div>
            <Label>Ghi chú của Khoa</Label>
            <Input
              value={facultyNote}
              onChange={(e) => setFacultyNote(e.target.value)}
              placeholder="VD: Đủ điều kiện thực tập chuyên ngành"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setSelected(null)}>Hủy</Button>
            <Button type="submit" disabled={confirmMutation.isPending}>Xác nhận Khoa</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
