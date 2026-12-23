import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  Briefcase,
  Building2,
  CalendarRange,
  ClipboardCheck,
  FileCheck2,
  GraduationCap,
  LogOut,
  MapPin,
  Menu,
  ShieldCheck,
  UserCircle2,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { cn, getRoleLabel } from '@/lib/utils';
import type { Role } from '@/types';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: Role[];
}

const NAV_ITEMS: NavItem[] = [
  {
    to: '/dashboard',
    label: 'Tổng quan & Thống kê',
    icon: BarChart3,
    roles: ['ADMIN', 'LECTURER', 'COMPANY', 'STUDENT'],
  },
  {
    to: '/map',
    label: 'Bản đồ GIS Doanh nghiệp',
    icon: MapPin,
    roles: ['ADMIN', 'LECTURER', 'COMPANY', 'STUDENT'],
  },
  // Student
  {
    to: '/student/positions',
    label: 'Vị trí Thực tập',
    icon: Briefcase,
    roles: ['STUDENT'],
  },
  {
    to: '/student/my-internship',
    label: 'Thực tập của tôi',
    icon: GraduationCap,
    roles: ['STUDENT'],
  },
  // Company
  {
    to: '/company/positions',
    label: 'Quản lý Vị trí',
    icon: Briefcase,
    roles: ['COMPANY'],
  },
  {
    to: '/company/applications',
    label: 'Hồ sơ Ứng tuyển',
    icon: ClipboardCheck,
    roles: ['COMPANY'],
  },
  {
    to: '/company/mentors',
    label: 'Mentor & Đánh giá',
    icon: Users,
    roles: ['COMPANY'],
  },
  // Lecturer
  {
    to: '/lecturer/students',
    label: 'Sinh viên Hướng dẫn',
    icon: GraduationCap,
    roles: ['LECTURER'],
  },
  {
    to: '/lecturer/reports',
    label: 'Báo cáo & Chấm điểm',
    icon: FileCheck2,
    roles: ['LECTURER'],
  },
  // Admin
  {
    to: '/admin/periods',
    label: 'Đợt Thực tập',
    icon: CalendarRange,
    roles: ['ADMIN'],
  },
  {
    to: '/admin/applications',
    label: 'Xác nhận & Phân công',
    icon: ClipboardCheck,
    roles: ['ADMIN'],
  },
  {
    to: '/admin/companies',
    label: 'Doanh nghiệp Đối tác',
    icon: Building2,
    roles: ['ADMIN'],
  },
  {
    to: '/admin/users',
    label: 'Quản lý Người dùng',
    icon: UserCog,
    roles: ['ADMIN'],
  },
  {
    to: '/admin/rbac',
    label: 'Phân quyền Động',
    icon: ShieldCheck,
    roles: ['ADMIN'],
  },
  // Shared
  {
    to: '/announcements',
    label: 'Thông báo',
    icon: Bell,
    roles: ['ADMIN', 'LECTURER', 'COMPANY', 'STUDENT'],
  },
  {
    to: '/profile',
    label: 'Hồ sơ Cá nhân',
    icon: UserCircle2,
    roles: ['ADMIN', 'LECTURER', 'COMPANY', 'STUDENT'],
  },
];

export function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const items = NAV_ITEMS.filter((item) => user && item.roles.includes(user.role));

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex bg-[#F8FAFC]">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-[#DBEAFE] flex flex-col transition-transform duration-200 lg:static lg:translate-x-0',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="h-14 flex items-center justify-between px-4 border-b border-[#DBEAFE]">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-[#1E40AF] text-white flex items-center justify-center font-mono font-bold text-sm shadow-sm">
              SI
            </div>
            <div>
              <p className="text-sm font-bold text-[#1E3A8A] leading-none">SISIntern</p>
              <p className="text-[11px] text-slate-500 mt-0.5">TVU · Internship &amp; GIS</p>
            </div>
          </div>
          <button
            type="button"
            className="lg:hidden p-1 text-slate-500 hover:text-slate-800"
            onClick={() => setSidebarOpen(false)}
            aria-label="Đóng menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150',
                    isActive
                      ? 'bg-[#1E40AF] text-white shadow-sm'
                      : 'text-slate-700 hover:bg-[#E9EEF6] hover:text-[#1E3A8A]'
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#DBEAFE] bg-slate-50/70">
          <div className="flex items-center gap-2.5 mb-2.5 px-1">
            <div className="h-8 w-8 rounded-full bg-[#DBEAFE] text-[#1E40AF] flex items-center justify-center font-semibold text-xs shrink-0">
              {user?.fullName?.slice(0, 2).toUpperCase() || 'U'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-900 truncate">{user?.fullName}</p>
              <p className="text-[11px] text-slate-500 truncate">
                {user ? getRoleLabel(user.role) : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-red-50 hover:text-[#DC2626] hover:border-red-200 transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" />
            Đăng xuất
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 sticky top-0 z-20 bg-white/90 backdrop-blur-md border-b border-[#DBEAFE] px-4 lg:px-6 flex items-center justify-between shadow-[0_1px_2px_rgba(30,64,175,0.04)]">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-[#E9EEF6] active:scale-95 transition-transform"
              onClick={() => setSidebarOpen(true)}
              aria-label="Mở menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 lg:hidden">
              <div className="h-7 w-7 rounded-md bg-[#1E40AF] text-white flex items-center justify-center font-mono font-bold text-xs">
                SI
              </div>
              <span className="text-sm font-bold text-[#1E3A8A]">SISIntern</span>
            </div>
            <span className="text-xs font-medium text-slate-500 hidden lg:inline truncate">
              Khoa Kỹ thuật &amp; Công nghệ — Đại học Trà Vinh
            </span>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <span className="hidden sm:inline text-xs font-medium text-slate-600 truncate max-w-[160px]">
              {user?.fullName}
            </span>
            <span className="inline-flex items-center rounded-full bg-[#E9EEF6] border border-[#DBEAFE] px-2.5 py-1 text-[11px] font-semibold text-[#1E3A8A] font-mono">
              {user?.role}
            </span>
          </div>
        </header>

        <main className="flex-1 p-3 sm:p-4 lg:p-6 pb-20 lg:pb-6 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>

        {/* Mobile Bottom Navigation Bar */}
        <nav
          aria-label="Điều hướng nhanh"
          className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#DBEAFE] px-2 py-1.5 shadow-[0_-2px_10px_rgba(15,23,42,0.06)]"
        >
          <div className="grid grid-cols-4 gap-1 max-w-md mx-auto">
            {items.slice(0, 3).concat(items[items.length - 1]).map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    cn(
                      'flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-lg text-[10px] font-medium transition-colors',
                      isActive
                        ? 'text-[#1E40AF] bg-[#EFF6FF]'
                        : 'text-slate-500 hover:text-[#1E3A8A]'
                    )
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate max-w-full">{item.label.split(' ')[0]}</span>
                </NavLink>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}
