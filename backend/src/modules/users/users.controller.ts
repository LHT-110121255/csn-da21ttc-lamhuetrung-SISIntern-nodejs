import { NextFunction, Request, Response } from 'express';
import { sendSuccess } from '../../utils/apiResponse';
import { usersService } from './users.service';

export const usersController = {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const { items, meta } = await usersService.list(req.query as never);
      return sendSuccess(res, items, 'Users fetched', 200, meta);
    } catch (err) {
      return next(err);
    }
  },

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await usersService.create(req.body);
      return sendSuccess(res, data, 'User created', 201);
    } catch (err) {
      return next(err);
    }
  },

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await usersService.update(String(req.params.id), req.body);
      return sendSuccess(res, data, 'User updated');
    } catch (err) {
      return next(err);
    }
  },

  async resetPassword(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await usersService.resetPassword(
        String(req.params.id),
        req.body.password
      );
      return sendSuccess(res, data, 'Password reset successfully');
    } catch (err) {
      return next(err);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction) {
    try {
      await usersService.remove(String(req.params.id), req.user!.userId);
      return sendSuccess(res, null, 'User deleted');
    } catch (err) {
      return next(err);
    }
  },
};
