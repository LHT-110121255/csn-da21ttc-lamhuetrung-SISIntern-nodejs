import { NextFunction, Request, Response } from 'express';
import { sendSuccess } from '../../utils/apiResponse';
import { applicationsService } from './applications.service';

export const applicationsController = {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const { items, meta } = await applicationsService.list(req.query as never, req.user!);
      return sendSuccess(res, items, 'Applications fetched', 200, meta);
    } catch (err) {
      return next(err);
    }
  },

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await applicationsService.getById(String(req.params.id), req.user!);
      return sendSuccess(res, data, 'Application detail fetched');
    } catch (err) {
      return next(err);
    }
  },

  async apply(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await applicationsService.apply(req.body, req.user!);
      return sendSuccess(res, data, 'Application submitted', 201);
    } catch (err) {
      return next(err);
    }
  },

  async companyDecision(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await applicationsService.companyDecision(
        String(req.params.id),
        req.body,
        req.user!
      );
      return sendSuccess(res, data, 'Company decision recorded');
    } catch (err) {
      return next(err);
    }
  },

  async facultyConfirm(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await applicationsService.facultyConfirm(
        String(req.params.id),
        req.body,
        req.user!
      );
      return sendSuccess(res, data, 'Faculty confirmation updated');
    } catch (err) {
      return next(err);
    }
  },

  async cancel(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await applicationsService.cancel(String(req.params.id), req.user!);
      return sendSuccess(res, data, 'Application cancelled');
    } catch (err) {
      return next(err);
    }
  },
};
