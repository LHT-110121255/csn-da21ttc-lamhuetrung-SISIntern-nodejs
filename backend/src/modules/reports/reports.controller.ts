import { NextFunction, Request, Response } from 'express';
import { sendSuccess } from '../../utils/apiResponse';
import { reportsService } from './reports.service';

export const reportsController = {
  async listWeekly(req: Request, res: Response, next: NextFunction) {
    try {
      const applicationId = req.query.applicationId as string | undefined;
      const data = await reportsService.listWeekly(applicationId, req.user!);
      return sendSuccess(res, data, 'Weekly reports fetched');
    } catch (err) {
      return next(err);
    }
  },

  async submitWeekly(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await reportsService.submitWeekly(req.body, req.user!);
      return sendSuccess(res, data, 'Weekly report submitted', 201);
    } catch (err) {
      return next(err);
    }
  },

  async reviewWeekly(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await reportsService.reviewWeekly(String(req.params.id), req.body);
      return sendSuccess(res, data, 'Weekly report reviewed');
    } catch (err) {
      return next(err);
    }
  },

  async listFinal(req: Request, res: Response, next: NextFunction) {
    try {
      const applicationId = req.query.applicationId as string | undefined;
      const data = await reportsService.listFinal(applicationId, req.user!);
      return sendSuccess(res, data, 'Final reports fetched');
    } catch (err) {
      return next(err);
    }
  },

  async submitFinal(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await reportsService.submitFinal(req.body, req.user!);
      return sendSuccess(res, data, 'Final report submitted', 201);
    } catch (err) {
      return next(err);
    }
  },
};
