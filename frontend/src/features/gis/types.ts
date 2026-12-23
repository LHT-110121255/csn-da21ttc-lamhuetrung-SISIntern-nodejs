import type { WorkMode } from '../../types';

export interface MapPosition {
  id: string;
  title: string;
  requiredSkills: string[];
  quota: number;
  filledCount: number;
  allowance?: number | null;
  workMode: WorkMode;
  isActive: boolean;
  periodId?: string;
}

export interface MapCompany {
  id: string;
  companyCode?: string;
  name: string;
  address: string;
  province: string;
  district?: string | null;
  latitude: number;
  longitude: number;
  website?: string | null;
  description?: string | null;
  logoUrl?: string | null;
  isVerified: boolean;
  studentCount: number;
  openSlots: number;
  totalQuota: number;
  positions: MapPosition[];
  skills: string[];
  distanceKm?: number;
}

export type BasemapType = 'maptiler-streets' | 'carto-voyager' | 'carto-light' | 'osm';

export type RadiusOption = 0 | 5 | 20 | 50 | 150;

export interface LatLng {
  lat: number;
  lng: number;
  label?: string;
}

export const TVU_COORDS: LatLng = {
  lat: 9.9235,
  lng: 106.3465,
  label: 'Đại học Trà Vinh (TVU)',
};

export const PROVINCES = ['Trà Vinh', 'Cần Thơ', 'TP. Hồ Chí Minh'] as const;

export const RADIUS_OPTIONS: Array<{ value: RadiusOption; label: string }> = [
  { value: 0, label: 'Tắt bán kính' },
  { value: 5, label: '5 km' },
  { value: 20, label: '20 km' },
  { value: 50, label: '50 km' },
  { value: 150, label: '150 km' },
];

/**
 * Haversine distance in kilometers between two WGS84 coordinates.
 */
export function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

/**
 * Normalizes /api/companies/map responses whether returned as:
 * - GeoJSON FeatureCollection ({ type: 'FeatureCollection', features: [...] })
 * - Array of company objects ({ success: true, data: [...] } or { companies: [...] })
 */
export function normalizeMapCompanies(raw: unknown): MapCompany[] {
  const payload =
    raw && typeof raw === 'object' && 'data' in raw
      ? (raw as { data: unknown }).data
      : raw;

  let items: Record<string, unknown>[] = [];

  if (
    payload &&
    typeof payload === 'object' &&
    'items' in payload &&
    Array.isArray((payload as { items: unknown[] }).items)
  ) {
    items = (payload as { items: Record<string, unknown>[] }).items;
  } else if (
    payload &&
    typeof payload === 'object' &&
    'type' in payload &&
    (payload as { type: string }).type === 'FeatureCollection' &&
    Array.isArray((payload as { features?: unknown[] }).features)
  ) {
    items = (
      payload as unknown as {
        features: Array<{
          geometry?: { coordinates?: number[] };
          properties?: Record<string, unknown>;
        }>;
      }
    ).features.map(
      (f) => ({
        ...(f.properties ?? {}),
        longitude: f.geometry?.coordinates?.[0] ?? f.properties?.longitude,
        latitude: f.geometry?.coordinates?.[1] ?? f.properties?.latitude,
      })
    );
  } else if (Array.isArray(payload)) {
    items = payload as Record<string, unknown>[];
  } else if (
    payload &&
    typeof payload === 'object' &&
    'companies' in payload &&
    Array.isArray((payload as { companies: unknown[] }).companies)
  ) {
    items = (payload as { companies: Record<string, unknown>[] }).companies;
  }

  return items
    .filter((item) => {
      const lat = Number(item.latitude);
      const lng = Number(item.longitude);
      return Number.isFinite(lat) && Number.isFinite(lng) && lat !== 0 && lng !== 0;
    })
    .map((item) => {
      const rawPositions = Array.isArray(item.positions)
        ? (item.positions as Record<string, unknown>[])
        : Array.isArray(item.openPositions)
          ? (item.openPositions as Record<string, unknown>[])
          : [];

      const positions: MapPosition[] = rawPositions.map((p) => ({
        id: String(p.id ?? ''),
        title: String(p.title ?? 'Thực tập sinh CNTT'),
        requiredSkills: Array.isArray(p.requiredSkills)
          ? p.requiredSkills.map(String)
          : [],
        quota: Number(p.quota ?? 0),
        filledCount: Number(p.filledCount ?? 0),
        allowance: p.allowance != null ? Number(p.allowance) : null,
        workMode: (p.workMode as WorkMode) || 'ONSITE',
        isActive: p.isActive !== false,
        periodId: p.periodId ? String(p.periodId) : undefined,
      }));

      const totalQuota =
        item.totalQuota != null
          ? Number(item.totalQuota)
          : positions.reduce((sum, p) => sum + p.quota, 0);

      const filledSum = positions.reduce((sum, p) => sum + p.filledCount, 0);

      const openSlots =
        item.remainingSlots != null
          ? Number(item.remainingSlots)
          : item.openSlots != null
            ? Number(item.openSlots)
            : positions.reduce(
                (sum, p) => sum + Math.max(0, p.quota - p.filledCount),
                0
              );

      const studentCount =
        item.studentCount != null
          ? Number(item.studentCount)
          : filledSum > 0
            ? filledSum
            : 1;

      const skillSet = new Set<string>();
      if (Array.isArray(item.skills)) {
        item.skills.forEach((s) => skillSet.add(String(s)));
      }
      positions.forEach((p) => p.requiredSkills.forEach((s) => skillSet.add(s)));

      return {
        id: String(item.id ?? ''),
        companyCode: item.companyCode ? String(item.companyCode) : undefined,
        name: String(item.name ?? 'Doanh nghiệp'),
        address: String(item.address ?? ''),
        province: String(item.province ?? ''),
        district: item.district ? String(item.district) : null,
        latitude: Number(item.latitude),
        longitude: Number(item.longitude),
        website: item.website ? String(item.website) : null,
        description: item.description ? String(item.description) : null,
        logoUrl: item.logoUrl ? String(item.logoUrl) : null,
        isVerified: Boolean(item.isVerified),
        studentCount,
        openSlots,
        totalQuota,
        positions,
        skills: Array.from(skillSet),
      };
    });
}
