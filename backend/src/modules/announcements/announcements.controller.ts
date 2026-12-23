import { NextFunction, Request, Response } from 'express';
import { AnnouncementTargetRole } from '@prisma/client';
import { sendSuccess } from '../../utils/apiResponse';
import { announcementsService } from './announcements.service';

export const announcementsController = {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const targetRole = req.query.targetRole as AnnouncementTargetRole | undefined;
      const data = await announcementsService.list(targetRole);
      return sendSuccess(res, data, 'Announcements fetched');
    } catch (err) {
      return next(err);
    }
  },

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await announcementsService.create(req.user!.userId, req.body);
      return sendSuccess(res, data, 'Announcement created', 201);
    } catch (err) {
      return next(err);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction) {
    try {
      await announcementsService.remove(String(req.params.id));
      return sendSuccess(res, null, 'Announcement deleted');
    } catch (err) {
      return next(err);
    }
  },
};
