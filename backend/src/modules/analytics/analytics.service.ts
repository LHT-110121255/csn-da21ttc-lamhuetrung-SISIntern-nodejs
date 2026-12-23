import { ApplicationStatus, WeeklyReportStatus } from '@prisma/client';
import { prisma } from '../../config/prisma';

const PLACED_STATUSES: ApplicationStatus[] = [
  ApplicationStatus.CONFIRMED,
  ApplicationStatus.IN_PROGRESS,
  ApplicationStatus.COMPLETED,
];

export const analyticsService = {
  async getOverview(periodId?: string) {
    const appWhere = periodId ? { periodId } : {};
    const posWhere = periodId ? { periodId, isActive: true } : { isActive: true };

    const [
      totalStudents,
      companies,
      positions,
      applications,
      weeklyReports,
      evaluations,
    ] = await Promise.all([
      prisma.studentProfile.count(),
      prisma.company.findMany({
        select: { id: true, province: true },
      }),
      prisma.internshipPosition.findMany({
        where: posWhere,
        select: {
          id: true,
          companyId: true,
          quota: true,
          filledCount: true,
          requiredSkills: true,
          company: { select: { province: true } },
        },
      }),
      prisma.application.findMany({
        where: appWhere,
        select: {
          id: true,
          studentId: true,
          status: true,
          position: { select: { company: { select: { province: true } } } },
        },
      }),
      prisma.weeklyReport.findMany({
        where: periodId ? { application: { periodId } } : undefined,
        select: { weekNumber: true, status: true },
      }),
      prisma.evaluation.findMany({
        where: periodId ? { application: { periodId } } : undefined,
        select: { finalScore: true, grade: true },
      }),
    ]);

    const placedStudentIds = new Set(
      applications
        .filter((a) => PLACED_STATUSES.includes(a.status))
        .map((a) => a.studentId)
    );
    const placedStudents = placedStudentIds.size;
    const placementRate =
      totalStudents > 0 ? Number(((placedStudents / totalStudents) * 100).toFixed(1)) : 0;

    const scoredEvals = evaluations.filter((e) => e.finalScore !== null);
    const avgFinalScore =
      scoredEvals.length > 0
        ? Number(
            (
              scoredEvals.reduce((sum, e) => sum + (e.finalScore ?? 0), 0) /
              scoredEvals.length
            ).toFixed(2)
          )
        : 0;

    // By province
    const provinceMap = new Map<
      string,
      { province: string; companies: number; students: number; openSlots: number }
    >();
    for (const c of companies) {
      const entry = provinceMap.get(c.province) ?? {
        province: c.province,
        companies: 0,
        students: 0,
        openSlots: 0,
      };
      entry.companies += 1;
      provinceMap.set(c.province, entry);
    }
    for (const p of positions) {
      const prov = p.company.province;
      const entry = provinceMap.get(prov) ?? {
        province: prov,
        companies: 0,
        students: 0,
        openSlots: 0,
      };
      entry.openSlots += Math.max(0, p.quota - p.filledCount);
      provinceMap.set(prov, entry);
    }
    for (const a of applications) {
      if (!PLACED_STATUSES.includes(a.status)) continue;
      const prov = a.position.company.province;
      const entry = provinceMap.get(prov) ?? {
        province: prov,
        companies: 0,
        students: 0,
        openSlots: 0,
      };
      entry.students += 1;
      provinceMap.set(prov, entry);
    }

    // By skill
    const skillCount = new Map<string, number>();
    for (const p of positions) {
      for (const s of p.requiredSkills) {
        skillCount.set(s, (skillCount.get(s) ?? 0) + 1);
      }
    }
    const bySkill = Array.from(skillCount.entries())
      .map(([skill, count]) => ({ skill, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 12);

    // Weekly report progress
    const weekMap = new Map<
      number,
      { weekNumber: number; submitted: number; reviewed: number; revisionRequired: number }
    >();
    for (const r of weeklyReports) {
      const entry = weekMap.get(r.weekNumber) ?? {
        weekNumber: r.weekNumber,
        submitted: 0,
        reviewed: 0,
        revisionRequired: 0,
      };
      if (r.status === WeeklyReportStatus.SUBMITTED) entry.submitted += 1;
      else if (r.status === WeeklyReportStatus.REVIEWED) entry.reviewed += 1;
      else if (r.status === WeeklyReportStatus.REVISION_REQUIRED) entry.revisionRequired += 1;
      weekMap.set(r.weekNumber, entry);
    }
    const weeklyProgress = Array.from(weekMap.values()).sort(
      (a, b) => a.weekNumber - b.weekNumber
    );

    // Evaluation distribution
    const gradeOrder = ['A+', 'A', 'B+', 'B', 'C+', 'C', 'D', 'F'];
    const gradeCounts = new Map<string, number>(gradeOrder.map((g) => [g, 0]));
    for (const e of evaluations) {
      if (e.grade) {
        gradeCounts.set(e.grade, (gradeCounts.get(e.grade) ?? 0) + 1);
      }
    }
    const evaluationDistribution = gradeOrder.map((grade) => ({
      grade,
      count: gradeCounts.get(grade) ?? 0,
    }));

    // Application status distribution
    const statusCounts = new Map<string, number>();
    for (const a of applications) {
      statusCounts.set(a.status, (statusCounts.get(a.status) ?? 0) + 1);
    }
    const statusDistribution = Array.from(statusCounts.entries()).map(([status, count]) => ({
      status,
      count,
    }));

    return {
      summary: {
        totalStudents,
        placedStudents,
        placementRate,
        totalCompanies: companies.length,
        openPositions: positions.length,
        totalApplications: applications.length,
        avgFinalScore,
      },
      byProvince: Array.from(provinceMap.values()).sort((a, b) => b.companies - a.companies),
      bySkill,
      weeklyProgress,
      evaluationDistribution,
      statusDistribution,
    };
  },
};
