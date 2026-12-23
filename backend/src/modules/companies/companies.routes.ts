import { Router } from 'express';
import { Role } from '@prisma/client';
import { authenticate, authorize } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { companiesController } from './companies.controller';
import {
  companyMapQuerySchema,
  companyQuerySchema,
  createCompanySchema,
  createMentorSchema,
  updateCompanySchema,
} from './companies.schema';

const router = Router();

router.get('/map', validate({ query: companyMapQuerySchema }), companiesController.map);
router.get('/', validate({ query: companyQuerySchema }), companiesController.list);
router.get('/:id', companiesController.getById);
router.post(
  '/',
  authenticate,
  authorize(Role.ADMIN),
  validate({ body: createCompanySchema }),
  companiesController.create
);
router.patch(
  '/:id',
  authenticate,
  authorize(Role.ADMIN, Role.COMPANY),
  validate({ body: updateCompanySchema }),
  companiesController.update
);
router.post(
  '/:id/mentors',
  authenticate,
  authorize(Role.ADMIN, Role.COMPANY),
  validate({ body: createMentorSchema }),
  companiesController.addMentor
);

export default router;
