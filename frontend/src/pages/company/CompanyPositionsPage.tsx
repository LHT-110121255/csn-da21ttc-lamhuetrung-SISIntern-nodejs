import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { api, getErrorMessage } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import type { ApiResponse, InternshipPeriod, InternshipPosition, WorkMode } from '@/types';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { WorkModeBadge } from '@/components/ui/StatusBadge';
import { Input, Label, Select, Textarea } from '@/components/ui/FormControls';
import { Modal } from '@/components/ui/Modal';
import { ListToolbar } from '@/components/ui/ListToolbar';
import { Pagination } from '@/components/ui/Pagination';
import { EmptyState, LoadingState, PageHeader } from '@/components/ui/States';

export function CompanyPositionsPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [workModeFilter, setWorkModeFilter] = useState('');
  const [activeFilter, setActiveFilter] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [periodId, setPeriodId] = useState('');
  const [description, setDescription] = useState('');
  const [skillsText, setSkillsText] = useState('React, TypeScript, Node.js');
  const [quota, setQuota] = useState(5);
  const [allowance, setAllowance] = useState(3000000);
  const [workMode, setWorkMode] = useState<WorkMode>('HYBRID');

  const { data: positions, isLoading } = useQuery({
    queryKey: ['positions', 'company'],
    queryFn: async () => {
      const res = await api.get<ApiResponse<InternshipPosition[]>>('/positions');
      return res.data.data;
    },
  });

  const { data: periods } = useQuery({
    queryKey: ['periods'],
    queryFn: async () => {
      const res = await api.get<ApiResponse<InternshipPeriod[]>>('/periods');
      return res.data.data;
    },
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (positions ?? []).filter((pos) => {
      if (workModeFilter && pos.workMode !== workModeFilter) return false;
      if (activeFilter === 'true' && !pos.isActive) return false;
      if (activeFilter === 'false' && pos.isActive) return false;
      if (
        q &&
        !pos.title.toLowerCase().includes(q) &&
        !pos.requiredSkills.some((s) => s.toLowerCase().includes(q))
      ) {
        return false;
      }
      return true;
    });
  }, [positions, search, workModeFilter, activeFilter]);

  const paginated = useMemo(
    () => filtered.slice((page - 1) * limit, page * limit),
    [filtered, page, limit]
  );

  const createMutation = useMutation({
    mutationFn: async () => {
      await api.post('/positions', {
        periodId: periodId || periods?.[0]?.id,
        title,
        description,
        requiredSkills: skillsText.split(',').map((s) => s.trim()).filter(Boolean),
        quota: Number(quota),
        allowance: Number(allowance),
        workMode,
      });
    },
    onSuccess: () => {
      toast.success('Đã tạo vị trí thực tập mới');
      qc.invalidateQueries({ queryKey: ['positions'] });
      setOpen(false);
      setTitle('');
      setDescription('');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/positions/${id}`);
    },
    onSuccess: () => {
      toast.success('Đã xóa vị trí');
      qc.invalidateQueries({ queryKey: ['positions'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  return (
    <div>
      <PageHeader
        title="Quản lý Vị trí Thực tập"
        description="Đăng tuyển vị trí mới, cập nhật chỉ tiêu và kỹ năng yêu cầu."
        actions={
          <Button onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> Đăng vị trí mới
          </Button>
        }
      />

      <ListToolbar
        search={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Tìm theo tên vị trí, kỹ năng..."
        hasActiveFilters={Boolean(search || workModeFilter || activeFilter)}
        onReset={() => {
          setSearch('');
          setWorkModeFilter('');
          setActiveFilter('');
          setPage(1);
        }}
      >
        <Select
          className="sm:w-44"
          value={workModeFilter}
          onChange={(e) => {
            setWorkModeFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Tất cả hình thức</option>
          <option value="ONSITE">Tại văn phòng</option>
          <option value="HYBRID">Hybrid</option>
          <option value="REMOTE">Từ xa</option>
        </Select>
        <Select
          className="sm:w-40"
          value={activeFilter}
          onChange={(e) => {
            setActiveFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Tất cả trạng thái</option>
          <option value="true">Đang mở</option>
          <option value="false">Đã đóng</option>
        </Select>
      </ListToolbar>

      {isLoading ? (
        <LoadingState />
      ) : !filtered.length ? (
        <EmptyState title="Không tìm thấy vị trí nào" />
      ) : (
        <Card>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-[#DBEAFE] text-left text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">Vị trí</th>
                  <th className="px-4 py-3">Hình thức</th>
                  <th className="px-4 py-3">Chỉ tiêu</th>
                  <th className="px-4 py-3">Trợ cấp</th>
                  <th className="px-4 py-3">Kỹ năng</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginated.map((pos) => (
                  <tr key={pos.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3 font-medium text-[#1E3A8A]">{pos.title}</td>
                    <td className="px-4 py-3"><WorkModeBadge mode={pos.workMode} /></td>
                    <td className="px-4 py-3 font-mono text-xs">{pos.filledCount}/{pos.quota}</td>
                    <td className="px-4 py-3 font-mono text-xs">{formatCurrency(pos.allowance)}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {pos.requiredSkills.slice(0, 3).map((s) => (
                          <Badge key={s} variant="default" className="text-[11px]">{s}</Badge>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button variant="ghost" size="icon" onClick={() => deleteMutation.mutate(pos.id)}>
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

      <Modal open={open} onClose={() => setOpen(false)} title="Đăng vị trí thực tập mới">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate();
          }}
          className="space-y-4"
        >
          <div>
            <Label>Đợt thực tập</Label>
            <Select value={periodId || periods?.[0]?.id || ''} onChange={(e) => setPeriodId(e.target.value)}>
              {periods?.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Tên vị trí</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="VD: Frontend React Intern" required />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <Label>Chỉ tiêu</Label>
              <Input type="number" min={1} value={quota} onChange={(e) => setQuota(Number(e.target.value))} />
            </div>
            <div>
              <Label>Trợ cấp (VNĐ)</Label>
              <Input type="number" min={0} step={500000} value={allowance} onChange={(e) => setAllowance(Number(e.target.value))} />
            </div>
            <div>
              <Label>Hình thức</Label>
              <Select value={workMode} onChange={(e) => setWorkMode(e.target.value as WorkMode)}>
                <option value="ONSITE">Tại văn phòng</option>
                <option value="HYBRID">Hybrid</option>
                <option value="REMOTE">Từ xa</option>
              </Select>
            </div>
          </div>
          <div>
            <Label>Kỹ năng yêu cầu (cách nhau dấu phẩy)</Label>
            <Input value={skillsText} onChange={(e) => setSkillsText(e.target.value)} />
          </div>
          <div>
            <Label>Mô tả công việc</Label>
            <Textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>Hủy</Button>
            <Button type="submit" disabled={createMutation.isPending}>Lưu vị trí</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
