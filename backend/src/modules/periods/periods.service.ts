import { PeriodStatus, Prisma } from '@prisma/client';
import { ApiError } from '../../utils/apiError';
import { periodsRepository } from './periods.repository';

export const periodsService = {
  list(status?: PeriodStatus) {
    return periodsRepository.findAll(status);
  },

  async getById(id: string) {
    const period = await periodsRepository.findById(id);
    if (!period) throw ApiError.notFound('Internship period not found');
    return period;
  },

  create(data: Prisma.InternshipPeriodCreateInput) {
    return periodsRepository.create(data);
  },

  async update(id: string, data: Prisma.InternshipPeriodUpdateInput) {
    await this.getById(id);
    return periodsRepository.update(id, data);
  },

  async remove(id: string) {
    await this.getById(id);
    return periodsRepository.delete(id);
  },
};
