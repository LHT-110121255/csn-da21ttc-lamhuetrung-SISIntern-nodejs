import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Award, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { api, getErrorMessage } from '@/lib/api';
import { formatDate } from '@/lib/utils';
import type { ApiResponse, Application, WeeklyReport, WeeklyReportStatus } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { WeeklyReportStatusBadge } from '@/components/ui/StatusBadge';
import { Input, Label, Select, Textarea } from '@/components/ui/FormControls';
import { Modal } from '@/components/ui/Modal';
import { LoadingState, PageHeader } from '@/components/ui/States';

export function LecturerReportsPage() {
  const qc = useQueryClient();
  const [reviewReport, setReviewReport] = useState<WeeklyReport | null>(null);
  const [reportStatus, setReportStatus] = useState<WeeklyReportStatus>('REVIEWED');
  const [feedback, setFeedback] = useState('');

  const [evalApp, setEvalApp] = useState<Application | null>(null);
  const [lecturerScore, setLecturerScore] = useState(8.5);
  const [lecturerComment, setLecturerComment] = useState('');

  const { data: reports, isLoading: loadingReports } = useQuery({
    queryKey: ['reports', 'weekly'],
    queryFn: async () => {
      const res = await api.get<ApiResponse<WeeklyReport[]>>('/reports/weekly');
      return res.data.data;
    },
  });

  const { data: apps } = useQuery({
    queryKey: ['applications', 'lecturer-eval'],
    queryFn: async () => {
      const res = await api.get<ApiResponse<Application[]>>('/applications');
      return res.data.data;
    },
  });

  const reviewMutation = useMutation({
    mutationFn: async () => {
      if (!reviewReport) return;
      await api.patch(`/reports/weekly/${reviewReport.id}/review`, {
        status: reportStatus,
        lecturerFeedback: feedback,
      });
    },
    onSuccess: () => {
      toast.success('Đã cập nhật nhận xét báo cáo tuần');
      qc.invalidateQueries({ queryKey: ['reports', 'weekly'] });
      setReviewReport(null);
      setFeedback('');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const evalMutation = useMutation({
    mutationFn: async () => {
      if (!evalApp) return;
      await api.put(`/evaluations/${evalApp.id}`, {
        lecturerScore: Number(lecturerScore),
        lecturerComment,
      });
    },
    onSuccess: () => {
      toast.success('Đã lưu điểm đánh giá giảng viên');
      qc.invalidateQueries({ queryKey: ['applications'] });
      setEvalApp(null);
      setLecturerComment('');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  if (loadingReports) return <LoadingState />;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Báo cáo Tuần & Chấm điểm Học thuật"
        description="Duyệt báo cáo tiến độ hàng tuần và chấm điểm tổng kết cho sinh viên."
      />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" /> Báo cáo Tuần ({reports?.length ?? 0})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-[#DBEAFE] text-left text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3">Tuần</th>
                <th className="px-4 py-3">Tiêu đề</th>
                <th className="px-4 py-3">Ngày nộp</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(reports ?? []).map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/80">
                  <td className="px-4 py-3 font-mono font-semibold text-[#1E40AF]">T{r.weekNumber}</td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-900">{r.title}</p>
                    <p className="text-xs text-slate-500 line-clamp-1">{r.content}</p>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-500">
                    {formatDate(r.submittedAt)}
                  </td>
                  <td className="px-4 py-3">
                    <WeeklyReportStatusBadge status={r.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button size="sm" variant="outline" onClick={() => setReviewReport(r)}>
                      Nhận xét
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Award className="h-4 w-4" /> Chấm điểm Học thuật
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-[#DBEAFE] text-left text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3">Sinh viên</th>
                <th className="px-4 py-3">Điểm DN</th>
                <th className="px-4 py-3">Điểm GV</th>
                <th className="px-4 py-3">Tổng kết</th>
                <th className="px-4 py-3 text-right">Chấm điểm</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(apps ?? []).map((app) => (
                <tr key={app.id} className="hover:bg-slate-50/80">
                  <td className="px-4 py-3 font-medium">{app.student?.fullName}</td>
                  <td className="px-4 py-3 font-mono">{app.evaluation?.companyScore ?? '—'}</td>
                  <td className="px-4 py-3 font-mono text-[#1E40AF] font-semibold">
                    {app.evaluation?.lecturerScore ?? '—'}
                  </td>
                  <td className="px-4 py-3 font-mono text-emerald-700 font-semibold">
                    {app.evaluation?.finalScore ?? '—'}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button size="sm" onClick={() => setEvalApp(app)}>
                      Nhập điểm GV
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Modal
        open={Boolean(reviewReport)}
        onClose={() => setReviewReport(null)}
        title={`Duyệt báo cáo tuần ${reviewReport?.weekNumber ?? ''}`}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            reviewMutation.mutate();
          }}
          className="space-y-4"
        >
          <div>
            <Label>Trạng thái</Label>
            <Select value={reportStatus} onChange={(e) => setReportStatus(e.target.value as WeeklyReportStatus)}>
              <option value="REVIEWED">Đã duyệt</option>
              <option value="REVISION_REQUIRED">Yêu cầu bổ sung</option>
            </Select>
          </div>
          <div>
            <Label>Nhận xét của Giảng viên</Label>
            <Textarea rows={3} value={feedback} onChange={(e) => setFeedback(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setReviewReport(null)}>Hủy</Button>
            <Button type="submit" disabled={reviewMutation.isPending}>Lưu nhận xét</Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(evalApp)}
        onClose={() => setEvalApp(null)}
        title={`Chấm điểm học thuật: ${evalApp?.student?.fullName ?? ''}`}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            evalMutation.mutate();
          }}
          className="space-y-4"
        >
          <div>
            <Label>Điểm Giảng viên (0 – 10)</Label>
            <Input
              type="number"
              min={0}
              max={10}
              step={0.1}
              value={lecturerScore}
              onChange={(e) => setLecturerScore(Number(e.target.value))}
            />
          </div>
          <div>
            <Label>Nhận xét học thuật</Label>
            <Textarea rows={3} value={lecturerComment} onChange={(e) => setLecturerComment(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setEvalApp(null)}>Hủy</Button>
            <Button type="submit" disabled={evalMutation.isPending}>Lưu điểm</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
