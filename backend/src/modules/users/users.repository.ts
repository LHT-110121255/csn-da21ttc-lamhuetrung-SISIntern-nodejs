import { Prisma, Role } from '@prisma/client';
import { prisma } from '../../config/prisma';

const userSafeSelect = {
  id: true,
  email: true,
  fullName: true,
  phone: true,
  avatarUrl: true,
  role: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
  studentProfile: {
    select: { id: true, studentCode: true, className: true, major: true },
  },
  lecturerProfile: {
    select: { id: true, lecturerCode: true, department: true, title: true },
  },
  company: {
    select: { id: true, companyCode: true, name: true, province: true },
  },
} satisfies Prisma.UserSelect;

export const usersRepository = {
  async findMany(params: {
    search?: string;
    role?: Role;
    isActive?: boolean;
    page: number;
    limit: number;
  }) {
    const where: Prisma.UserWhereInput = {
      ...(params.role ? { role: params.role } : {}),
      ...(params.isActive !== undefined ? { isActive: params.isActive } : {}),
      ...(params.search
        ? {
            OR: [
              { fullName: { contains: params.search, mode: 'insensitive' } },
              { email: { contains: params.search, mode: 'insensitive' } },
              { phone: { contains: params.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip: (params.page - 1) * params.limit,
        take: params.limit,
        orderBy: { createdAt: 'desc' },
        select: userSafeSelect,
      }),
      prisma.user.count({ where }),
    ]);

    return { items, total };
  },

  findById(id: string) {
    return prisma.user.findUnique({ where: { id }, select: userSafeSelect });
  },

  findByEmail(email: string) {
    return prisma.user.findUnique({ where: { email }, select: { id: true } });
  },

  create(data: Prisma.UserCreateInput) {
    return prisma.user.create({ data, select: userSafeSelect });
  },

  update(id: string, data: Prisma.UserUpdateInput) {
    return prisma.user.update({ where: { id }, data, select: userSafeSelect });
  },

  delete(id: string) {
    return prisma.user.delete({ where: { id } });
  },
};
