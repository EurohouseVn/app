import { resolveBrandOptions } from '@eurohouse/types';

export const EUROHOUSE_DEFAULTS = { color: 'Màu Café Metalic', system: 'Hệ Ecento 70', doorType: 'Cửa 1 cánh 110' };

type BrandItem = { color?: string; system?: string; doorType?: string; templateId?: string };

/** null = Eurohouse (danh sách có sẵn của app); ngược lại là danh sách người dùng đã nhập ở hồ sơ cơ sở. */
export function brandFieldOptions(profile: unknown, brand: string): { colors: string[]; systems: string[]; doorTypes: string[] } | null {
  const options = resolveBrandOptions(profile, brand);
  if (options.isEurohouse) return null;
  return { colors: options.colors, systems: options.systems, doorTypes: options.doorTypes };
}

type ListKey = 'colors' | 'systems' | 'doorTypes';

function fromOtherBrand(value: string | undefined, profile: unknown, key: ListKey) {
  if (!value) return false;
  const others = (profile as { others?: Array<Partial<Record<ListKey, string[]>>> } | null)?.others ?? [];
  return others.some((brand) => (brand[key] ?? []).includes(value));
}

/** Đổi hãng nhôm: bỏ các lựa chọn không thuộc hãng mới, và bỏ công thức cắt (chỉ của Eurohouse). */
export function itemsForBrandChange<T extends BrandItem>(items: T[], profile: unknown, brand: string): T[] {
  const options = brandFieldOptions(profile, brand);
  return items.map((item) => {
    if (!options) {
      const pick = (value: string | undefined, key: ListKey, fallback: string) => (!value || fromOtherBrand(value, profile, key) ? fallback : value);
      const system = pick(item.system, 'systems', EUROHOUSE_DEFAULTS.system);
      const reset = system !== item.system;
      return {
        ...item,
        color: pick(item.color, 'colors', EUROHOUSE_DEFAULTS.color),
        system,
        doorType: reset ? EUROHOUSE_DEFAULTS.doorType : pick(item.doorType, 'doorTypes', EUROHOUSE_DEFAULTS.doorType),
      };
    }
    const keep = (value: string | undefined, list: string[]) => (value && list.includes(value) ? value : '');
    return { ...item, color: keep(item.color, options.colors), system: keep(item.system, options.systems), doorType: keep(item.doorType, options.doorTypes), templateId: undefined };
  });
}
