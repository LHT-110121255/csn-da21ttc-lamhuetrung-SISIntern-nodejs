import { Prisma, Role } from '@prisma/client';
import { prisma } from '../../config/prisma';

const userProfileInclude = {
  studentProfile: true,
  lecturerProfile: true,
  company: {
    include: { mentors: true },
  },
} satisfies Prisma.UserInclude;

export const authRepository = {
  findByEmail(email: string) {
    return prisma.user.findUnique({
      where: { email },
      include: userProfileInclude,
    });
  },

  findById(id: string) {
    return prisma.user.findUnique({
      where: { id },
      include: userProfileInclude,
    });
  },

  findFirstByRole(role: Role) {
    return prisma.user.findFirst({
      where: { role, isActive: true },
      orderBy: { createdAt: 'asc' },
      include: userProfileInclude,
    });
  },

  createUser(data: Prisma.UserCreateInput) {
    return prisma.user.create({
      data,
      include: userProfileInclude,
    });
  },

  async findPermissionsByRole(role: Role): Promise<string[]> {
    try {
      const rows = await prisma.rolePermission.findMany({
        where: { role },
        select: { permission: { select: { code: true } } },
      });
      return rows.map((r) => r.permission.code);
    } catch {
      return [];
    }
  },
};
