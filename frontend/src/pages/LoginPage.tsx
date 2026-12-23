import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2,
  GraduationCap,
  Lock,
  Mail,
  MapPin,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { getErrorMessage } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Input, Label } from '@/components/ui/FormControls';
import type { Role } from '@/types';

const DEMO_ROLES: Array<{
  role: Role;
  title: string;
  subtitle: string;
  email: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    role: 'ADMIN',
    title: 'Admin Khoa',
    subtitle: 'Quản lý đợt, xác nhận & phân công',
    email: 'admin@tvu.edu.vn',
    icon: ShieldCheck,
  },
  {
    role: 'LECTURER',
    title: 'Giảng viên',
    subtitle: 'Hướng dẫn, duyệt báo cáo & chấm điểm',
    email: 'gv.nguyen@tvu.edu.vn',
    icon: UserCheck,
  },
  {
    role: 'COMPANY',
    title: 'Doanh nghiệp',
    subtitle: 'Đăng vị trí, duyệt hồ sơ & đánh giá',
    email: 'hr.fpt@company.vn',
    icon: Building2,
  },
  {
    role: 'STUDENT',
    title: 'Sinh viên',
    subtitle: 'Tìm vị trí GIS, ứng tuyển & báo cáo',
    email: 'sv.110121255@st.tvu.edu.vn',
    icon: GraduationCap,
  },
];

export function LoginPage() {
  const { login, demoLogin } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState<Role | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error('Vui lòng nhập email và mật khẩu');
      return;
    }
    setLoading(true);
    try {
      await login(email, password);
      toast.success('Đăng nhập thành công');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Đăng nhập thất bại'));
    } finally {
      setLoading(false);
    }
  };

  const handleDemo = async (role: Role) => {
    setDemoLoading(role);
    try {
      await demoLogin(role);
      toast.success(`Đã đăng nhập nhanh với vai trò ${role}`);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Không thể kết nối máy chủ demo'));
    } finally {
      setDemoLoading(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col lg:flex-row">
      {/* Left Brand Panel */}
      <div className="lg:w-5/12 bg-gradient-to-br from-[#1E3A8A] via-[#1E40AF] to-[#1D4ED8] text-white p-6 sm:p-8 lg:p-12 flex flex-col justify-between relative overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0 opacity-10"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.6) 1px, transparent 0)',
            backgroundSize: '24px 24px',
          }}
        />
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-6 lg:mb-10">
            <div className="h-10 w-10 rounded-xl bg-white/15 border border-white/25 backdrop-blur-sm flex items-center justify-center font-mono font-bold text-lg shadow-sm">
              SI
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight">SISIntern</h1>
              <p className="text-xs text-blue-200">Đại học Trà Vinh · Khoa CNTT</p>
            </div>
          </div>

          <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold leading-snug mb-3 lg:mb-4">
            Hệ thống Quản lý Thực tập Sinh viên tích hợp Bản đồ GIS &amp; Phân tích Dữ liệu
          </h2>
          <p className="text-sm text-blue-100/90 leading-relaxed mb-6 lg:mb-8 hidden sm:block">
            Kết nối sinh viên, giảng viên hướng dẫn, khoa chuyên môn và mạng lưới doanh nghiệp
            CNTT tại Trà Vinh, Cần Thơ và TP. Hồ Chí Minh trên một nền tảng thống nhất.
          </p>

          <div className="hidden sm:grid grid-cols-1 gap-3 text-sm text-blue-50">
            <div className="flex items-start gap-3 rounded-xl bg-white/10 border border-white/15 backdrop-blur-sm p-3">
              <MapPin className="h-4 w-4 text-[#F59E0B] shrink-0 mt-0.5" />
              <span>Bản đồ OpenLayers GIS: lọc bán kính, cụm doanh nghiệp &amp; bản đồ nhiệt</span>
            </div>
            <div className="flex items-start gap-3 rounded-xl bg-white/10 border border-white/15 backdrop-blur-sm p-3">
              <Sparkles className="h-4 w-4 text-[#F59E0B] shrink-0 mt-0.5" />
              <span>Quy trình thực tập khép kín: Ứng tuyển → Duyệt → Báo cáo tuần → Đánh giá</span>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-blue-200/70 mt-6 lg:mt-10 hidden lg:block">
          © {new Date().getFullYear()} SISIntern — Student Internship &amp; GIS Platform
        </p>
      </div>

      {/* Right Login & Demo Gateway */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-md space-y-6">
          <div>
            <h2 className="text-xl font-bold text-[#1E3A8A]">Đăng nhập Hệ thống</h2>
            <p className="text-sm text-slate-500 mt-1">
              Chọn đăng nhập nhanh theo vai trò demo hoặc dùng tài khoản được cấp.
            </p>
          </div>

          {/* 1-Click Demo Login */}
          <div className="rounded-xl border border-[#DBEAFE] bg-white p-4 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#1E40AF] mb-3">
              Đăng nhập nhanh (Demo 1-Click)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {DEMO_ROLES.map((item) => {
                const Icon = item.icon;
                const busy = demoLoading === item.role;
                return (
                  <button
                    key={item.role}
                    type="button"
                    disabled={demoLoading !== null || loading}
                    onClick={() => handleDemo(item.role)}
                    className="flex items-start gap-2.5 rounded-lg border border-[#DBEAFE] bg-[#F8FAFC] p-3 text-left hover:border-[#1E40AF] hover:bg-blue-50/70 transition-colors disabled:opacity-50"
                  >
                    <div className="rounded-md bg-[#E9EEF6] p-1.5 text-[#1E40AF] shrink-0 mt-0.5">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900">
                        {busy ? 'Đang vào...' : item.title}
                      </p>
                      <p className="text-[11px] text-slate-500 line-clamp-1">{item.subtitle}</p>
                      <p className="text-[10px] font-mono text-slate-400 truncate mt-0.5">
                        {item.email}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Standard Email/Password Form */}
          <form
            onSubmit={handleSubmit}
            className="rounded-xl border border-[#DBEAFE] bg-white p-5 shadow-sm space-y-4"
          >
            <div>
              <Label htmlFor="email">Email</Label>
              <div className="relative">
                <Mail className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
                <Input
                  id="email"
                  type="email"
                  className="pl-9"
                  placeholder="ten@tvu.edu.vn"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="password">Mật khẩu</Label>
              <div className="relative">
                <Lock className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
                <Input
                  id="password"
                  type="password"
                  className="pl-9"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                />
              </div>
            </div>
            <Button type="submit" className="w-full" disabled={loading || demoLoading !== null}>
              {loading ? 'Đang xác thực...' : 'Đăng nhập'}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
