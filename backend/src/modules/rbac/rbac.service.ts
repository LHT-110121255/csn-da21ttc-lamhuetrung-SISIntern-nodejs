import { Role } from '@prisma/client';
import { ApiError } from '../../utils/apiError';
import { rbacRepository } from './rbac.repository';

const ALL_ROLES: Role[] = [Role.ADMIN, Role.LECTURER, Role.COMPANY, Role.STUDENT];

export const rbacService = {
  async listPermissions(params: {
    search?: string;
    module?: string;
    all?: boolean;
    page: number;
    limit: number;
  }) {
    const { items, total } = await rbacRepository.findPermissions(params);
    return {
      items,
      meta: {
        page: params.all ? 1 : params.page,
        limit: params.all ? total : params.limit,
        total,
        totalPages: params.all ? 1 : Math.ceil(total / params.limit),
      },
    };
  },

  createPermission(body: {
    module: string;
    action: string;
    code?: string;
    name: string;
    description?: string;
  }) {
    const moduleSlug = body.module.trim().toLowerCase();
    const actionSlug = body.action.trim().toLowerCase();
    const code = (body.code?.trim().toLowerCase()) || `${moduleSlug}:${actionSlug}`;
    return rbacRepository.createPermission({
      module: moduleSlug,
      action: actionSlug,
      code,
      name: body.name,
      description: body.description,
    });
  },

  async updatePermission(
    id: string,
    body: {
      module?: string;
      action?: string;
      code?: string;
      name?: string;
      description?: string;
    }
  ) {
    const existing = await rbacRepository.findPermissionById(id);
    if (!existing) throw ApiError.notFound('Permission not found');
    return rbacRepository.updatePermission(id, body);
  },

  async deletePermission(id: string) {
    const existing = await rbacRepository.findPermissionById(id);
    if (!existing) throw ApiError.notFound('Permission not found');
    return rbacRepository.deletePermission(id);
  },

  async getRoleMatrix() {
    const [permissions, rolePermissions] = await Promise.all([
      rbacRepository.findAllPermissions(),
      rbacRepository.findAllRolePermissions(),
    ]);

    const assignments: Record<Role, string[]> = {
      ADMIN: [],
      LECTURER: [],
      COMPANY: [],
      STUDENT: [],
    };

    for (const rp of rolePermissions) {
      assignments[rp.role].push(rp.permissionId);
    }

    return {
      roles: ALL_ROLES,
      permissions,
      assignments,
    };
  },

  async updateRolePermissions(role: Role, permissionIds: string[]) {
    const rows = await rbacRepository.replaceRolePermissions(role, permissionIds);
    return {
      role,
      permissionIds: rows.map((r) => r.permissionId),
    };
  },
};
