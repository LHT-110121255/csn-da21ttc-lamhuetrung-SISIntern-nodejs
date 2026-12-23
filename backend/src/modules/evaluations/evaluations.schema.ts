import { z } from 'zod';

export const upsertEvaluationSchema = z.object({
  companyScore: z.coerce.number().min(0).max(10).optional(),
  companyComment: z.string().optional(),
  lecturerScore: z.coerce.number().min(0).max(10).optional(),
  lecturerComment: z.string().optional(),
});
