import { z } from 'zod';
import { Role } from '@prisma/client';

export const permissionQuerySchema = z.object({
  search: z.string().optional(),
  module: z.string().optional(),
  all: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(200).default(20),
});

export const createPermissionSchema = z.object({
  module: z.string().min(2),
  action: z.string().min(2),
  code: z.string().min(3).optional(),
  name: z.string().min(2),
  description: z.string().optional(),
});

export const updatePermissionSchema = createPermissionSchema.partial();

export const roleParamSchema = z.object({
  role: z.nativeEnum(Role),
});

export const updateRolePermissionsSchema = z.object({
  permissionIds: z.array(z.string()),
});
