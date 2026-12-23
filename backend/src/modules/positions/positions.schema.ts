import { z } from 'zod';
import { WorkMode } from '@prisma/client';

export const positionQuerySchema = z.object({
  periodId: z.string().optional(),
  companyId: z.string().optional(),
  workMode: z.nativeEnum(WorkMode).optional(),
  skill: z.string().optional(),
  search: z.string().optional(),
  isActive: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const createPositionSchema = z.object({
  companyId: z.string().optional(),
  periodId: z.string().min(1),
  title: z.string().min(3),
  description: z.string().min(10),
  requiredSkills: z.array(z.string()).default([]),
  quota: z.coerce.number().int().min(1).default(1),
  allowance: z.coerce.number().int().nonnegative().optional(),
  workMode: z.nativeEnum(WorkMode).default(WorkMode.ONSITE),
  isActive: z.boolean().default(true),
});

export const updatePositionSchema = createPositionSchema.partial();
