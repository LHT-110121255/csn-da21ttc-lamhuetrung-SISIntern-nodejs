export type Role = 'ADMIN' | 'LECTURER' | 'COMPANY' | 'STUDENT';

export type PeriodStatus = 'UPCOMING' | 'OPEN' | 'IN_PROGRESS' | 'CLOSED';
export type WorkMode = 'ONSITE' | 'HYBRID' | 'REMOTE';
export type ApplicationStatus =
  | 'PENDING'
  | 'COMPANY_APPROVED'
  | 'COMPANY_REJECTED'
  | 'CONFIRMED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED';
export type WeeklyReportStatus = 'SUBMITTED' | 'REVIEWED' | 'REVISION_REQUIRED';
export type TargetRole = 'ALL' | 'STUDENT' | 'LECTURER' | 'COMPANY';

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  meta?: {
    total?: number;
    page?: number;
    limit?: number;
    totalPages?: number;
  };
}

export interface StudentProfile {
  id?: string;
  userId: string;
  studentCode: string;
  className?: string | null;
  major?: string | null;
  gpa?: number | null;
  skills: string[];
  cvUrl?: string | null;
  bio?: string | null;
}

export interface LecturerProfile {
  id?: string;
  userId: string;
  lecturerCode: string;
  department?: string | null;
  title?: string | null;
}

export interface Company {
  id: string;
  userId?: string;
  companyCode?: string;
  name: string;
  taxCode?: string | null;
  address: string;
  province: string;
  district?: string | null;
  latitude: number;
  longitude: number;
  website?: string | null;
  description?: string | null;
  logoUrl?: string | null;
  isVerified: boolean;
  mentors?: CompanyMentor[];
  positions?: InternshipPosition[];
  _count?: {
    positions?: number;
    mentors?: number;
  };
}

export interface CompanyMentor {
  id: string;
  companyId: string;
  fullName: string;
  title?: string | null;
  email: string;
  phone?: string | null;
}

export interface User {
  id: string;
  email: string;
  fullName: string;
  phone?: string | null;
  avatarUrl?: string | null;
  role: Role;
  isActive: boolean;
  createdAt?: string;
  permissions?: string[];
  studentProfile?: StudentProfile | null;
  lecturerProfile?: LecturerProfile | null;
  company?: Company | null;
}

export interface Permission {
  id: string;
  module: string;
  action: string;
  code: string;
  name: string;
  description?: string | null;
  createdAt?: string;
}

export interface RbacMatrix {
  roles: Role[];
  permissions: Permission[];
  assignments: Record<Role, string[]>;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  user: User;
}

export interface InternshipPeriod {
  id: string;
  code: string;
  name: string;
  startDate: string;
  endDate: string;
  registrationDeadline: string;
  status: PeriodStatus;
  _count?: {
    positions?: number;
    applications?: number;
  };
}

export interface InternshipPosition {
  id: string;
  companyId: string;
  periodId: string;
  title: string;
  description?: string | null;
  requiredSkills: string[];
  quota: number;
  filledCount: number;
  allowance?: number | null;
  workMode: WorkMode;
  isActive: boolean;
  company?: Company;
  period?: InternshipPeriod;
  _count?: {
    applications?: number;
  };
}

export interface Application {
  id: string;
  studentId: string;
  positionId: string;
  periodId: string;
  lecturerId?: string | null;
  mentorId?: string | null;
  cvUrl?: string | null;
  coverLetter?: string | null;
  status: ApplicationStatus;
  companyNote?: string | null;
  facultyNote?: string | null;
  createdAt: string;
  updatedAt: string;
  student?: User;
  lecturer?: User | null;
  mentor?: CompanyMentor | null;
  position?: InternshipPosition;
  period?: InternshipPeriod;
  weeklyReports?: WeeklyReport[];
  finalReport?: FinalReport | null;
  evaluation?: Evaluation | null;
}

export interface WeeklyReport {
  id: string;
  applicationId: string;
  weekNumber: number;
  title: string;
  content: string;
  attachmentUrl?: string | null;
  externalLink?: string | null;
  status: WeeklyReportStatus;
  lecturerFeedback?: string | null;
  mentorFeedback?: string | null;
  submittedAt: string;
  application?: Application;
}

export interface FinalReport {
  id: string;
  applicationId: string;
  title: string;
  summary?: string | null;
  fileUrl?: string | null;
  externalLink?: string | null;
  submittedAt: string;
  application?: Application;
}

export interface Evaluation {
  id: string;
  applicationId: string;
  companyScore?: number | null;
  companyComment?: string | null;
  lecturerScore?: number | null;
  lecturerComment?: string | null;
  finalScore?: number | null;
  grade?: string | null;
  evaluatedAt?: string | null;
  application?: Application;
}

export interface Announcement {
  id: string;
  authorId: string;
  title: string;
  content: string;
  targetRole: TargetRole;
  isPinned: boolean;
  createdAt: string;
  author?: Pick<User, 'id' | 'fullName' | 'role'>;
}
