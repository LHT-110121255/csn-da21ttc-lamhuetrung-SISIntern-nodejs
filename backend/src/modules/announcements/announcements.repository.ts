import { AnnouncementTargetRole, Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';

export const announcementsRepository = {
  findMany(targetRole?: AnnouncementTargetRole) {
    return prisma.announcement.findMany({
      where: targetRole
        ? { targetRole: { in: [AnnouncementTargetRole.ALL, targetRole] } }
        : undefined,
      orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }],
      include: {
        author: { select: { id: true, fullName: true, role: true } },
      },
    });
  },

  create(data: Prisma.AnnouncementUncheckedCreateInput) {
    return prisma.announcement.create({
      data,
      include: { author: { select: { id: true, fullName: true, role: true } } },
    });
  },

  delete(id: string) {
    return prisma.announcement.delete({ where: { id } });
  },
};
