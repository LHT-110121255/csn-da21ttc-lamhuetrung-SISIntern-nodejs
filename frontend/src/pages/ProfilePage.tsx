import { Mail, Phone, Shield, Building2, GraduationCap, BookOpen } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { getRoleLabel } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { PageHeader } from '@/components/ui/States';

export function ProfilePage() {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <div className="max-w-3xl">
      <PageHeader
        title="Hồ sơ Cá nhân"
        description="Thông tin tài khoản và hồ sơ vai trò trên hệ thống SISIntern."
      />

      <Card className="mb-5">
        <CardContent className="p-6 flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <div className="h-16 w-16 rounded-2xl bg-[#1E40AF] text-white flex items-center justify-center font-mono text-xl font-bold shrink-0">
            {user.fullName.slice(0, 2).toUpperCase()}
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg font-bold text-[#1E3A8A]">{user.fullName}</h2>
              <Badge variant="primary">{getRoleLabel(user.role)}</Badge>
            </div>
            <div className="flex items-center gap-4 text-sm text-slate-600 flex-wrap">
              <span className="inline-flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-slate-400" /> {user.email}
              </span>
              {user.phone && (
                <span className="inline-flex items-center gap-1.5 font-mono">
                  <Phone className="h-3.5 w-3.5 text-slate-400" /> {user.phone}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 font-mono text-xs text-slate-500">
                <Shield className="h-3.5 w-3.5 text-slate-400" /> {user.role}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {user.studentProfile && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <GraduationCap className="h-4 w-4" /> Hồ sơ Sinh viên
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs text-slate-500">MSSV</p>
              <p className="font-mono font-semibold text-slate-900">{user.studentProfile.studentCode}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Lớp</p>
              <p className="font-medium text-slate-900">{user.studentProfile.className || '—'}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Chuyên ngành</p>
              <p className="font-medium text-slate-900">{user.studentProfile.major || '—'}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">GPA</p>
              <p className="font-mono font-semibold text-[#1E40AF]">{user.studentProfile.gpa ?? '—'}</p>
            </div>
            <div className="sm:col-span-2">
              <p className="text-xs text-slate-500 mb-1.5">Kỹ năng</p>
              <div className="flex flex-wrap gap-1.5">
                {user.studentProfile.skills?.length
                  ? user.studentProfile.skills.map((s) => <Badge key={s} variant="default">{s}</Badge>)
                  : <span className="text-slate-400">Chưa cập nhật</span>}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {user.lecturerProfile && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BookOpen className="h-4 w-4" /> Hồ sơ Giảng viên
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs text-slate-500">Mã giảng viên</p>
              <p className="font-mono font-semibold">{user.lecturerProfile.lecturerCode}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Bộ môn / Khoa</p>
              <p className="font-medium">{user.lecturerProfile.department || '—'}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Học vị / Chức danh</p>
              <p className="font-medium">{user.lecturerProfile.title || '—'}</p>
            </div>
          </CardContent>
        </Card>
      )}

      {user.company && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-4 w-4" /> Thông tin Doanh nghiệp
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs text-slate-500">Tên doanh nghiệp</p>
              <p className="font-semibold">{user.company.name}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Tỉnh / Thành phố</p>
              <p className="font-medium">{user.company.province}</p>
            </div>
            <div className="sm:col-span-2">
              <p className="text-xs text-slate-500">Địa chỉ</p>
              <p className="font-medium">{user.company.address}</p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
