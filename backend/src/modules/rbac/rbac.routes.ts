import { Router } from 'express';
import { Role } from '@prisma/client';
import { authenticate, authorize } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { rbacController } from './rbac.controller';
import {
  createPermissionSchema,
  permissionQuerySchema,
  roleParamSchema,
  updatePermissionSchema,
  updateRolePermissionsSchema,
} from './rbac.schema';

const router = Router();

router.use(authenticate, authorize(Role.ADMIN));

router.get(
  '/permissions',
  validate({ query: permissionQuerySchema }),
  rbacController.listPermissions
);
router.post(
  '/permissions',
  validate({ body: createPermissionSchema }),
  rbacController.createPermission
);
router.patch(
  '/permissions/:id',
  validate({ body: updatePermissionSchema }),
  rbacController.updatePermission
);
router.delete('/permissions/:id', rbacController.deletePermission);

router.get('/roles/matrix', rbacController.getRoleMatrix);
router.put(
  '/roles/:role/permissions',
  validate({ params: roleParamSchema, body: updateRolePermissionsSchema }),
  rbacController.updateRolePermissions
);

export default router;
