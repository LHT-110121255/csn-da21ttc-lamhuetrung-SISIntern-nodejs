import { Router } from 'express';
import { Role } from '@prisma/client';
import { authenticate, authorize } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { applicationsController } from './applications.controller';
import {
  applicationQuerySchema,
  companyDecisionSchema,
  createApplicationSchema,
  facultyConfirmSchema,
} from './applications.schema';

const router = Router();

router.use(authenticate);

router.get('/', validate({ query: applicationQuerySchema }), applicationsController.list);
router.get('/:id', applicationsController.getById);
router.post(
  '/',
  authorize(Role.STUDENT),
  validate({ body: createApplicationSchema }),
  applicationsController.apply
);
router.patch(
  '/:id/company-decision',
  authorize(Role.COMPANY, Role.ADMIN),
  validate({ body: companyDecisionSchema }),
  applicationsController.companyDecision
);
router.patch(
  '/:id/faculty-confirm',
  authorize(Role.ADMIN, Role.LECTURER),
  validate({ body: facultyConfirmSchema }),
  applicationsController.facultyConfirm
);
router.patch(
  '/:id/cancel',
  authorize(Role.STUDENT, Role.ADMIN),
  applicationsController.cancel
);

export default router;
