import { PeriodStatus, Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';

export const periodsRepository = {
  findAll(status?: PeriodStatus) {
    return prisma.internshipPeriod.findMany({
      where: status ? { status } : undefined,
      orderBy: { startDate: 'desc' },
      include: {
        _count: {
          select: { positions: true, applications: true },
        },
      },
    });
  },

  findById(id: string) {
    return prisma.internshipPeriod.findUnique({
      where: { id },
      include: {
        _count: {
          select: { positions: true, applications: true },
        },
      },
    });
  },

  create(data: Prisma.InternshipPeriodCreateInput) {
    return prisma.internshipPeriod.create({ data });
  },

  update(id: string, data: Prisma.InternshipPeriodUpdateInput) {
    return prisma.internshipPeriod.update({ where: { id }, data });
  },

  delete(id: string) {
    return prisma.internshipPeriod.delete({ where: { id } });
  },
};
