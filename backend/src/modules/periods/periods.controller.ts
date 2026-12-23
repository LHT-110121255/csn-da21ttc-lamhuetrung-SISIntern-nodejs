import { NextFunction, Request, Response } from 'express';
import { PeriodStatus } from '@prisma/client';
import { sendSuccess } from '../../utils/apiResponse';
import { periodsService } from './periods.service';

export const periodsController = {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const status = req.query.status as PeriodStatus | undefined;
      const data = await periodsService.list(status);
      return sendSuccess(res, data, 'Internship periods fetched');
    } catch (err) {
      return next(err);
    }
  },

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await periodsService.getById(String(req.params.id));
      return sendSuccess(res, data, 'Internship period fetched');
    } catch (err) {
      return next(err);
    }
  },

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await periodsService.create(req.body);
      return sendSuccess(res, data, 'Internship period created', 201);
    } catch (err) {
      return next(err);
    }
  },

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await periodsService.update(String(req.params.id), req.body);
      return sendSuccess(res, data, 'Internship period updated');
    } catch (err) {
      return next(err);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction) {
    try {
      await periodsService.remove(String(req.params.id));
      return sendSuccess(res, null, 'Internship period deleted');
    } catch (err) {
      return next(err);
    }
  },
};
