export const DEFAULT_MARGINS = [15, 25, 35];
export const MAX_MARGIN_PCT = 300;

function fold(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

/** Khớp tên màu hiển thị (hoặc mã) với danh mục màu; bỏ dấu, hoa thường và chữ "Màu". */
export function matchColorCode(name, colors) {
  const needle = fold(name).replace(/^mau/, '');
  if (!needle) return null;
  for (const color of colors) {
    if (fold(color.code).replace(/^mau/, '') === needle || fold(color.name).replace(/^mau/, '') === needle) return color.code;
  }
  return null;
}

/** Giá chào gợi ý = giá vốn cộng % lãi trên giá vốn, làm tròn lên 1.000 đ. */
export function suggestPrices(cost, margins = DEFAULT_MARGINS) {
  if (!Number.isFinite(cost) || cost <= 0) return [];
  const cleaned = [];
  for (const raw of margins) {
    const pct = Number(raw);
    if (!Number.isFinite(pct) || pct < 0) continue;
    cleaned.push(Math.min(pct, MAX_MARGIN_PCT));
  }
  return cleaned.map((marginPct) => {
    const price = Math.ceil((cost * (1 + marginPct / 100)) / 1000 - 1e-9) * 1000;
    return { marginPct, price, profit: price - Math.round(cost) };
  });
}

/**
 * Tổng hợp giá vốn dự tính. Thiếu đơn giá nhôm (hoặc không có dòng nhôm nào) thì KHÔNG đoán:
 * totalCost = null, không gợi ý giá, và nêu rõ còn thiếu gì.
 */
export function summarizeCostEstimate(input) {
  const missing = [...(input.extraMissing ?? [])];
  let aluminumKg = 0;
  let aluminumAmount = 0;
  for (const row of input.aluminum) {
    const kg = Number(row.kg) || 0;
    aluminumKg += kg;
    const price = Number(row.pricePerKg);
    if (!(price > 0)) {
      missing.push(`Chưa có đơn giá nhôm cho ${row.label}.`);
      continue;
    }
    aluminumAmount += Math.round(kg * price);
  }
  if (input.aluminum.length === 0 && missing.length === 0) missing.push('Chưa tính được kg nhôm cho báo giá này.');
  const accessoriesCost = Math.max(0, Math.round(Number(input.accessoriesCost) || 0));
  const otherCost = ['laborCost', 'installCost', 'depreciation'].reduce((sum, key) => sum + Math.max(0, Math.round(Number(input[key]) || 0)), 0);
  const complete = missing.length === 0;
  const totalCost = complete ? aluminumAmount + accessoriesCost + otherCost : null;
  return {
    complete,
    missing,
    aluminumKg: Number(aluminumKg.toFixed(2)),
    aluminumAmount,
    accessoriesCost,
    otherCost,
    totalCost,
    suggestions: totalCost ? suggestPrices(totalCost, input.margins ?? DEFAULT_MARGINS) : [],
  };
}
