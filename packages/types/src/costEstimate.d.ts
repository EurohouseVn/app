export type ColorRef = { code: string; name: string };

export type CostAluminumRow = { key: string; label: string; kg: number; pricePerKg: number | null };

export type CostSummaryInput = {
  aluminum: CostAluminumRow[];
  accessoriesCost: number;
  laborCost: number;
  installCost: number;
  depreciation: number;
  margins?: number[];
  /** Lý do chưa đủ dữ liệu do nơi gọi phát hiện (thiếu công thức, thiếu NPP...). */
  extraMissing?: string[];
};

export type PriceSuggestion = { marginPct: number; price: number; profit: number };

export type CostSummary = {
  complete: boolean;
  missing: string[];
  aluminumKg: number;
  aluminumAmount: number;
  accessoriesCost: number;
  otherCost: number;
  totalCost: number | null;
  suggestions: PriceSuggestion[];
};

export declare const DEFAULT_MARGINS: number[];
export declare const MAX_MARGIN_PCT: number;
export declare function matchColorCode(name: string | null | undefined, colors: ColorRef[]): string | null;
export declare function suggestPrices(cost: number, margins?: number[]): PriceSuggestion[];
export declare function summarizeCostEstimate(input: CostSummaryInput): CostSummary;
