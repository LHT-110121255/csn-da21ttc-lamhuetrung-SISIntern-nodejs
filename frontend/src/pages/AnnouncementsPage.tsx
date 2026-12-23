import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, Pin, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { api, getErrorMessage } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { formatDateTime } from '@/lib/utils';
import type { Announcement, ApiResponse, TargetRole } from '@/types';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input, Label, Select, Textarea } from '@/components/ui/FormControls';
import { Modal } from '@/components/ui/Modal';
import { ListToolbar } from '@/components/ui/ListToolbar';
import { Pagination } from '@/components/ui/Pagination';
import { EmptyState, LoadingState, PageHeader } from '@/components/ui/States';

export function AnnouncementsPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [targetFilter, setTargetFilter] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [targetRole, setTargetRole] = useState<TargetRole>('ALL');
  const [isPinned, setIsPinned] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['announcements'],
    queryFn: async () => {
      const res = await api.get<ApiResponse<Announcement[]>>('/announcements');
      return res.data.data;
    },
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data ?? []).filter((item) => {
      if (targetFilter && item.targetRole !== targetFilter) return false;
      if (q && !item.title.toLowerCase().includes(q) && !item.content.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [data, search, targetFilter]);

  const paginated = useMemo(
    () => filtered.slice((page - 1) * limit, page * limit),
    [filtered, page, limit]
  );

  const createMutation = useMutation({
    mutationFn: async () => {
      await api.post('/announcements', { title, content, targetRole, isPinned });
    },
    onSuccess: () => {
      toast.success('Đã đăng thông báo mới');
      qc.invalidateQueries({ queryKey: ['announcements'] });
      setOpen(false);
      setTitle('');
      setContent('');
      setTargetRole('ALL');
      setIsPinned(false);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/announcements/${id}`);
    },
    onSuccess: () => {
      toast.success('Đã xóa thông báo');
      qc.invalidateQueries({ queryKey: ['announcements'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      toast.error('Vui lòng nhập tiêu đề và nội dung');
      return;
    }
    createMutation.mutate();
  };

  return (
    <div>
      <PageHeader
        title="Thông báo Hệ thống"
        description="Cập nhật lịch thực tập, hạn nộp báo cáo và hướng dẫn từ Khoa."
        actions={
          user?.role === 'ADMIN' && (
            <Button onClick={() => setOpen(true)}>
              <Plus className="h-4 w-4" />
              Đăng thông báo
            </Button>
          )
        }
      />

      <ListToolbar
        search={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Tìm theo tiêu đề, nội dung thông báo..."
        hasActiveFilters={Boolean(search || targetFilter)}
        onReset={() => {
          setSearch('');
          setTargetFilter('');
          setPage(1);
        }}
      >
        <Select
          className="sm:w-44"
          value={targetFilter}
          onChange={(e) => {
            setTargetFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Tất cả đối tượng</option>
          <option value="ALL">Toàn hệ thống</option>
          <option value="STUDENT">Sinh viên</option>
          <option value="LECTURER">Giảng viên</option>
          <option value="COMPANY">Doanh nghiệp</option>
        </Select>
      </ListToolbar>

      {isLoading ? (
        <LoadingState />
      ) : !filtered.length ? (
        <EmptyState title="Không tìm thấy thông báo nào" description="Các thông báo mới từ Khoa sẽ xuất hiện tại đây." />
      ) : (
        <div className="space-y-3">
          {paginated.map((item) => (
            <Card key={item.id} className={item.isPinned ? 'border-[#1E40AF]/40 bg-blue-50/30' : ''}>
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      {item.isPinned && (
                        <Badge variant="primary" className="gap-1">
                          <Pin className="h-3 w-3" /> Ghim
                        </Badge>
                      )}
                      <Badge variant="outline">{item.targetRole}</Badge>
                      <span className="text-xs text-slate-400 font-mono">
                        {formatDateTime(item.createdAt)}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-[#1E3A8A] flex items-center gap-2">
                      <Bell className="h-4 w-4 text-[#D97706] shrink-0" />
                      {item.title}
                    </h3>
                    <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed pt-1">
                      {item.content}
                    </p>
                    {item.author && (
                      <p className="text-xs text-slate-500 pt-1">Đăng bởi: {item.author.fullName}</p>
                    )}
                  </div>
                  {user?.role === 'ADMIN' && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => deleteMutation.mutate(item.id)}
                      title="Xóa thông báo"
                    >
                      <Trash2 className="h-4 w-4 text-[#DC2626]" />
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
          <Card>
            <Pagination
              page={page}
              limit={limit}
              total={filtered.length}
              onPageChange={setPage}
              onLimitChange={setLimit}
            />
          </Card>
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Đăng thông báo mới">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <Label>Tiêu đề</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="VD: Thông báo mở đăng ký đợt thực tập..." />
          </div>
          <div>
            <Label>Đối tượng nhận</Label>
            <Select value={targetRole} onChange={(e) => setTargetRole(e.target.value as TargetRole)}>
              <option value="ALL">Tất cả</option>
              <option value="STUDENT">Sinh viên</option>
              <option value="LECTURER">Giảng viên</option>
              <option value="COMPANY">Doanh nghiệp</option>
            </Select>
          </div>
          <div>
            <Label>Nội dung</Label>
            <Textarea rows={4} value={content} onChange={(e) => setContent(e.target.value)} placeholder="Nhập nội dung thông báo..." />
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={isPinned} onChange={(e) => setIsPinned(e.target.checked)} />
            Ghim thông báo lên đầu
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setOpen(false)}>Hủy</Button>
            <Button type="submit" disabled={createMutation.isPending}>
              {createMutation.isPending ? 'Đang đăng...' : 'Đăng thông báo'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
