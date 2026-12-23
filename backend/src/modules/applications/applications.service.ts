import { ApplicationStatus, Prisma, Role } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AuthPayload } from '../../middlewares/auth';
import { ApiError } from '../../utils/apiError';
import { applicationsRepository } from './applications.repository';

export const applicationsService = {
  async list(
    query: {
      periodId?: string;
      status?: ApplicationStatus;
      companyId?: string;
      lecturerId?: string;
      page: number;
      limit: number;
    },
    user: AuthPayload
  ) {
    const where: Prisma.ApplicationWhereInput = {
      ...(query.periodId ? { periodId: query.periodId } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.companyId ? { position: { companyId: query.companyId } } : {}),
      ...(query.lecturerId ? { lecturerId: query.lecturerId } : {}),
    };

    if (user.role === Role.STUDENT) {
      const student = await prisma.studentProfile.findUnique({ where: { userId: user.userId } });
      if (!student) return { items: [], meta: { page: query.page, limit: query.limit, total: 0, totalPages: 0 } };
      where.studentId = student.id;
    } else if (user.role === Role.COMPANY) {
      const company = await prisma.company.findUnique({ where: { userId: user.userId } });
      if (!company) return { items: [], meta: { page: query.page, limit: query.limit, total: 0, totalPages: 0 } };
      where.position = { companyId: company.id };
    } else if (user.role === Role.LECTURER && !query.lecturerId) {
      const lecturer = await prisma.lecturerProfile.findUnique({ where: { userId: user.userId } });
      if (lecturer) {
        where.lecturerId = lecturer.id;
      }
    }

    const { items, total } = await applicationsRepository.findMany({
      where,
      page: query.page,
      limit: query.limit,
    });

    return {
      items,
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  },

  async getById(id: string, user: AuthPayload) {
    const app = await applicationsRepository.findById(id);
    if (!app) throw ApiError.notFound('Application not found');

    if (user.role === Role.STUDENT && app.student.userId !== user.userId) {
      throw ApiError.forbidden('You can only view your own application');
    }
    if (user.role === Role.COMPANY && app.position.company.userId !== user.userId) {
      throw ApiError.forbidden('You can only view applications to your company');
    }
    return app;
  },

  async apply(body: { positionId: string; cvUrl?: string; coverLetter?: string }, user: AuthPayload) {
    const student = await prisma.studentProfile.findUnique({ where: { userId: user.userId } });
    if (!student) throw ApiError.badRequest('Student profile not found');

    const position = await prisma.internshipPosition.findUnique({
      where: { id: body.positionId },
    });
    if (!position || !position.isActive) {
      throw ApiError.notFound('Internship position is not available');
    }
    if (position.filledCount >= position.quota) {
      throw ApiError.badRequest('This position has reached its quota');
    }

    return applicationsRepository.create({
      studentId: student.id,
      positionId: position.id,
      periodId: position.periodId,
      cvUrl: body.cvUrl || student.cvUrl,
      coverLetter: body.coverLetter,
      status: ApplicationStatus.PENDING,
    });
  },

  async companyDecision(
    id: string,
    body: { status: ApplicationStatus; companyNote?: string; mentorId?: string },
    user: AuthPayload
  ) {
    const app = await applicationsRepository.findById(id);
    if (!app) throw ApiError.notFound('Application not found');

    if (user.role === Role.COMPANY && app.position.company.userId !== user.userId) {
      throw ApiError.forbidden('You can only review applications for your company');
    }

    return applicationsRepository.update(id, {
      status: body.status,
      companyNote: body.companyNote,
      mentorId: body.mentorId,
    });
  },

  async facultyConfirm(
    id: string,
    body: { status: ApplicationStatus; lecturerId?: string; facultyNote?: string },
    user: AuthPayload
  ) {
    const app = await applicationsRepository.findById(id);
    if (!app) throw ApiError.notFound('Application not found');

    let lecturerId = body.lecturerId;
    if (!lecturerId && user.role === Role.LECTURER) {
      const lecturer = await prisma.lecturerProfile.findUnique({ where: { userId: user.userId } });
      lecturerId = lecturer?.id;
    }

    const updated = await applicationsRepository.update(id, {
      status: body.status,
      lecturerId: lecturerId ?? app.lecturerId,
      facultyNote: body.facultyNote,
    });

    await applicationsRepository.syncPositionFilledCount(app.positionId);
    return updated;
  },

  async cancel(id: string, user: AuthPayload) {
    const app = await applicationsRepository.findById(id);
    if (!app) throw ApiError.notFound('Application not found');

    if (user.role === Role.STUDENT && app.student.userId !== user.userId) {
      throw ApiError.forbidden('You can only cancel your own application');
    }

    const updated = await applicationsRepository.update(id, {
      status: ApplicationStatus.CANCELLED,
    });
    await applicationsRepository.syncPositionFilledCount(app.positionId);
    return updated;
  },
};
