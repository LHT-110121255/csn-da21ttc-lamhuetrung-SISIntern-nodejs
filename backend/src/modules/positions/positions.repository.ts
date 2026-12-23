import { Prisma, WorkMode } from '@prisma/client';
import { prisma } from '../../config/prisma';

export const positionsRepository = {
  async findMany(params: {
    periodId?: string;
    companyId?: string;
    workMode?: WorkMode;
    skill?: string;
    search?: string;
    isActive?: boolean;
    page: number;
    limit: number;
  }) {
    const where: Prisma.InternshipPositionWhereInput = {
      ...(params.periodId ? { periodId: params.periodId } : {}),
      ...(params.companyId ? { companyId: params.companyId } : {}),
      ...(params.workMode ? { workMode: params.workMode } : {}),
      ...(params.isActive !== undefined ? { isActive: params.isActive } : {}),
      ...(params.skill ? { requiredSkills: { has: params.skill } } : {}),
      ...(params.search
        ? {
            OR: [
              { title: { contains: params.search, mode: 'insensitive' } },
              { description: { contains: params.search, mode: 'insensitive' } },
              { company: { name: { contains: params.search, mode: 'insensitive' } } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      prisma.internshipPosition.findMany({
        where,
        skip: (params.page - 1) * params.limit,
        take: params.limit,
        orderBy: { createdAt: 'desc' },
        include: {
          company: {
            select: {
              id: true,
              companyCode: true,
              name: true,
              province: true,
              district: true,
              address: true,
              logoUrl: true,
              isVerified: true,
            },
          },
          period: { select: { id: true, code: true, name: true, status: true } },
          _count: { select: { applications: true } },
        },
      }),
      prisma.internshipPosition.count({ where }),
    ]);

    return { items, total };
  },

  findById(id: string) {
    return prisma.internshipPosition.findUnique({
      where: { id },
      include: {
        company: { include: { mentors: true } },
        period: true,
        _count: { select: { applications: true } },
      },
    });
  },

  create(data: Prisma.InternshipPositionUncheckedCreateInput) {
    return prisma.internshipPosition.create({
      data,
      include: { company: true, period: true },
    });
  },

  update(id: string, data: Prisma.InternshipPositionUpdateInput) {
    return prisma.internshipPosition.update({
      where: { id },
      data,
      include: { company: true, period: true },
    });
  },

  delete(id: string) {
    return prisma.internshipPosition.delete({ where: { id } });
  },
};
