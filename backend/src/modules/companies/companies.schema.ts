import { z } from 'zod';

export const companyQuerySchema = z.object({
  search: z.string().optional(),
  province: z.string().optional(),
  isVerified: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const companyMapQuerySchema = z.object({
  province: z.string().optional(),
  skill: z.string().optional(),
  hasOpenSlots: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
  lat: z.coerce.number().optional(),
  lng: z.coerce.number().optional(),
  radiusKm: z.coerce.number().positive().optional(),
  search: z.string().optional(),
});

export const createCompanySchema = z.object({
  userId: z.string().min(1),
  companyCode: z.string().min(2),
  name: z.string().min(2),
  taxCode: z.string().optional(),
  address: z.string().min(3),
  province: z.string().min(2),
  district: z.string().optional(),
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  website: z.string().url().optional().or(z.literal('')),
  description: z.string().optional(),
  logoUrl: z.string().optional(),
  isVerified: z.boolean().default(false),
});

export const updateCompanySchema = createCompanySchema.omit({ userId: true }).partial();

export const createMentorSchema = z.object({
  fullName: z.string().min(2),
  title: z.string().optional(),
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().optional(),
});
