import { Prisma, Role } from '@prisma/client';
import { prisma } from '../../config/prisma';

export const rbacRepository = {
  async findPermissions(params: {
    search?: string;
    module?: string;
    all?: boolean;
    page: number;
    limit: number;
  }) {
    const where: Prisma.PermissionWhereInput = {
      ...(params.module ? { module: params.module } : {}),
      ...(params.search
        ? {
            OR: [
              { code: { contains: params.search, mode: 'insensitive' } },
              { name: { contains: params.search, mode: 'insensitive' } },
              { module: { contains: params.search, mode: 'insensitive' } },
              { action: { contains: params.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      prisma.permission.findMany({
        where,
        ...(params.all ? {} : { skip: (params.page - 1) * params.limit, take: params.limit }),
        orderBy: [{ module: 'asc' }, { action: 'asc' }],
      }),
      prisma.permission.count({ where }),
    ]);

    return { items, total };
  },

  findPermissionById(id: string) {
    return prisma.permission.findUnique({ where: { id } });
  },

  createPermission(data: Prisma.PermissionCreateInput) {
    return prisma.permission.create({ data });
  },

  updatePermission(id: string, data: Prisma.PermissionUpdateInput) {
    return prisma.permission.update({ where: { id }, data });
  },

  deletePermission(id: string) {
    return prisma.permission.delete({ where: { id } });
  },

  findAllPermissions() {
    return prisma.permission.findMany({
      orderBy: [{ module: 'asc' }, { action: 'asc' }],
    });
  },

  findAllRolePermissions() {
    return prisma.rolePermission.findMany({
      select: { role: true, permissionId: true },
    });
  },

  async replaceRolePermissions(role: Role, permissionIds: string[]) {
    const uniqueIds = Array.from(new Set(permissionIds));
    return prisma.$transaction(async (tx) => {
      await tx.rolePermission.deleteMany({ where: { role } });
      if (uniqueIds.length > 0) {
        await tx.rolePermission.createMany({
          data: uniqueIds.map((permissionId) => ({ role, permissionId })),
          skipDuplicates: true,
        });
      }
      return tx.rolePermission.findMany({
        where: { role },
        select: { permissionId: true },
      });
    });
  },
};
