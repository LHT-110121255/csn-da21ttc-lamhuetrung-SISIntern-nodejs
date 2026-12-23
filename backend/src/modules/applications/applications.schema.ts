import { z } from 'zod';
import { ApplicationStatus } from '@prisma/client';

export const applicationQuerySchema = z.object({
  periodId: z.string().optional(),
  status: z.nativeEnum(ApplicationStatus).optional(),
  companyId: z.string().optional(),
  lecturerId: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const createApplicationSchema = z.object({
  positionId: z.string().min(1),
  cvUrl: z.string().optional(),
  coverLetter: z.string().optional(),
});

export const companyDecisionSchema = z.object({
  status: z.enum([
    ApplicationStatus.COMPANY_APPROVED,
    ApplicationStatus.COMPANY_REJECTED,
  ]),
  companyNote: z.string().optional(),
  mentorId: z.string().optional(),
});

export const facultyConfirmSchema = z.object({
  status: z.enum([
    ApplicationStatus.CONFIRMED,
    ApplicationStatus.IN_PROGRESS,
    ApplicationStatus.COMPLETED,
    ApplicationStatus.CANCELLED,
  ]),
  lecturerId: z.string().optional(),
  facultyNote: z.string().optional(),
});
