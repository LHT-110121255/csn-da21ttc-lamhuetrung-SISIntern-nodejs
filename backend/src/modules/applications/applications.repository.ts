import { ApplicationStatus, Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';

const applicationInclude = {
  student: {
    include: {
      user: { select: { id: true, fullName: true, email: true, phone: true, avatarUrl: true } },
    },
  },
  position: {
    include: {
      company: {
        select: {
          id: true,
          companyCode: true,
          name: true,
          province: true,
          address: true,
          userId: true,
        },
      },
    },
  },
  period: { select: { id: true, code: true, name: true, status: true } },
  lecturer: {
    include: {
      user: { select: { id: true, fullName: true, email: true } },
    },
  },
  mentor: true,
  evaluation: true,
  finalReport: true,
  _count: { select: { weeklyReports: true } },
} satisfies Prisma.ApplicationInclude;

export const applicationsRepository = {
  async findMany(params: {
    where: Prisma.ApplicationWhereInput;
    page: number;
    limit: number;
  }) {
    const [items, total] = await Promise.all([
      prisma.application.findMany({
        where: params.where,
        skip: (params.page - 1) * params.limit,
        take: params.limit,
        orderBy: { createdAt: 'desc' },
        include: applicationInclude,
      }),
      prisma.application.count({ where: params.where }),
    ]);
    return { items, total };
  },

  findById(id: string) {
    return prisma.application.findUnique({
      where: { id },
      include: {
        ...applicationInclude,
        weeklyReports: { orderBy: { weekNumber: 'asc' } },
      },
    });
  },

  create(data: Prisma.ApplicationUncheckedCreateInput) {
    return prisma.application.create({
      data,
      include: applicationInclude,
    });
  },

  update(id: string, data: Prisma.ApplicationUncheckedUpdateInput) {
    return prisma.application.update({
      where: { id },
      data,
      include: applicationInclude,
    });
  },

  async syncPositionFilledCount(positionId: string) {
    const count = await prisma.application.count({
      where: {
        positionId,
        status: {
          in: [
            ApplicationStatus.CONFIRMED,
            ApplicationStatus.IN_PROGRESS,
            ApplicationStatus.COMPLETED,
          ],
        },
      },
    });
    await prisma.internshipPosition.update({
      where: { id: positionId },
      data: { filledCount: count },
    });
  },
};
