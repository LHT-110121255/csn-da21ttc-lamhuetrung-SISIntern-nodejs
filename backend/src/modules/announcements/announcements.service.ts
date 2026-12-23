import { AnnouncementTargetRole } from '@prisma/client';
import { announcementsRepository } from './announcements.repository';

export const announcementsService = {
  list(targetRole?: AnnouncementTargetRole) {
    return announcementsRepository.findMany(targetRole);
  },

  create(
    authorId: string,
    body: {
      title: string;
      content: string;
      targetRole: AnnouncementTargetRole;
      isPinned: boolean;
    }
  ) {
    return announcementsRepository.create({ authorId, ...body });
  },

  remove(id: string) {
    return announcementsRepository.delete(id);
  },
};
