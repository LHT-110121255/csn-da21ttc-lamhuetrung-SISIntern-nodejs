import { Prisma, Role, WeeklyReportStatus } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AuthPayload } from '../../middlewares/auth';
import { ApiError } from '../../utils/apiError';
import { reportsRepository } from './reports.repository';

export const reportsService = {
  async listWeekly(applicationId: string | undefined, user: AuthPayload) {
    const where: Prisma.WeeklyReportWhereInput = applicationId ? { applicationId } : {};

    if (user.role === Role.STUDENT) {
      where.application = { student: { userId: user.userId } };
    } else if (user.role === Role.COMPANY) {
      where.application = { position: { company: { userId: user.userId } } };
    } else if (user.role === Role.LECTURER) {
      where.application = { lecturer: { userId: user.userId } };
    }

    return reportsRepository.findWeekly(where);
  },

  async submitWeekly(
    body: {
      applicationId: string;
      weekNumber: number;
      title: string;
      content: string;
      attachmentUrl?: string;
      externalLink?: string;
    },
    user: AuthPayload
  ) {
    const app = await prisma.application.findUnique({
      where: { id: body.applicationId },
      include: { student: true },
    });
    if (!app) throw ApiError.notFound('Application not found');
    if (user.role === Role.STUDENT && app.student.userId !== user.userId) {
      throw ApiError.forbidden('You can only submit reports for your own internship');
    }

    return reportsRepository.upsertWeekly(body);
  },

  async reviewWeekly(
    id: string,
    body: { status: WeeklyReportStatus; lecturerFeedback?: string; mentorFeedback?: string }
  ) {
    const existing = await reportsRepository.findWeeklyById(id);
    if (!existing) throw ApiError.notFound('Weekly report not found');

    return reportsRepository.updateWeekly(id, {
      status: body.status,
      ...(body.lecturerFeedback !== undefined ? { lecturerFeedback: body.lecturerFeedback } : {}),
      ...(body.mentorFeedback !== undefined ? { mentorFeedback: body.mentorFeedback } : {}),
    });
  },

  async listFinal(applicationId: string | undefined, user: AuthPayload) {
    const where: Prisma.FinalReportWhereInput = applicationId ? { applicationId } : {};
    if (user.role === Role.STUDENT) {
      where.application = { student: { userId: user.userId } };
    } else if (user.role === Role.COMPANY) {
      where.application = { position: { company: { userId: user.userId } } };
    } else if (user.role === Role.LECTURER) {
      where.application = { lecturer: { userId: user.userId } };
    }
    return reportsRepository.findFinal(where);
  },

  async submitFinal(
    body: {
      applicationId: string;
      title: string;
      summary: string;
      fileUrl?: string;
      externalLink?: string;
    },
    user: AuthPayload
  ) {
    const app = await prisma.application.findUnique({
      where: { id: body.applicationId },
      include: { student: true },
    });
    if (!app) throw ApiError.notFound('Application not found');
    if (user.role === Role.STUDENT && app.student.userId !== user.userId) {
      throw ApiError.forbidden('You can only submit final report for your own internship');
    }

    return reportsRepository.upsertFinal(body);
  },
};
