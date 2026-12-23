import { Badge, type BadgeVariant } from './Badge';
import type {
  ApplicationStatus,
  PeriodStatus,
  WeeklyReportStatus,
  WorkMode,
} from '@/types';

const appStatusMap: Record<ApplicationStatus, { label: string; variant: BadgeVariant }> = {
  PENDING: { label: 'Chờ DN duyệt', variant: 'warning' },
  COMPANY_APPROVED: { label: 'DN đã duyệt', variant: 'info' },
  COMPANY_REJECTED: { label: 'DN từ chối', variant: 'danger' },
  CONFIRMED: { label: 'Khoa đã xác nhận', variant: 'primary' },
  IN_PROGRESS: { label: 'Đang thực tập', variant: 'primary' },
  COMPLETED: { label: 'Hoàn thành', variant: 'success' },
  CANCELLED: { label: 'Đã hủy', variant: 'default' },
};

const periodStatusMap: Record<PeriodStatus, { label: string; variant: BadgeVariant }> = {
  UPCOMING: { label: 'Sắp mở', variant: 'default' },
  OPEN: { label: 'Đang mở đăng ký', variant: 'success' },
  IN_PROGRESS: { label: 'Đang diễn ra', variant: 'primary' },
  CLOSED: { label: 'Đã đóng', variant: 'outline' },
};

const reportStatusMap: Record<WeeklyReportStatus, { label: string; variant: BadgeVariant }> = {
  SUBMITTED: { label: 'Đã nộp', variant: 'info' },
  REVIEWED: { label: 'Đã duyệt', variant: 'success' },
  REVISION_REQUIRED: { label: 'Cần bổ sung', variant: 'warning' },
};

const workModeMap: Record<WorkMode, string> = {
  ONSITE: 'Tại văn phòng',
  HYBRID: 'Hybrid',
  REMOTE: 'Từ xa',
};

export function ApplicationStatusBadge({ status }: { status: ApplicationStatus }) {
  const cfg = appStatusMap[status] ?? { label: status, variant: 'default' as BadgeVariant };
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}

export function PeriodStatusBadge({ status }: { status: PeriodStatus }) {
  const cfg = periodStatusMap[status] ?? { label: status, variant: 'default' as BadgeVariant };
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}

export function WeeklyReportStatusBadge({ status }: { status: WeeklyReportStatus }) {
  const cfg = reportStatusMap[status] ?? { label: status, variant: 'default' as BadgeVariant };
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}

export function WorkModeBadge({ mode }: { mode: WorkMode }) {
  return <Badge variant="outline">{workModeMap[mode] ?? mode}</Badge>;
}
