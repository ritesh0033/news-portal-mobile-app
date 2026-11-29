// Mirrors backend/locations/serializers.py — not edition-scoped.

export interface Province {
  id: number;
  name: string;
  name_np: string;
  code: string;
}

export interface District {
  id: number;
  province: number;
  name: string;
  name_np: string;
  code: string;
}

export type MunicipalityType = 'metropolitan' | 'sub_metropolitan' | 'municipality' | 'rural_municipality';

export interface Municipality {
  id: number;
  district: number;
  name: string;
  name_np: string;
  code: string | null;
  type: MunicipalityType;
  total_wards: number;
}

export interface Ward {
  id: number;
  municipality: number;
  ward_number: number;
}
