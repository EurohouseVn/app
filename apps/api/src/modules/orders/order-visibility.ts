// Đơn NPP bán xuống xưởng là số liệu kinh doanh của NPP: công ty (Admin/Staff) chỉ được xem sản lượng,
// không xem giá, khách, ghi chú. Đơn công ty bán cho NPP (ADMIN_TO_NPP) và đơn NPP đặt công ty (NPP_TO_ADMIN) giữ nguyên.

const COMPANY_NPP_SOURCES = new Set(['ADMIN_TO_NPP', 'NPP_TO_ADMIN']);

type OrderLike = { sourceType?: string | null; nppOrgId?: string | null };

export function isNppResaleOrder(order: OrderLike): boolean {
  return Boolean(order.nppOrgId) && !COMPANY_NPP_SOURCES.has(order.sourceType ?? '');
}

const BLANK_TEXT_FIELDS = [
  'customerName', 'customerPhone', 'deliveryAddress', 'note', 'accessoriesNote', 'dueNote', 'pricingNote',
  'customerCode', 'invoiceNo', 'poNo', 'factoryName', 'dealerName',
] as const;

export function redactNppResaleForCompany<T extends Record<string, any>>(order: T): T {
  const out: Record<string, any> = { ...order };
  for (const f of BLANK_TEXT_FIELDS) if (f in out) out[f] = '';
  for (const f of ['totalAmount', 'pricingDiscountAmount', 'pricingSurchargeAmount']) if (f in out) out[f] = 0;
  if ('finalUnitPricePerKg' in out) out.finalUnitPricePerKg = null;
  if ('factoryOrgId' in out) out.factoryOrgId = null;
  if ('factoryOrg' in out) out.factoryOrg = null;
  if ('createdBy' in out) out.createdBy = null;
  if (Array.isArray(out.items)) {
    out.items = out.items.map((it: Record<string, any>) => ({ ...it, unitPrice: 0, totalPrice: 0 }));
  }
  if (Array.isArray(out.colorWeighings)) {
    out.colorWeighings = out.colorWeighings.map((w: Record<string, any>) => ({ ...w, unitPricePerKg: 0, amount: 0 }));
  }
  if (Array.isArray(out.histories)) {
    out.histories = out.histories.map((h: Record<string, any>) => ({ ...h, note: '' }));
  }
  return out as T;
}
