import { Router } from 'express';
import { Role } from '@prisma/client';
import { authenticate, authorize } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { positionsController } from './positions.controller';
import {
  createPositionSchema,
  positionQuerySchema,
  updatePositionSchema,
} from './positions.schema';

const router = Router();

router.get('/', validate({ query: positionQuerySchema }), positionsController.list);
router.get('/:id', positionsController.getById);
router.post(
  '/',
  authenticate,
  authorize(Role.ADMIN, Role.COMPANY),
  validate({ body: createPositionSchema }),
  positionsController.create
);
router.patch(
  '/:id',
  authenticate,
  authorize(Role.ADMIN, Role.COMPANY),
  validate({ body: updatePositionSchema }),
  positionsController.update
);
router.delete(
  '/:id',
  authenticate,
  authorize(Role.ADMIN, Role.COMPANY),
  positionsController.remove
);

export default router;
