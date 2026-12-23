import { Router } from 'express';
import { Role } from '@prisma/client';
import { authenticate, authorize } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { announcementsController } from './announcements.controller';
import { createAnnouncementSchema } from './announcements.schema';

const router = Router();

router.get('/', announcementsController.list);
router.post(
  '/',
  authenticate,
  authorize(Role.ADMIN, Role.LECTURER),
  validate({ body: createAnnouncementSchema }),
  announcementsController.create
);
router.delete(
  '/:id',
  authenticate,
  authorize(Role.ADMIN),
  announcementsController.remove
);

export default router;
