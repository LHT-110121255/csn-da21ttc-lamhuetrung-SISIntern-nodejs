import { Prisma, Role } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AuthPayload } from '../../middlewares/auth';
import { ApiError } from '../../utils/apiError';
import { evaluationsRepository } from './evaluations.repository';

function computeGrade(score: number): string {
  if (score >= 9.0) return 'A+';
  if (score >= 8.5) return 'A';
  if (score >= 8.0) return 'B+';
  if (score >= 7.0) return 'B';
  if (score >= 6.5) return 'C+';
  if (score >= 5.5) return 'C';
  if (score >= 4.0) return 'D';
  return 'F';
}

export const evaluationsService = {
  list(query: { applicationId?: string; periodId?: string }, user: AuthPayload) {
    const where: Prisma.EvaluationWhereInput = {
      ...(query.applicationId ? { applicationId: query.applicationId } : {}),
      ...(query.periodId ? { application: { periodId: query.periodId } } : {}),
    };

    if (user.role === Role.STUDENT) {
      where.application = { ...where.application as object, student: { userId: user.userId } };
    } else if (user.role === Role.COMPANY) {
      where.application = {
        ...(where.application as object),
        position: { company: { userId: user.userId } },
      };
    } else if (user.role === Role.LECTURER) {
      where.application = { ...where.application as object, lecturer: { userId: user.userId } };
    }

    return evaluationsRepository.findMany(where);
  },

  async upsert(
    applicationId: string,
    body: {
      companyScore?: number;
      companyComment?: string;
      lecturerScore?: number;
      lecturerComment?: string;
    },
    user: AuthPayload
  ) {
    const app = await prisma.application.findUnique({
      where: { id: applicationId },
      include: { position: { include: { company: true } } },
    });
    if (!app) throw ApiError.notFound('Application not found');

    if (user.role === Role.COMPANY && app.position.company.userId !== user.userId) {
      throw ApiError.forbidden('You can only evaluate interns at your company');
    }

    const existing = await evaluationsRepository.findByApplicationId(applicationId);
    const companyScore =
      user.role === Role.COMPANY || user.role === Role.ADMIN
        ? body.companyScore ?? existing?.companyScore ?? null
        : existing?.companyScore ?? null;
    const lecturerScore =
      user.role === Role.LECTURER || user.role === Role.ADMIN
        ? body.lecturerScore ?? existing?.lecturerScore ?? null
        : existing?.lecturerScore ?? null;

    let finalScore: number | null = existing?.finalScore ?? null;
    let grade: string | null = existing?.grade ?? null;

    if (companyScore !== null && lecturerScore !== null) {
      finalScore = Number((companyScore * 0.5 + lecturerScore * 0.5).toFixed(2));
      grade = computeGrade(finalScore);
    }

    return evaluationsRepository.upsert(applicationId, {
      companyScore,
      companyComment:
        user.role === Role.COMPANY || user.role === Role.ADMIN
          ? body.companyComment ?? existing?.companyComment
          : existing?.companyComment,
      lecturerScore,
      lecturerComment:
        user.role === Role.LECTURER || user.role === Role.ADMIN
          ? body.lecturerComment ?? existing?.lecturerComment
          : existing?.lecturerComment,
      finalScore,
      grade,
    });
  },
};
