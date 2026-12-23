import { Router } from 'express';
import { Role } from '@prisma/client';
import { authenticate, authorize } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { reportsController } from './reports.controller';
import {
  createFinalReportSchema,
  createWeeklyReportSchema,
  reviewWeeklyReportSchema,
} from './reports.schema';

const router = Router();

router.use(authenticate);

router.get('/weekly', reportsController.listWeekly);
router.post(
  '/weekly',
  authorize(Role.STUDENT),
  validate({ body: createWeeklyReportSchema }),
  reportsController.submitWeekly
);
router.patch(
  '/weekly/:id/review',
  authorize(Role.LECTURER, Role.COMPANY, Role.ADMIN),
  validate({ body: reviewWeeklyReportSchema }),
  reportsController.reviewWeekly
);

router.get('/final', reportsController.listFinal);
router.post(
  '/final',
  authorize(Role.STUDENT),
  validate({ body: createFinalReportSchema }),
  reportsController.submitFinal
);

export default router;
