import { Router } from 'express';
import { Role } from '@prisma/client';
import { authenticate, authorize } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { usersController } from './users.controller';
import {
  createUserSchema,
  resetPasswordSchema,
  updateUserSchema,
  userQuerySchema,
} from './users.schema';

const router = Router();

router.use(authenticate, authorize(Role.ADMIN));

router.get('/', validate({ query: userQuerySchema }), usersController.list);
router.post('/', validate({ body: createUserSchema }), usersController.create);
router.patch('/:id', validate({ body: updateUserSchema }), usersController.update);
router.patch(
  '/:id/reset-password',
  validate({ body: resetPasswordSchema }),
  usersController.resetPassword
);
router.delete('/:id', usersController.remove);

export default router;
