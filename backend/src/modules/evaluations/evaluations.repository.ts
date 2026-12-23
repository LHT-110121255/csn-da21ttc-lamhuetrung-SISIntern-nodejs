import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';

export const evaluationsRepository = {
  findMany(where: Prisma.EvaluationWhereInput) {
    return prisma.evaluation.findMany({
      where,
      orderBy: { evaluatedAt: 'desc' },
      include: {
        application: {
          include: {
            student: { include: { user: { select: { fullName: true, email: true } } } },
            position: { include: { company: { select: { name: true, province: true } } } },
            period: { select: { id: true, code: true, name: true } },
          },
        },
      },
    });
  },

  findByApplicationId(applicationId: string) {
    return prisma.evaluation.findUnique({ where: { applicationId } });
  },

  upsert(applicationId: string, data: Prisma.EvaluationUncheckedCreateWithoutApplicationInput) {
    return prisma.evaluation.upsert({
      where: { applicationId },
      create: { applicationId, ...data },
      update: { ...data, evaluatedAt: new Date() },
    });
  },
};
