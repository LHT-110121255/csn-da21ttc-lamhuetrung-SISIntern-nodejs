import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { AppLayout } from '@/components/layout/AppLayout';
import { LoadingState } from '@/components/ui/States';
import { LoginPage } from '@/pages/LoginPage';
import { AnnouncementsPage } from '@/pages/AnnouncementsPage';
import { ProfilePage } from '@/pages/ProfilePage';
import { StudentPositionsPage } from '@/pages/student/StudentPositionsPage';
import { MyInternshipPage } from '@/pages/student/MyInternshipPage';
import { CompanyPositionsPage } from '@/pages/company/CompanyPositionsPage';
import { CompanyApplicationsPage } from '@/pages/company/CompanyApplicationsPage';
import { CompanyMentorsPage } from '@/pages/company/CompanyMentorsPage';
import { LecturerStudentsPage } from '@/pages/lecturer/LecturerStudentsPage';
import { LecturerReportsPage } from '@/pages/lecturer/LecturerReportsPage';
import { AdminPeriodsPage } from '@/pages/admin/AdminPeriodsPage';
import { AdminApplicationsPage } from '@/pages/admin/AdminApplicationsPage';
import { AdminCompaniesPage } from '@/pages/admin/AdminCompaniesPage';
import { AdminUsersPage } from '@/pages/admin/AdminUsersPage';
import { AdminRbacPage } from '@/pages/admin/AdminRbacPage';
import { CompanyMapPage } from '@/features/gis/CompanyMapPage';
import { AnalyticsDashboard } from '@/features/analytics/AnalyticsDashboard';
import type { Role } from '@/types';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
      refetchOnWindowFocus: false,
    },
  },
});

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC]">
        <LoadingState message="Đang khởi tạo phiên làm việc..." />
      </div>
    );
  }
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function RoleRoute({ roles, children }: { roles: Role[]; children: React.ReactNode }) {
  const { user } = useAuth();
  if (!user || !roles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }
  return <>{children}</>;
}

function AppRoutes() {
  const { isAuthenticated } = useAuth();

  return (
    <Routes>
      <Route
        path="/login"
        element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <LoginPage />}
      />
      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<AnalyticsDashboard />} />
        <Route path="/map" element={<CompanyMapPage />} />
        <Route path="/announcements" element={<AnnouncementsPage />} />
        <Route path="/profile" element={<ProfilePage />} />

        {/* Student */}
        <Route
          path="/student/positions"
          element={
            <RoleRoute roles={['STUDENT']}>
              <StudentPositionsPage />
            </RoleRoute>
          }
        />
        <Route
          path="/student/my-internship"
          element={
            <RoleRoute roles={['STUDENT']}>
              <MyInternshipPage />
            </RoleRoute>
          }
        />

        {/* Company */}
        <Route
          path="/company/positions"
          element={
            <RoleRoute roles={['COMPANY']}>
              <CompanyPositionsPage />
            </RoleRoute>
          }
        />
        <Route
          path="/company/applications"
          element={
            <RoleRoute roles={['COMPANY']}>
              <CompanyApplicationsPage />
            </RoleRoute>
          }
        />
        <Route
          path="/company/mentors"
          element={
            <RoleRoute roles={['COMPANY']}>
              <CompanyMentorsPage />
            </RoleRoute>
          }
        />

        {/* Lecturer */}
        <Route
          path="/lecturer/students"
          element={
            <RoleRoute roles={['LECTURER']}>
              <LecturerStudentsPage />
            </RoleRoute>
          }
        />
        <Route
          path="/lecturer/reports"
          element={
            <RoleRoute roles={['LECTURER']}>
              <LecturerReportsPage />
            </RoleRoute>
          }
        />

        {/* Admin */}
        <Route
          path="/admin/periods"
          element={
            <RoleRoute roles={['ADMIN']}>
              <AdminPeriodsPage />
            </RoleRoute>
          }
        />
        <Route
          path="/admin/applications"
          element={
            <RoleRoute roles={['ADMIN']}>
              <AdminApplicationsPage />
            </RoleRoute>
          }
        />
        <Route
          path="/admin/companies"
          element={
            <RoleRoute roles={['ADMIN']}>
              <AdminCompaniesPage />
            </RoleRoute>
          }
        />
        <Route
          path="/admin/users"
          element={
            <RoleRoute roles={['ADMIN']}>
              <AdminUsersPage />
            </RoleRoute>
          }
        />
        <Route
          path="/admin/rbac"
          element={
            <RoleRoute roles={['ADMIN']}>
              <AdminRbacPage />
            </RoleRoute>
          }
        />
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
        <Toaster position="top-right" richColors />
      </AuthProvider>
    </QueryClientProvider>
  );
}
