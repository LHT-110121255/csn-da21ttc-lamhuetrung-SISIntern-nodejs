import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Briefcase, Building2, MapPin, Send, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { api, getErrorMessage } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import type { ApiResponse, InternshipPosition } from '@/types';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { WorkModeBadge } from '@/components/ui/StatusBadge';
import { Input, Label, Select, Textarea } from '@/components/ui/FormControls';
import { Modal } from '@/components/ui/Modal';
import { ListToolbar } from '@/components/ui/ListToolbar';
import { Pagination } from '@/components/ui/Pagination';
import { EmptyState, LoadingState, PageHeader } from '@/components/ui/States';

export function StudentPositionsPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [workMode, setWorkMode] = useState('');
  const [provinceFilter, setProvinceFilter] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(9);

  const [selected, setSelected] = useState<InternshipPosition | null>(null);
  const [cvUrl, setCvUrl] = useState('');
  const [coverLetter, setCoverLetter] = useState('');
  const [uploading, setUploading] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['positions', workMode],
    queryFn: async () => {
      const res = await api.get<ApiResponse<InternshipPosition[]>>('/positions', {
        params: workMode ? { workMode } : undefined,
      });
      return res.data.data;
    },
  });

  const provinces = useMemo(
    () => Array.from(new Set((data ?? []).map((p) => p.company?.province).filter(Boolean) as string[])).sort(),
    [data]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data ?? []).filter((p) => {
      if (provinceFilter && p.company?.province !== provinceFilter) return false;
      if (q) {
        const match =
          p.title.toLowerCase().includes(q) ||
          p.company?.name.toLowerCase().includes(q) ||
          p.company?.province.toLowerCase().includes(q) ||
          p.requiredSkills.some((s) => s.toLowerCase().includes(q));
        if (!match) return false;
      }
      return true;
    });
  }, [data, search, provinceFilter]);

  const paginated = useMemo(
    () => filtered.slice((page - 1) * limit, page * limit),
    [filtered, page, limit]
  );

  const applyMutation = useMutation({
    mutationFn: async () => {
      if (!selected) return;
      await api.post('/applications', {
        positionId: selected.id,
        periodId: selected.periodId,
        cvUrl: cvUrl.trim() || undefined,
        coverLetter: coverLetter.trim() || undefined,
      });
    },
    onSuccess: () => {
      toast.success('Đã gửi hồ sơ ứng tuyển thành công');
      qc.invalidateQueries({ queryKey: ['applications'] });
      setSelected(null);
      setCvUrl('');
      setCoverLetter('');
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Không thể ứng tuyển')),
  });

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await api.post<ApiResponse<{ url: string }>>('/uploads', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setCvUrl(res.data.data.url);
      toast.success('Đã tải lên CV');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Tải file thất bại'));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Vị trí Thực tập Đang tuyển"
        description="Tìm kiếm vị trí phù hợp kỹ năng, địa điểm và gửi hồ sơ ứng tuyển trực tuyến."
      />

      <ListToolbar
        search={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Tìm theo vị trí, doanh nghiệp, tỉnh thành, kỹ năng..."
        hasActiveFilters={Boolean(search || workMode || provinceFilter)}
        onReset={() => {
          setSearch('');
          setWorkMode('');
          setProvinceFilter('');
          setPage(1);
        }}
      >
        <Select
          className="sm:w-44"
          value={workMode}
          onChange={(e) => {
            setWorkMode(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Tất cả hình thức</option>
          <option value="ONSITE">Tại văn phòng</option>
          <option value="HYBRID">Hybrid</option>
          <option value="REMOTE">Từ xa</option>
        </Select>
        <Select
          className="sm:w-44"
          value={provinceFilter}
          onChange={(e) => {
            setProvinceFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Tất cả tỉnh / TP</option>
          {provinces.map((pr) => (
            <option key={pr} value={pr}>{pr}</option>
          ))}
        </Select>
      </ListToolbar>

      {isLoading ? (
        <LoadingState />
      ) : !filtered.length ? (
        <EmptyState title="Không tìm thấy vị trí phù hợp" description="Thử thay đổi từ khóa tìm kiếm hoặc bộ lọc." />
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {paginated.map((pos) => {
              const remaining = Math.max(0, pos.quota - pos.filledCount);
              return (
                <Card key={pos.id} className="flex flex-col hover:border-[#3B82F6] transition-colors">
                  <CardContent className="p-5 flex-1 flex flex-col">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <WorkModeBadge mode={pos.workMode} />
                      <Badge variant={remaining > 0 ? 'success' : 'default'}>
                        Còn {remaining}/{pos.quota} chỗ
                      </Badge>
                    </div>
                    <h3 className="text-base font-semibold text-[#1E3A8A] mb-1">{pos.title}</h3>
                    <p className="text-xs font-medium text-slate-700 flex items-center gap-1.5">
                      <Building2 className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{pos.company?.name}</span>
                    </p>
                    <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-1">
                      <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{pos.company?.province}</span>
                    </p>
                    {pos.description && (
                      <p className="text-xs text-slate-600 mt-3 line-clamp-2">{pos.description}</p>
                    )}
                    <div className="flex flex-wrap gap-1 mt-3">
                      {pos.requiredSkills.slice(0, 4).map((skill) => (
                        <Badge key={skill} variant="default" className="text-[11px]">
                          {skill}
                        </Badge>
                      ))}
                    </div>
                    <div className="mt-auto pt-4 flex items-center justify-between border-t border-slate-100 mt-4">
                      <span className="text-xs font-mono font-semibold text-[#D97706]">
                        {formatCurrency(pos.allowance)}
                      </span>
                      <Button
                        size="sm"
                        disabled={remaining === 0}
                        onClick={() => setSelected(pos)}
                      >
                        <Briefcase className="h-3.5 w-3.5" />
                        Ứng tuyển
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
          <Card>
            <Pagination
              page={page}
              limit={limit}
              total={filtered.length}
              onPageChange={setPage}
              onLimitChange={setLimit}
              pageSizeOptions={[9, 18, 36]}
            />
          </Card>
        </div>
      )}

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={`Ứng tuyển: ${selected?.title ?? ''}`}
        description={selected?.company?.name}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            applyMutation.mutate();
          }}
          className="space-y-4"
        >
          <div>
            <Label>Link CV (Google Drive / PDF) hoặc tải file lên</Label>
            <div className="flex gap-2">
              <Input
                value={cvUrl}
                onChange={(e) => setCvUrl(e.target.value)}
                placeholder="https://drive.google.com/..."
              />
              <label className="inline-flex items-center gap-1.5 rounded-lg border border-[#DBEAFE] bg-[#F8FAFC] px-3 text-xs font-medium text-[#1E3A8A] hover:bg-blue-50 cursor-pointer shrink-0">
                <Upload className="h-3.5 w-3.5" />
                {uploading ? '...' : 'Tải CV'}
                <input type="file" accept=".pdf,.doc,.docx" className="hidden" onChange={handleFileUpload} />
              </label>
            </div>
          </div>
          <div>
            <Label>Thư giới thiệu ngắn</Label>
            <Textarea
              rows={4}
              value={coverLetter}
              onChange={(e) => setCoverLetter(e.target.value)}
              placeholder="Giới thiệu kỹ năng, định hướng và mong muốn khi thực tập..."
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setSelected(null)}>Hủy</Button>
            <Button type="submit" disabled={applyMutation.isPending}>
              <Send className="h-3.5 w-3.5" />
              {applyMutation.isPending ? 'Đang gửi...' : 'Gửi hồ sơ'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
