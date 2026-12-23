import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Award, CheckCircle2, FileText, Plus, Send } from 'lucide-react';
import { toast } from 'sonner';
import { api, getErrorMessage } from '@/lib/api';
import { formatDate } from '@/lib/utils';
import type { ApiResponse, Application, ApplicationStatus } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ApplicationStatusBadge, WeeklyReportStatusBadge } from '@/components/ui/StatusBadge';
import { Input, Label, Textarea } from '@/components/ui/FormControls';
import { Modal } from '@/components/ui/Modal';
import { EmptyState, LoadingState, PageHeader } from '@/components/ui/States';

const STEPS: Array<{ key: ApplicationStatus; label: string }> = [
  { key: 'PENDING', label: 'Đã nộp hồ sơ' },
  { key: 'COMPANY_APPROVED', label: 'DN duyệt' },
  { key: 'CONFIRMED', label: 'Khoa xác nhận' },
  { key: 'IN_PROGRESS', label: 'Đang thực tập' },
  { key: 'COMPLETED', label: 'Hoàn thành' },
];

export function MyInternshipPage() {
  const qc = useQueryClient();
  const [weeklyOpen, setWeeklyOpen] = useState(false);
  const [finalOpen, setFinalOpen] = useState(false);
  const [weekNumber, setWeekNumber] = useState(1);
  const [weekTitle, setWeekTitle] = useState('');
  const [weekContent, setWeekContent] = useState('');
  const [weekLink, setWeekLink] = useState('');

  const [finalTitle, setFinalTitle] = useState('');
  const [finalSummary, setFinalSummary] = useState('');
  const [finalLink, setFinalLink] = useState('');

  const { data: apps, isLoading } = useQuery({
    queryKey: ['applications', 'mine'],
    queryFn: async () => {
      const res = await api.get<ApiResponse<Application[]>>('/applications');
      return res.data.data;
    },
  });

  const activeApp = apps?.[0];

  const weeklyMutation = useMutation({
    mutationFn: async () => {
      if (!activeApp) return;
      await api.post('/reports/weekly', {
        applicationId: activeApp.id,
        weekNumber: Number(weekNumber),
        title: weekTitle,
        content: weekContent,
        externalLink: weekLink.trim() || undefined,
      });
    },
    onSuccess: () => {
      toast.success('Đã nộp báo cáo tuần');
      qc.invalidateQueries({ queryKey: ['applications', 'mine'] });
      setWeeklyOpen(false);
      setWeekTitle('');
      setWeekContent('');
      setWeekLink('');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const finalMutation = useMutation({
    mutationFn: async () => {
      if (!activeApp) return;
      await api.post('/reports/final', {
        applicationId: activeApp.id,
        title: finalTitle,
        summary: finalSummary,
        externalLink: finalLink.trim() || undefined,
      });
    },
    onSuccess: () => {
      toast.success('Đã nộp báo cáo tổng kết');
      qc.invalidateQueries({ queryKey: ['applications', 'mine'] });
      setFinalOpen(false);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  if (isLoading) return <LoadingState />;

  if (!activeApp) {
    return (
      <div>
        <PageHeader title="Thực tập của tôi" />
        <EmptyState
          title="Bạn chưa có hồ sơ thực tập nào"
          description="Hãy tìm vị trí thực tập phù hợp tại mục Vị trí Thực tập hoặc Bản đồ GIS."
        />
      </div>
    );
  }

  const stepIndex = STEPS.findIndex((s) => s.key === activeApp.status);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Thực tập của tôi"
        description={`${activeApp.position?.title ?? ''} — ${activeApp.position?.company?.name ?? ''}`}
        actions={
          <>
            <Button variant="outline" onClick={() => setWeeklyOpen(true)}>
              <Plus className="h-4 w-4" /> Nộp báo cáo tuần
            </Button>
            <Button onClick={() => setFinalOpen(true)}>
              <FileText className="h-4 w-4" /> Nộp báo cáo tổng kết
            </Button>
          </>
        }
      />

      {/* Status Stepper */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Tiến độ Hồ sơ</CardTitle>
          <ApplicationStatusBadge status={activeApp.status} />
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {STEPS.map((step, idx) => {
              const reached = stepIndex >= idx;
              return (
                <div
                  key={step.key}
                  className={`rounded-lg border p-3 text-center ${
                    reached
                      ? 'border-[#1E40AF] bg-blue-50/60 text-[#1E3A8A]'
                      : 'border-slate-200 bg-slate-50 text-slate-400'
                  }`}
                >
                  <CheckCircle2
                    className={`h-4 w-4 mx-auto mb-1 ${
                      reached ? 'text-[#1E40AF]' : 'text-slate-300'
                    }`}
                  />
                  <p className="text-xs font-medium">{step.label}</p>
                </div>
              );
            })}
          </div>
          {activeApp.lecturer && (
            <p className="text-xs text-slate-600 mt-4">
              Giảng viên hướng dẫn: <strong className="text-slate-900">{activeApp.lecturer.fullName}</strong>
            </p>
          )}
        </CardContent>
      </Card>

      {/* Evaluation */}
      {activeApp.evaluation && (
        <Card className="border-emerald-200 bg-emerald-50/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-emerald-800">
              <Award className="h-4 w-4" /> Kết quả Đánh giá Thực tập
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <p className="text-xs text-slate-500">Điểm Doanh nghiệp</p>
              <p className="text-xl font-mono font-bold text-[#1E3A8A]">
                {activeApp.evaluation.companyScore ?? '—'}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Điểm Giảng viên</p>
              <p className="text-xl font-mono font-bold text-[#1E3A8A]">
                {activeApp.evaluation.lecturerScore ?? '—'}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Điểm Tổng kết</p>
              <p className="text-xl font-mono font-bold text-emerald-700">
                {activeApp.evaluation.finalScore ?? '—'}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Xếp loại</p>
              <p className="text-xl font-mono font-bold text-[#D97706]">
                {activeApp.evaluation.grade ?? '—'}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Weekly Reports */}
      <Card>
        <CardHeader>
          <CardTitle>Báo cáo Tuần ({activeApp.weeklyReports?.length ?? 0})</CardTitle>
        </CardHeader>
        <CardContent>
          {!activeApp.weeklyReports?.length ? (
            <p className="text-sm text-slate-500">Chưa có báo cáo tuần nào được nộp.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {activeApp.weeklyReports.map((r) => (
                <div key={r.id} className="py-3 flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-[#1E40AF]">
                        Tuần {r.weekNumber}
                      </span>
                      <span className="text-sm font-medium text-slate-900">{r.title}</span>
                      <WeeklyReportStatusBadge status={r.status} />
                    </div>
                    <p className="text-xs text-slate-600 mt-1">{r.content}</p>
                    {r.lecturerFeedback && (
                      <p className="text-xs text-[#1E40AF] mt-1">GV nhận xét: {r.lecturerFeedback}</p>
                    )}
                    {r.mentorFeedback && (
                      <p className="text-xs text-emerald-700 mt-0.5">Mentor nhận xét: {r.mentorFeedback}</p>
                    )}
                  </div>
                  <span className="text-xs font-mono text-slate-400 shrink-0">
                    {formatDate(r.submittedAt)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Weekly Report Modal */}
      <Modal open={weeklyOpen} onClose={() => setWeeklyOpen(false)} title="Nộp báo cáo tuần">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            weeklyMutation.mutate();
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-3 gap-3">
            <div>
              <Label>Tuần số</Label>
              <Input
                type="number"
                min={1}
                max={20}
                value={weekNumber}
                onChange={(e) => setWeekNumber(Number(e.target.value))}
              />
            </div>
            <div className="col-span-2">
              <Label>Tiêu đề</Label>
              <Input
                value={weekTitle}
                onChange={(e) => setWeekTitle(e.target.value)}
                placeholder="VD: Xây dựng REST API module..."
              />
            </div>
          </div>
          <div>
            <Label>Nội dung công việc đã thực hiện</Label>
            <Textarea
              rows={4}
              value={weekContent}
              onChange={(e) => setWeekContent(e.target.value)}
            />
          </div>
          <div>
            <Label>Link tài liệu / GitHub (tùy chọn)</Label>
            <Input value={weekLink} onChange={(e) => setWeekLink(e.target.value)} placeholder="https://..." />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setWeeklyOpen(false)}>Hủy</Button>
            <Button type="submit" disabled={weeklyMutation.isPending}>
              <Send className="h-3.5 w-3.5" /> Nộp báo cáo
            </Button>
          </div>
        </form>
      </Modal>

      {/* Final Report Modal */}
      <Modal open={finalOpen} onClose={() => setFinalOpen(false)} title="Nộp báo cáo tổng kết">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            finalMutation.mutate();
          }}
          className="space-y-4"
        >
          <div>
            <Label>Tên đề tài / Báo cáo</Label>
            <Input value={finalTitle} onChange={(e) => setFinalTitle(e.target.value)} />
          </div>
          <div>
            <Label>Tóm tắt kết quả</Label>
            <Textarea rows={4} value={finalSummary} onChange={(e) => setFinalSummary(e.target.value)} />
          </div>
          <div>
            <Label>Link báo cáo (Google Drive / PDF)</Label>
            <Input value={finalLink} onChange={(e) => setFinalLink(e.target.value)} placeholder="https://..." />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setFinalOpen(false)}>Hủy</Button>
            <Button type="submit" disabled={finalMutation.isPending}>Nộp tổng kết</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
