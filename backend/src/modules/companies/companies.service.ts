import { Role } from '@prisma/client';
import { AuthPayload } from '../../middlewares/auth';
import { ApiError } from '../../utils/apiError';
import { haversineDistanceKm } from '../../utils/geo';
import { companiesRepository } from './companies.repository';

export const companiesService = {
  async list(params: {
    search?: string;
    province?: string;
    isVerified?: boolean;
    page: number;
    limit: number;
  }) {
    const { items, total } = await companiesRepository.findMany(params);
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

  async getMapData(params: {
    province?: string;
    skill?: string;
    hasOpenSlots?: boolean;
    lat?: number;
    lng?: number;
    radiusKm?: number;
    search?: string;
  }) {
    const companies = await companiesRepository.findForMap({
      province: params.province,
      search: params.search,
    });

    const normalizedSkill = params.skill?.trim().toLowerCase();

    const mapped = companies
      .map((company) => {
        const totalQuota = company.positions.reduce((acc, p) => acc + p.quota, 0);
        const filledCount = company.positions.reduce((acc, p) => acc + p.filledCount, 0);
        const remainingSlots = Math.max(0, totalQuota - filledCount);
        const studentCount = company.positions.reduce(
          (acc, p) => acc + p.applications.length,
          0
        );
        const skills = Array.from(
          new Set(company.positions.flatMap((p) => p.requiredSkills))
        );

        const distanceKm =
          params.lat !== undefined && params.lng !== undefined
            ? haversineDistanceKm(params.lat, params.lng, company.latitude, company.longitude)
            : undefined;

        return {
          id: company.id,
          companyCode: company.companyCode,
          name: company.name,
          address: company.address,
          province: company.province,
          district: company.district,
          latitude: company.latitude,
          longitude: company.longitude,
          logoUrl: company.logoUrl,
          website: company.website,
          isVerified: company.isVerified,
          distanceKm,
          openPositionsCount: company.positions.length,
          totalQuota,
          filledCount,
          remainingSlots,
          studentCount,
          skills,
          positions: company.positions.map((p) => ({
            id: p.id,
            title: p.title,
            quota: p.quota,
            filledCount: p.filledCount,
            remainingSlots: Math.max(0, p.quota - p.filledCount),
            allowance: p.allowance,
            workMode: p.workMode,
            requiredSkills: p.requiredSkills,
            period: p.period,
          })),
        };
      })
      .filter((item) => {
        if (params.hasOpenSlots && item.remainingSlots <= 0) return false;
        if (
          normalizedSkill &&
          !item.skills.some((s) => s.toLowerCase().includes(normalizedSkill))
        ) {
          return false;
        }
        if (
          params.radiusKm !== undefined &&
          item.distanceKm !== undefined &&
          item.distanceKm > params.radiusKm
        ) {
          return false;
        }
        return true;
      });

    const features = mapped.map((item) => ({
      type: 'Feature' as const,
      geometry: {
        type: 'Point' as const,
        coordinates: [item.longitude, item.latitude] as [number, number],
      },
      properties: item,
    }));

    return {
      type: 'FeatureCollection' as const,
      features,
      items: mapped,
    };
  },

  async getById(id: string) {
    const company = await companiesRepository.findById(id);
    if (!company) throw ApiError.notFound('Company not found');
    return company;
  },

  create(data: Parameters<typeof companiesRepository.create>[0]) {
    return companiesRepository.create(data);
  },

  async update(id: string, data: Parameters<typeof companiesRepository.update>[1], user: AuthPayload) {
    const company = await this.getById(id);
    if (user.role === Role.COMPANY && company.userId !== user.userId) {
      throw ApiError.forbidden('You can only update your own company profile');
    }
    return companiesRepository.update(id, data);
  },

  async addMentor(
    companyId: string,
    data: Parameters<typeof companiesRepository.addMentor>[1],
    user: AuthPayload
  ) {
    const company = await this.getById(companyId);
    if (user.role === Role.COMPANY && company.userId !== user.userId) {
      throw ApiError.forbidden('You can only add mentors to your own company');
    }
    return companiesRepository.addMentor(companyId, data);
  },
};
