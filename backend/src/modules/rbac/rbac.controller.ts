import { NextFunction, Request, Response } from 'express';
import { Role } from '@prisma/client';
import { sendSuccess } from '../../utils/apiResponse';
import { rbacService } from './rbac.service';

export const rbacController = {
  async listPermissions(req: Request, res: Response, next: NextFunction) {
    try {
      const { items, meta } = await rbacService.listPermissions(req.query as never);
      return sendSuccess(res, items, 'Permissions fetched', 200, meta);
    } catch (err) {
      return next(err);
    }
  },

  async createPermission(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await rbacService.createPermission(req.body);
      return sendSuccess(res, data, 'Permission created', 201);
    } catch (err) {
      return next(err);
    }
  },

  async updatePermission(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await rbacService.updatePermission(String(req.params.id), req.body);
      return sendSuccess(res, data, 'Permission updated');
    } catch (err) {
      return next(err);
    }
  },

  async deletePermission(req: Request, res: Response, next: NextFunction) {
    try {
      await rbacService.deletePermission(String(req.params.id));
      return sendSuccess(res, null, 'Permission deleted');
    } catch (err) {
      return next(err);
    }
  },

  async getRoleMatrix(_req: Request, res: Response, next: NextFunction) {
    try {
      const data = await rbacService.getRoleMatrix();
      return sendSuccess(res, data, 'Role permission matrix fetched');
    } catch (err) {
      return next(err);
    }
  },

  async updateRolePermissions(req: Request, res: Response, next: NextFunction) {
    try {
      const role = String(req.params.role) as Role;
      const data = await rbacService.updateRolePermissions(
        role,
        req.body.permissionIds
      );
      return sendSuccess(res, data, 'Role permissions updated');
    } catch (err) {
      return next(err);
    }
  },
};
