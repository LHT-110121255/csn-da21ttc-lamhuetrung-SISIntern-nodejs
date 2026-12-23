import { z } from 'zod';
import { AnnouncementTargetRole } from '@prisma/client';

export const createAnnouncementSchema = z.object({
  title: z.string().min(3),
  content: z.string().min(5),
  targetRole: z.nativeEnum(AnnouncementTargetRole).default(AnnouncementTargetRole.ALL),
  isPinned: z.boolean().default(false),
});
