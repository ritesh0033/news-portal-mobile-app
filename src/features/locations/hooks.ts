import { useQuery } from '@tanstack/react-query';
import type { SavedWard } from '@/stores/preferences.store';
import * as api from './api';

/** Geography is near-static: cache for a day, keep for a week. */
const LONG = { staleTime: 24 * 60 * 60_000, gcTime: 7 * 24 * 60 * 60_000 } as const;

export const locationKeys = {
  provinces: () => ['locations', 'provinces'] as const,
  districts: (province: number | 'all') => ['locations', 'districts', province] as const,
  municipalities: (district: number) => ['locations', 'municipalities', district] as const,
  wards: (municipality: number) => ['locations', 'wards', municipality] as const,
};

export function useProvinces() {
  return useQuery({ queryKey: locationKeys.provinces(), queryFn: ({ signal }) => api.listProvinces(signal), ...LONG });
}

export function useDistricts(province: number | null) {
  return useQuery({
    queryKey: locationKeys.districts(province ?? 0),
    queryFn: ({ signal }) => api.listDistricts(province ?? undefined, signal),
    enabled: province != null,
    ...LONG,
  });
}

export function useMunicipalities(district: number | null) {
  return useQuery({
    queryKey: locationKeys.municipalities(district ?? 0),
    queryFn: ({ signal }) => api.listMunicipalities(district as number, signal),
    enabled: district != null,
    ...LONG,
  });
}

export function useWards(municipality: number | null) {
  return useQuery({
    queryKey: locationKeys.wards(municipality ?? 0),
    queryFn: ({ signal }) => api.listWards(municipality as number, signal),
    enabled: municipality != null,
    ...LONG,
  });
}

/** Walks a ward id up its chain — used after login when the server has a saved ward. */
export async function resolveWard(wardId: number): Promise<SavedWard> {
  const ward = await api.getWard(wardId);
  const municipality = await api.getMunicipality(ward.municipality);
  const district = await api.getDistrict(municipality.district);
  const province = await api.getProvince(district.province);
  const named = (x: { id: number; name: string; name_np: string }) => ({ id: x.id, name: x.name, name_np: x.name_np });
  return {
    id: ward.id,
    wardNumber: ward.ward_number,
    municipality: named(municipality),
    district: named(district),
    province: named(province),
  };
}
