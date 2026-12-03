export type OtherAluminumBrand = {
  name: string;
  colors: string[];
  systems: string[];
  doorTypes: string[];
  /** Kg nhôm trên mỗi m² cửa (ước tính, người dùng nhập). */
  kgPerM2: number | null;
  /** Đơn giá nhôm đ/kg của hãng này (người dùng nhập). */
  pricePerKg: number | null;
};

export type AluminumBrandProfile = {
  eurohouse: boolean;
  others: OtherAluminumBrand[];
};

export type AluminumBrandOptions = {
  isEurohouse: boolean;
  colors: string[];
  systems: string[];
  doorTypes: string[];
};

export declare const EUROHOUSE_BRAND: 'Eurohouse';
export declare const MAX_OTHER_BRANDS: number;
export declare const MAX_VALUES_PER_LIST: number;
export declare const MAX_TEXT_LENGTH: number;
export declare function normalizeAluminumProfile(raw: unknown): AluminumBrandProfile;
export declare function listBrandChoices(profile: unknown): string[];
export declare function resolveBrandOptions(profile: unknown, brandName?: string | null): AluminumBrandOptions;
export declare function normalizeQuotationBrand(value?: string | null): string;
export declare function brandCostInputs(profile: unknown, brandName?: string | null): { kgPerM2: number | null; pricePerKg: number | null };
