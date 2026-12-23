import { Role } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AuthPayload } from '../../middlewares/auth';
import { ApiError } from '../../utils/apiError';
import { positionsRepository } from './positions.repository';

export const positionsService = {
  async list(params: Parameters<typeof positionsRepository.findMany>[0]) {
    const { items, total } = await positionsRepository.findMany(params);
    return {
      items,
      meta: {
        page: params.page,
        limit: params.limit,
        total,
        totalPages: Math.ceil(total / params.limit),
      },
    };
  },

  async getById(id: string) {
    const position = await positionsRepository.findById(id);
    if (!position) throw ApiError.notFound('Internship position not found');
    return position;
  },

  async create(body: Record<string, unknown>, user: AuthPayload) {
    let companyId = body.companyId as string | undefined;
    if (user.role === Role.COMPANY) {
      const company = await prisma.company.findUnique({ where: { userId: user.userId } });
      if (!company) throw ApiError.badRequest('Company profile not found for current user');
      companyId = company.id;
    }
    if (!companyId) {
      throw ApiError.badRequest('companyId is required');
    }

    return positionsRepository.create({
      companyId,
      periodId: body.periodId as string,
      title: body.title as string,
      description: body.description as string,
      requiredSkills: (body.requiredSkills as string[]) ?? [],
      quota: (body.quota as number) ?? 1,
      allowance: body.allowance as number | undefined,
      workMode: body.workMode as never,
      isActive: (body.isActive as boolean) ?? true,
    });
  },

  async update(id: string, data: Record<string, unknown>, user: AuthPayload) {
    const position = await this.getById(id);
    if (user.role === Role.COMPANY && position.company.userId !== user.userId) {
      throw ApiError.forbidden('You can only update your own company positions');
    }
    return positionsRepository.update(id, data);
  },

  async remove(id: string, user: AuthPayload) {
    const position = await this.getById(id);
    if (user.role === Role.COMPANY && position.company.userId !== user.userId) {
      throw ApiError.forbidden('You can only delete your own company positions');
    }
    return positionsRepository.delete(id);
  },
};
