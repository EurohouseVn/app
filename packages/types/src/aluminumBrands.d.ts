export type OtherAluminumBrand = {
  name: string;
  colors: string[];
  systems: string[];
  doorTypes: string[];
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
