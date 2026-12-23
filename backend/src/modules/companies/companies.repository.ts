import { ApplicationStatus, Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';

const PLACED_STATUSES: ApplicationStatus[] = [
  ApplicationStatus.CONFIRMED,
  ApplicationStatus.IN_PROGRESS,
  ApplicationStatus.COMPLETED,
];

export const companiesRepository = {
  async findMany(params: {
    search?: string;
    province?: string;
    isVerified?: boolean;
    page: number;
    limit: number;
  }) {
    const where: Prisma.CompanyWhereInput = {
      ...(params.province ? { province: { contains: params.province, mode: 'insensitive' } } : {}),
      ...(params.isVerified !== undefined ? { isVerified: params.isVerified } : {}),
      ...(params.search
        ? {
            OR: [
              { name: { contains: params.search, mode: 'insensitive' } },
              { companyCode: { contains: params.search, mode: 'insensitive' } },
              { address: { contains: params.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      prisma.company.findMany({
        where,
        skip: (params.page - 1) * params.limit,
        take: params.limit,
        orderBy: [{ isVerified: 'desc' }, { name: 'asc' }],
        include: {
          mentors: true,
          positions: {
            where: { isActive: true },
            select: {
              id: true,
              title: true,
              quota: true,
              filledCount: true,
              requiredSkills: true,
              workMode: true,
              allowance: true,
            },
          },
        },
      }),
      prisma.company.count({ where }),
    ]);

    return { items, total };
  },

  findForMap(params: { province?: string; search?: string }) {
    const where: Prisma.CompanyWhereInput = {
      ...(params.province ? { province: { contains: params.province, mode: 'insensitive' } } : {}),
      ...(params.search
        ? {
            OR: [
              { name: { contains: params.search, mode: 'insensitive' } },
              { address: { contains: params.search, mode: 'insensitive' } },
              { district: { contains: params.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    return prisma.company.findMany({
      where,
      orderBy: { name: 'asc' },
      include: {
        positions: {
          where: { isActive: true },
          include: {
            period: { select: { id: true, code: true, name: true, status: true } },
            applications: {
              where: { status: { in: PLACED_STATUSES } },
              select: { id: true },
            },
          },
        },
      },
    });
  },

  findById(id: string) {
    return prisma.company.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, email: true, fullName: true, phone: true } },
        mentors: true,
        positions: {
          include: {
            period: true,
            _count: { select: { applications: true } },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });
  },

  findByUserId(userId: string) {
    return prisma.company.findUnique({ where: { userId } });
  },

  create(data: Prisma.CompanyUncheckedCreateInput) {
    return prisma.company.create({ data, include: { mentors: true } });
  },

  update(id: string, data: Prisma.CompanyUpdateInput) {
    return prisma.company.update({ where: { id }, data, include: { mentors: true } });
  },

  addMentor(companyId: string, data: Omit<Prisma.CompanyMentorUncheckedCreateInput, 'companyId'>) {
    return prisma.companyMentor.create({
      data: { ...data, companyId },
    });
  },
};
