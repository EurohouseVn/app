export const EUROHOUSE_BRAND = 'Eurohouse';
export const MAX_OTHER_BRANDS = 10;
export const MAX_VALUES_PER_LIST = 40;
export const MAX_TEXT_LENGTH = 60;

function cleanText(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, MAX_TEXT_LENGTH);
}

function foldKey(value) {
  return cleanText(value).toLowerCase();
}

function cleanNumber(value, max, decimals = 2) {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(String(value).replace(',', '.'));
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.min(Number(n.toFixed(decimals)), max);
}

function cleanList(value) {
  if (!Array.isArray(value)) return [];
  const seen = new Set();
  const out = [];
  for (const entry of value) {
    const text = cleanText(entry);
    const key = foldKey(text);
    if (!text || seen.has(key)) continue;
    seen.add(key);
    out.push(text);
    if (out.length >= MAX_VALUES_PER_LIST) break;
  }
  return out;
}

export function normalizeAluminumProfile(raw) {
  const source = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const others = [];
  const seen = new Set([foldKey(EUROHOUSE_BRAND)]);
  for (const entry of Array.isArray(source.others) ? source.others : []) {
    if (!entry || typeof entry !== 'object') continue;
    const name = cleanText(entry.name);
    const key = foldKey(name);
    if (!name || seen.has(key)) continue;
    seen.add(key);
    others.push({
      name,
      colors: cleanList(entry.colors),
      systems: cleanList(entry.systems),
      doorTypes: cleanList(entry.doorTypes),
      kgPerM2: cleanNumber(entry.kgPerM2, 100),
      pricePerKg: cleanNumber(entry.pricePerKg, 100_000_000, 0),
    });
    if (others.length >= MAX_OTHER_BRANDS) break;
  }
  const eurohouse = source.eurohouse === false && others.length > 0 ? false : true;
  return { eurohouse, others };
}

export function listBrandChoices(profile) {
  const normalized = normalizeAluminumProfile(profile);
  return [...(normalized.eurohouse ? [EUROHOUSE_BRAND] : []), ...normalized.others.map((brand) => brand.name)];
}

export function resolveBrandOptions(profile, brandName) {
  const key = foldKey(brandName);
  if (!key || key === foldKey(EUROHOUSE_BRAND)) return { isEurohouse: true, colors: [], systems: [], doorTypes: [] };
  const brand = normalizeAluminumProfile(profile).others.find((candidate) => foldKey(candidate.name) === key);
  return { isEurohouse: false, colors: brand?.colors ?? [], systems: brand?.systems ?? [], doorTypes: brand?.doorTypes ?? [] };
}

export function normalizeQuotationBrand(value) {
  const text = cleanText(value);
  if (!text || foldKey(text) === foldKey(EUROHOUSE_BRAND)) return EUROHOUSE_BRAND;
  return text;
}

/** Thông tin ước tính giá vốn của một hãng khác: kg nhôm trên m² và đơn giá đ/kg do người dùng nhập (null nếu chưa nhập). */
export function brandCostInputs(profile, brandName) {
  const key = foldKey(brandName);
  const brand = normalizeAluminumProfile(profile).others.find((candidate) => foldKey(candidate.name) === key);
  return { kgPerM2: brand?.kgPerM2 ?? null, pricePerKg: brand?.pricePerKg ?? null };
}
