import { z } from 'zod';
import { PeriodStatus } from '@prisma/client';

export const createPeriodSchema = z.object({
  code: z.string().min(2),
  name: z.string().min(3),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  registrationDeadline: z.coerce.date(),
  status: z.nativeEnum(PeriodStatus).default(PeriodStatus.UPCOMING),
});

export const updatePeriodSchema = createPeriodSchema.partial();

export const periodQuerySchema = z.object({
  status: z.nativeEnum(PeriodStatus).optional(),
});
