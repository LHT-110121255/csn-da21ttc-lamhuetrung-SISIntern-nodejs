import { NextFunction, Request, Response } from 'express';
import { sendSuccess } from '../../utils/apiResponse';
import { companiesService } from './companies.service';

export const companiesController = {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const { items, meta } = await companiesService.list(req.query as never);
      return sendSuccess(res, items, 'Companies fetched', 200, meta);
    } catch (err) {
      return next(err);
    }
  },

  async map(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await companiesService.getMapData(req.query as never);
      return sendSuccess(res, data, 'Company GIS map data fetched', 200, {
        total: data.items.length,
      });
    } catch (err) {
      return next(err);
    }
  },

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await companiesService.getById(String(req.params.id));
      return sendSuccess(res, data, 'Company detail fetched');
    } catch (err) {
      return next(err);
    }
  },

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await companiesService.create(req.body);
      return sendSuccess(res, data, 'Company created', 201);
    } catch (err) {
      return next(err);
    }
  },

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await companiesService.update(String(req.params.id), req.body, req.user!);
      return sendSuccess(res, data, 'Company updated');
    } catch (err) {
      return next(err);
    }
  },

  async addMentor(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await companiesService.addMentor(String(req.params.id), req.body, req.user!);
      return sendSuccess(res, data, 'Company mentor added', 201);
    } catch (err) {
      return next(err);
    }
  },
};
