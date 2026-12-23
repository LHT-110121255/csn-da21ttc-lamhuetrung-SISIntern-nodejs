import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';

export const reportsRepository = {
  findWeekly(where: Prisma.WeeklyReportWhereInput) {
    return prisma.weeklyReport.findMany({
      where,
      orderBy: [{ weekNumber: 'asc' }, { submittedAt: 'desc' }],
      include: {
        application: {
          include: {
            student: { include: { user: { select: { fullName: true, email: true } } } },
            position: { include: { company: { select: { name: true } } } },
          },
        },
      },
    });
  },

  upsertWeekly(data: {
    applicationId: string;
    weekNumber: number;
    title: string;
    content: string;
    attachmentUrl?: string;
    externalLink?: string;
  }) {
    return prisma.weeklyReport.upsert({
      where: {
        applicationId_weekNumber: {
          applicationId: data.applicationId,
          weekNumber: data.weekNumber,
        },
      },
      create: data,
      update: {
        title: data.title,
        content: data.content,
        attachmentUrl: data.attachmentUrl,
        externalLink: data.externalLink,
        status: 'SUBMITTED',
        submittedAt: new Date(),
      },
    });
  },

  updateWeekly(id: string, data: Prisma.WeeklyReportUpdateInput) {
    return prisma.weeklyReport.update({ where: { id }, data });
  },

  findWeeklyById(id: string) {
    return prisma.weeklyReport.findUnique({ where: { id } });
  },

  findFinal(where: Prisma.FinalReportWhereInput) {
    return prisma.finalReport.findMany({
      where,
      orderBy: { submittedAt: 'desc' },
      include: {
        application: {
          include: {
            student: { include: { user: { select: { fullName: true, email: true } } } },
            position: { include: { company: { select: { name: true } } } },
          },
        },
      },
    });
  },

  upsertFinal(data: {
    applicationId: string;
    title: string;
    summary: string;
    fileUrl?: string;
    externalLink?: string;
  }) {
    return prisma.finalReport.upsert({
      where: { applicationId: data.applicationId },
      create: data,
      update: {
        title: data.title,
        summary: data.summary,
        fileUrl: data.fileUrl,
        externalLink: data.externalLink,
        submittedAt: new Date(),
      },
    });
  },
};
