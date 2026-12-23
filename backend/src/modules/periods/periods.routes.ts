import { Router } from 'express';
import { Role } from '@prisma/client';
import { authenticate, authorize } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { periodsController } from './periods.controller';
import {
  createPeriodSchema,
  periodQuerySchema,
  updatePeriodSchema,
} from './periods.schema';

const router = Router();

router.get('/', validate({ query: periodQuerySchema }), periodsController.list);
router.get('/:id', periodsController.getById);
router.post(
  '/',
  authenticate,
  authorize(Role.ADMIN),
  validate({ body: createPeriodSchema }),
  periodsController.create
);
router.patch(
  '/:id',
  authenticate,
  authorize(Role.ADMIN),
  validate({ body: updatePeriodSchema }),
  periodsController.update
);
router.delete('/:id', authenticate, authorize(Role.ADMIN), periodsController.remove);

export default router;
