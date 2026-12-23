import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { api, getErrorMessage } from '@/lib/api';
import { formatDate } from '@/lib/utils';
import type { ApiResponse, InternshipPeriod, PeriodStatus } from '@/types';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { PeriodStatusBadge } from '@/components/ui/StatusBadge';
import { Input, Label, Select } from '@/components/ui/FormControls';
import { Modal } from '@/components/ui/Modal';
import { ListToolbar } from '@/components/ui/ListToolbar';
import { Pagination } from '@/components/ui/Pagination';
import { EmptyState, LoadingState, PageHeader } from '@/components/ui/States';

export function AdminPeriodsPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [open, setOpen] = useState(false);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [registrationDeadline, setRegistrationDeadline] = useState('');
  const [status, setStatus] = useState<PeriodStatus>('OPEN');

  const { data: periods, isLoading } = useQuery({
    queryKey: ['periods'],
    queryFn: async () => {
      const res = await api.get<ApiResponse<InternshipPeriod[]>>('/periods');
      return res.data.data;
    },
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (periods ?? []).filter((p) => {
      if (statusFilter && p.status !== statusFilter) return false;
      if (q && !p.name.toLowerCase().includes(q) && !p.code.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [periods, search, statusFilter]);

  const paginated = useMemo(
    () => filtered.slice((page - 1) * limit, page * limit),
    [filtered, page, limit]
  );

  const createMutation = useMutation({
    mutationFn: async () => {
      await api.post('/periods', {
        code,
        name,
        startDate,
        endDate,
        registrationDeadline,
        status,
      });
    },
    onSuccess: () => {
      toast.success('Đã tạo đợt thực tập mới');
      qc.invalidateQueries({ queryKey: ['periods'] });
      setOpen(false);
      setCode('');
      setName('');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/periods/${id}`);
    },
    onSuccess: () => {
      toast.success('Đã xóa đợt thực tập');
      qc.invalidateQueries({ queryKey: ['periods'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  return (
    <div>
      <PageHeader
        title="Quản lý Đợt Thực tập"
        description="Thiết lập mốc thời gian đăng ký và theo dõi trạng thái từng học kỳ thực tập."
        actions={
          <Button onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> Tạo đợt mới
          </Button>
        }
      />

      <ListToolbar
        search={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Tìm theo mã đợt, tên đợt..."
        hasActiveFilters={Boolean(search || statusFilter)}
        onReset={() => {
          setSearch('');
          setStatusFilter('');
          setPage(1);
        }}
      >
        <Select
          className="sm:w-44"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Tất cả trạng thái</option>
          <option value="UPCOMING">Sắp mở</option>
          <option value="OPEN">Đang mở đăng ký</option>
          <option value="IN_PROGRESS">Đang diễn ra</option>
          <option value="CLOSED">Đã đóng</option>
        </Select>
      </ListToolbar>

      {isLoading ? (
        <LoadingState />
      ) : !filtered.length ? (
        <EmptyState title="Không tìm thấy đợt thực tập nào" />
      ) : (
        <Card>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-[#DBEAFE] text-left text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">Mã đợt</th>
                  <th className="px-4 py-3">Tên đợt</th>
                  <th className="px-4 py-3">Thời gian</th>
                  <th className="px-4 py-3">Hạn đăng ký</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginated.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-[#1E40AF]">
                      {p.code}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">{p.name}</td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">
                      {formatDate(p.startDate)} → {formatDate(p.endDate)}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">
                      {formatDate(p.registrationDeadline)}
                    </td>
                    <td className="px-4 py-3">
                      <PeriodStatusBadge status={p.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button variant="ghost" size="icon" onClick={() => deleteMutation.mutate(p.id)}>
                        <Trash2 className="h-4 w-4 text-[#DC2626]" />
                      </Button>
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

      <Modal open={open} onClose={() => setOpen(false)} title="Tạo đợt thực tập mới">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate();
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Mã đợt</Label>
              <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="HK2-2025" required />
            </div>
            <div>
              <Label>Trạng thái</Label>
              <Select value={status} onChange={(e) => setStatus(e.target.value as PeriodStatus)}>
                <option value="UPCOMING">Sắp mở</option>
                <option value="OPEN">Đang mở đăng ký</option>
                <option value="IN_PROGRESS">Đang diễn ra</option>
                <option value="CLOSED">Đã đóng</option>
              </Select>
            </div>
          </div>
          <div>
            <Label>Tên đợt thực tập</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Thực tập chuyên ngành HK2 2024–2025" required />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <Label>Ngày bắt đầu</Label>
              <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} required />
            </div>
            <div>
              <Label>Ngày kết thúc</Label>
              <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} required />
            </div>
            <div>
              <Label>Hạn đăng ký</Label>
              <Input type="date" value={registrationDeadline} onChange={(e) => setRegistrationDeadline(e.target.value)} required />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>Hủy</Button>
            <Button type="submit" disabled={createMutation.isPending}>Lưu đợt</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
