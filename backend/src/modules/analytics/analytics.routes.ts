import { Router } from 'express';
import { analyticsController } from './analytics.controller';

const router = Router();

router.get('/overview', analyticsController.overview);

export default router;
