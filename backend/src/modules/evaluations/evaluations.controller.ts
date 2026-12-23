import { NextFunction, Request, Response } from 'express';
import { sendSuccess } from '../../utils/apiResponse';
import { evaluationsService } from './evaluations.service';

export const evaluationsController = {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await evaluationsService.list(
        {
          applicationId: req.query.applicationId as string | undefined,
          periodId: req.query.periodId as string | undefined,
        },
        req.user!
      );
      return sendSuccess(res, data, 'Evaluations fetched');
    } catch (err) {
      return next(err);
    }
  },

  async upsert(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await evaluationsService.upsert(
        String(req.params.applicationId),
        req.body,
        req.user!
      );
      return sendSuccess(res, data, 'Evaluation saved');
    } catch (err) {
      return next(err);
    }
  },
};
