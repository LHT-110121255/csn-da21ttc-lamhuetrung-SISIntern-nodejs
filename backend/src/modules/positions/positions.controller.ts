import { NextFunction, Request, Response } from 'express';
import { sendSuccess } from '../../utils/apiResponse';
import { positionsService } from './positions.service';

export const positionsController = {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const { items, meta } = await positionsService.list(req.query as never);
      return sendSuccess(res, items, 'Positions fetched', 200, meta);
    } catch (err) {
      return next(err);
    }
  },

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await positionsService.getById(String(req.params.id));
      return sendSuccess(res, data, 'Position detail fetched');
    } catch (err) {
      return next(err);
    }
  },

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await positionsService.create(req.body, req.user!);
      return sendSuccess(res, data, 'Position created', 201);
    } catch (err) {
      return next(err);
    }
  },

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await positionsService.update(String(req.params.id), req.body, req.user!);
      return sendSuccess(res, data, 'Position updated');
    } catch (err) {
      return next(err);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction) {
    try {
      await positionsService.remove(String(req.params.id), req.user!);
      return sendSuccess(res, null, 'Position deleted');
    } catch (err) {
      return next(err);
    }
  },
};
