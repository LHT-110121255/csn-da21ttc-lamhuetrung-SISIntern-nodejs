import { Router } from 'express';
import { Role } from '@prisma/client';
import { authenticate, authorize } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { evaluationsController } from './evaluations.controller';
import { upsertEvaluationSchema } from './evaluations.schema';

const router = Router();

router.use(authenticate);

router.get('/', evaluationsController.list);
router.put(
  '/:applicationId',
  authorize(Role.COMPANY, Role.LECTURER, Role.ADMIN),
  validate({ body: upsertEvaluationSchema }),
  evaluationsController.upsert
);

export default router;
