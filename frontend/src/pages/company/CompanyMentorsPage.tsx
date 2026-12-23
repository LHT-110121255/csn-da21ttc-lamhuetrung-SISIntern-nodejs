import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Award, Plus, Users } from 'lucide-react';
import { toast } from 'sonner';
import { api, getErrorMessage } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import type { ApiResponse, Application, Company } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Label, Textarea } from '@/components/ui/FormControls';
import { Modal } from '@/components/ui/Modal';
import { LoadingState, PageHeader } from '@/components/ui/States';

export function CompanyMentorsPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [mentorOpen, setMentorOpen] = useState(false);
  const [fullName, setFullName] = useState('');
  const [title, setTitle] = useState('Senior Software Engineer');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');

  const [evalApp, setEvalApp] = useState<Application | null>(null);
  const [score, setScore] = useState(8.5);
  const [comment, setComment] = useState('');

  const companyId = user?.company?.id;

  const { data: company, isLoading: loadingCompany } = useQuery({
    queryKey: ['company', companyId],
    enabled: Boolean(companyId),
    queryFn: async () => {
      const res = await api.get<ApiResponse<Company>>(`/companies/${companyId}`);
      return res.data.data;
    },
  });

  const { data: apps } = useQuery({
    queryKey: ['applications', 'company-eval'],
    queryFn: async () => {
      const res = await api.get<ApiResponse<Application[]>>('/applications');
      return res.data.data;
    },
  });

  const addMentorMutation = useMutation({
    mutationFn: async () => {
      if (!companyId) return;
      await api.post(`/companies/${companyId}/mentors`, { fullName, title, email, phone });
    },
    onSuccess: () => {
      toast.success('Đã thêm Mentor mới');
      qc.invalidateQueries({ queryKey: ['company', companyId] });
      setMentorOpen(false);
      setFullName('');
      setEmail('');
      setPhone('');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const evalMutation = useMutation({
    mutationFn: async () => {
      if (!evalApp) return;
      await api.put(`/evaluations/${evalApp.id}`, {
        companyScore: Number(score),
        companyComment: comment,
      });
    },
    onSuccess: () => {
      toast.success('Đã lưu đánh giá doanh nghiệp');
      qc.invalidateQueries({ queryKey: ['applications'] });
      setEvalApp(null);
      setComment('');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  if (loadingCompany) return <LoadingState />;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Mentor & Đánh giá Thực tập"
        description="Quản lý danh sách mentor hướng dẫn và chấm điểm sinh viên thực tập."
        actions={
          companyId && (
            <Button onClick={() => setMentorOpen(true)}>
              <Plus className="h-4 w-4" /> Thêm Mentor
            </Button>
          )
        }
      />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-4 w-4" /> Danh sách Mentor ({company?.mentors?.length ?? 0})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!company?.mentors?.length ? (
            <p className="text-sm text-slate-500">Chưa có mentor nào được thêm.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {company.mentors.map((m) => (
                <div key={m.id} className="rounded-lg border border-[#DBEAFE] p-3 bg-[#F8FAFC]">
                  <p className="text-sm font-semibold text-[#1E3A8A]">{m.fullName}</p>
                  <p className="text-xs text-slate-600">{m.title}</p>
                  <p className="text-xs font-mono text-slate-500 mt-1">{m.email}</p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Award className="h-4 w-4" /> Đánh giá Sinh viên Thực tập
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-[#DBEAFE] text-left text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3">Sinh viên</th>
                <th className="px-4 py-3">Vị trí</th>
                <th className="px-4 py-3">Điểm DN</th>
                <th className="px-4 py-3 text-right">Đánh giá</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(apps ?? []).map((app) => (
                <tr key={app.id} className="hover:bg-slate-50/80">
                  <td className="px-4 py-3 font-medium">{app.student?.fullName}</td>
                  <td className="px-4 py-3 text-slate-600">{app.position?.title}</td>
                  <td className="px-4 py-3 font-mono font-semibold text-[#1E40AF]">
                    {app.evaluation?.companyScore ?? '—'}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button size="sm" variant="outline" onClick={() => setEvalApp(app)}>
                      Chấm điểm
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Modal open={mentorOpen} onClose={() => setMentorOpen(false)} title="Thêm Mentor mới">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addMentorMutation.mutate();
          }}
          className="space-y-4"
        >
          <div>
            <Label>Họ và tên</Label>
            <Input value={fullName} onChange={(e) => setFullName(e.target.value)} required />
          </div>
          <div>
            <Label>Chức vụ</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Email</Label>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div>
              <Label>Số điện thoại</Label>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setMentorOpen(false)}>Hủy</Button>
            <Button type="submit" disabled={addMentorMutation.isPending}>Lưu Mentor</Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(evalApp)}
        onClose={() => setEvalApp(null)}
        title={`Đánh giá: ${evalApp?.student?.fullName ?? ''}`}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            evalMutation.mutate();
          }}
          className="space-y-4"
        >
          <div>
            <Label>Điểm Doanh nghiệp (0 – 10)</Label>
            <Input
              type="number"
              min={0}
              max={10}
              step={0.1}
              value={score}
              onChange={(e) => setScore(Number(e.target.value))}
            />
          </div>
          <div>
            <Label>Nhận xét của Doanh nghiệp</Label>
            <Textarea rows={3} value={comment} onChange={(e) => setComment(e.target.value)} />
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
