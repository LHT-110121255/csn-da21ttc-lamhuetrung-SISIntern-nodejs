import { z } from 'zod';
import { WeeklyReportStatus } from '@prisma/client';

export const createWeeklyReportSchema = z.object({
  applicationId: z.string().min(1),
  weekNumber: z.coerce.number().int().min(1).max(20),
  title: z.string().min(3),
  content: z.string().min(10),
  attachmentUrl: z.string().optional(),
  externalLink: z.string().url().optional().or(z.literal('')),
});

export const reviewWeeklyReportSchema = z.object({
  status: z.nativeEnum(WeeklyReportStatus),
  lecturerFeedback: z.string().optional(),
  mentorFeedback: z.string().optional(),
});

export const createFinalReportSchema = z.object({
  applicationId: z.string().min(1),
  title: z.string().min(3),
  summary: z.string().min(10),
  fileUrl: z.string().optional(),
  externalLink: z.string().url().optional().or(z.literal('')),
});
