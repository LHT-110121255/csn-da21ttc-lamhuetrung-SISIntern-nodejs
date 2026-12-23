export interface AnalyticsSummary {
  totalStudents: number;
  placedStudents: number;
  placementRate: number;
  activeCompanies: number;
  totalPositions: number;
  openSlots: number;
  weeklyReportsSubmitted: number;
  averageFinalScore: number | null;
}

export interface StatusDistributionItem {
  status: string;
  label: string;
  count: number;
}

export interface ProvinceStatItem {
  province: string;
  students: number;
  companies: number;
}

export interface SkillStatItem {
  skill: string;
  count: number;
}

export interface WeeklyProgressItem {
  week: number;
  label: string;
  submitted: number;
  reviewed: number;
}

export interface AnalyticsOverviewData {
  summary: AnalyticsSummary;
  statusDistribution: StatusDistributionItem[];
  byProvince: ProvinceStatItem[];
  bySkill: SkillStatItem[];
  weeklyProgress: WeeklyProgressItem[];
}

const STATUS_LABEL_MAP: Record<string, string> = {
  PENDING: 'Chờ duyệt',
  COMPANY_APPROVED: 'DN đã duyệt',
  COMPANY_REJECTED: 'DN từ chối',
  CONFIRMED: 'Khoa xác nhận',
  IN_PROGRESS: 'Đang thực tập',
  COMPLETED: 'Hoàn thành',
  CANCELLED: 'Đã hủy',
  UNPLACED: 'Chưa đăng ký',
};

function toNumber(v: unknown, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

/**
 * Normalizes GET /api/analytics/overview into a strictly typed structure.
 */
export function normalizeAnalyticsOverview(raw: unknown): AnalyticsOverviewData {
  const payload = (
    raw && typeof raw === 'object' && 'data' in raw
      ? (raw as { data: unknown }).data
      : raw
  ) as Record<string, unknown> | undefined;

  const s = (payload?.summary ?? payload ?? {}) as Record<string, unknown>;

  const totalStudents = toNumber(s.totalStudents ?? s.studentsCount);
  const placedStudents = toNumber(s.placedStudents ?? s.confirmedApplications);
  const placementRate =
    s.placementRate != null
      ? toNumber(s.placementRate)
      : totalStudents > 0
        ? Math.round((placedStudents / totalStudents) * 1000) / 10
        : 0;

  const summary: AnalyticsSummary = {
    totalStudents,
    placedStudents,
    placementRate,
    activeCompanies: toNumber(s.activeCompanies ?? s.totalCompanies ?? s.companiesCount),
    totalPositions: toNumber(s.totalPositions ?? s.positionsCount),
    openSlots: toNumber(s.openSlots ?? s.remainingSlots),
    weeklyReportsSubmitted: toNumber(
      s.weeklyReportsSubmitted ?? s.totalWeeklyReports ?? s.weeklyReportsCount
    ),
    averageFinalScore:
      s.averageFinalScore != null ? toNumber(s.averageFinalScore) : null,
  };

  // Placement status distribution
  const rawStatus = Array.isArray(payload?.statusDistribution)
    ? (payload?.statusDistribution as Record<string, unknown>[])
    : [];
  const statusDistribution: StatusDistributionItem[] = rawStatus.map((item) => {
    const code = String(item.status ?? item.name ?? 'UNKNOWN');
    return {
      status: code,
      label: String(item.label ?? STATUS_LABEL_MAP[code] ?? code),
      count: toNumber(item.count ?? item.value),
    };
  });

  // By province
  const rawProvince = Array.isArray(payload?.byProvince)
    ? (payload?.byProvince as Record<string, unknown>[])
    : [];
  const byProvince: ProvinceStatItem[] = rawProvince.map((item) => ({
    province: String(item.province ?? item.name ?? 'Khác'),
    students: toNumber(item.students ?? item.studentCount ?? item.applicationsCount),
    companies: toNumber(item.companies ?? item.companyCount),
  }));

  // By skill
  const rawSkill = Array.isArray(payload?.bySkill)
    ? (payload?.bySkill as Record<string, unknown>[])
    : [];
  const bySkill: SkillStatItem[] = rawSkill
    .map((item) => ({
      skill: String(item.skill ?? item.name ?? ''),
      count: toNumber(item.count ?? item.value ?? item.demand),
    }))
    .filter((item) => item.skill.length > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  // Weekly progress
  const rawWeekly = Array.isArray(payload?.weeklyProgress)
    ? (payload?.weeklyProgress as Record<string, unknown>[])
    : [];
  const weeklyProgress: WeeklyProgressItem[] = rawWeekly
    .map((item, idx) => {
      const weekNum = toNumber(item.week ?? item.weekNumber, idx + 1);
      return {
        week: weekNum,
        label: String(item.label ?? `Tuần ${weekNum}`),
        submitted: toNumber(item.submitted ?? item.total ?? item.count),
        reviewed: toNumber(item.reviewed ?? item.approved),
      };
    })
    .sort((a, b) => a.week - b.week);

  return {
    summary,
    statusDistribution,
    byProvince,
    bySkill,
    weeklyProgress,
  };
}
