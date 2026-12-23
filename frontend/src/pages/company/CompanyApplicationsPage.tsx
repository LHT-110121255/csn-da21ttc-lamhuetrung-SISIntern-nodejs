import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, ExternalLink, X } from 'lucide-react';
import { toast } from 'sonner';
import { api, getErrorMessage } from '@/lib/api';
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

export function CompanyApplicationsPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [selected, setSelected] = useState<{ app: Application; decision: 'APPROVED' | 'REJECTED' } | null>(null);
  const [note, setNote] = useState('');

  const { data: apps, isLoading } = useQuery({
    queryKey: ['applications', 'company'],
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

  const decisionMutation = useMutation({
    mutationFn: async () => {
      if (!selected) return;
      await api.patch(`/applications/${selected.app.id}/company-decision`, {
        decision: selected.decision,
        companyNote: note.trim() || undefined,
      });
    },
    onSuccess: () => {
      toast.success('Đã cập nhật quyết định hồ sơ');
      qc.invalidateQueries({ queryKey: ['applications'] });
      setSelected(null);
      setNote('');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  return (
    <div>
      <PageHeader
        title="Hồ sơ Ứng tuyển"
        description="Xem xét CV sinh viên và duyệt hoặc từ chối kèm ghi chú phản hồi."
      />

      <ListToolbar
        search={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Tìm theo tên sinh viên, MSSV, vị trí..."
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
        </Select>
      </ListToolbar>

      {isLoading ? (
        <LoadingState />
      ) : !filtered.length ? (
        <EmptyState title="Không tìm thấy hồ sơ ứng tuyển nào" />
      ) : (
        <Card>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-[#DBEAFE] text-left text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">Sinh viên</th>
                  <th className="px-4 py-3">Vị trí</th>
                  <th className="px-4 py-3">CV</th>
                  <th className="px-4 py-3">Ngày nộp</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  <th className="px-4 py-3 text-right">Xét duyệt</th>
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
                    <td className="px-4 py-3 text-slate-700">{app.position?.title}</td>
                    <td className="px-4 py-3">
                      {app.cvUrl ? (
                        <a
                          href={app.cvUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-[#1E40AF] hover:underline"
                        >
                          Xem CV <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-500">
                      {formatDate(app.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <ApplicationStatusBadge status={app.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      {app.status === 'PENDING' && (
                        <div className="inline-flex gap-1.5">
                          <Button
                            size="sm"
                            onClick={() => setSelected({ app, decision: 'APPROVED' })}
                          >
                            <Check className="h-3.5 w-3.5" /> Duyệt
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => setSelected({ app, decision: 'REJECTED' })}
                          >
                            <X className="h-3.5 w-3.5" /> Từ chối
                          </Button>
                        </div>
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
        title={selected?.decision === 'APPROVED' ? 'Duyệt hồ sơ ứng tuyển' : 'Từ chối hồ sơ ứng tuyển'}
        description={selected?.app.student?.fullName}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            decisionMutation.mutate();
          }}
          className="space-y-4"
        >
          <div>
            <Label>Ghi chú phản hồi cho sinh viên</Label>
            <Input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="VD: Chào mừng bạn đến thực tập / Lịch phỏng vấn..."
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setSelected(null)}>Hủy</Button>
            <Button
              type="submit"
              variant={selected?.decision === 'REJECTED' ? 'destructive' : 'primary'}
              disabled={decisionMutation.isPending}
            >
              Xác nhận
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
