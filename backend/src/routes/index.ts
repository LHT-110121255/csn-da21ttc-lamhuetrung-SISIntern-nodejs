import { Router } from 'express';
import authRoutes from '../modules/auth/auth.routes';
import periodsRoutes from '../modules/periods/periods.routes';
import companiesRoutes from '../modules/companies/companies.routes';
import positionsRoutes from '../modules/positions/positions.routes';
import applicationsRoutes from '../modules/applications/applications.routes';
import reportsRoutes from '../modules/reports/reports.routes';
import evaluationsRoutes from '../modules/evaluations/evaluations.routes';
import announcementsRoutes from '../modules/announcements/announcements.routes';
import analyticsRoutes from '../modules/analytics/analytics.routes';
import uploadsRoutes from '../modules/uploads/uploads.routes';
import exportsRoutes from '../modules/exports/exports.routes';
import usersRoutes from '../modules/users/users.routes';
import rbacRoutes from '../modules/rbac/rbac.routes';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({
    success: true,
    data: { status: 'ok', timestamp: new Date().toISOString() },
    message: 'SISIntern API is healthy',
    meta: null,
  });
});

router.use('/auth', authRoutes);
router.use('/periods', periodsRoutes);
router.use('/companies', companiesRoutes);
router.use('/positions', positionsRoutes);
router.use('/applications', applicationsRoutes);
router.use('/reports', reportsRoutes);
router.use('/evaluations', evaluationsRoutes);
router.use('/announcements', announcementsRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/uploads', uploadsRoutes);
router.use('/exports', exportsRoutes);
router.use('/users', usersRoutes);
router.use('/rbac', rbacRoutes);

export default router;
