import { NextFunction, Request, Response } from 'express';
import { sendSuccess } from '../../utils/apiResponse';
import { analyticsService } from './analytics.service';

export const analyticsController = {
  async overview(req: Request, res: Response, next: NextFunction) {
    try {
      const periodId = req.query.periodId as string | undefined;
      const data = await analyticsService.getOverview(periodId);
      return sendSuccess(res, data, 'Analytics overview fetched');
    } catch (err) {
      return next(err);
    }
  },
};
