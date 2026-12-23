import { Router } from 'express';
import { authenticate } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { authController } from './auth.controller';
import {
  demoLoginSchema,
  loginSchema,
  refreshSchema,
  registerSchema,
} from './auth.schema';

const router = Router();

router.post('/login', validate({ body: loginSchema }), authController.login);
router.post('/register', validate({ body: registerSchema }), authController.register);
router.post('/refresh', validate({ body: refreshSchema }), authController.refresh);
router.post('/demo-login', validate({ body: demoLoginSchema }), authController.demoLogin);
router.get('/me', authenticate, authController.me);

export default router;
