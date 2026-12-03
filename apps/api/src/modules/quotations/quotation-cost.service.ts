import { Injectable } from '@nestjs/common';
import {
  brandCostInputs,
  matchColorCode,
  normalizeQuotationBrand,
  summarizeCostEstimate,
  type CostAluminumRow,
  type QuotationInput,
} from '@eurohouse/types';
import type { JwtUser } from '../../auth/current-user.decorator';
import { PrismaService } from '../../prisma/prisma.service';
import { CatalogService } from '../catalog/catalog.service';
import { QuotationBomService } from './quotation-bom.service';
import { QuotationsService } from './quotations.service';

export const COST_DISCLAIMER = 'Giá vốn chỉ là ước tính sơ bộ để bạn tham khảo khi chào giá, không in lên báo giá gửi chủ nhà.';

type AluminumDetail = CostAluminumRow & { system: string; color: string; bars?: number; usedKg?: number; amount: number | null };

/**
 * Giá vốn dự tính của một báo giá: dùng lại engine công thức cắt (QuotationBomService), bảng giá nhôm theo màu của NPP
 * (NppColorPrice) và các khoản phụ kiện người dùng đã nhập. Không đoán số còn thiếu.
 */
@Injectable()
export class QuotationCostService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly bom: QuotationBomService,
    private readonly catalog: CatalogService,
    private readonly quotations: QuotationsService,
  ) {}

  async estimate(input: QuotationInput & { margins?: number[] }, user: JwtUser, formulaAllowed: boolean) {
    const brand = normalizeQuotationBrand(input.aluminumBrand);
    const organization = user.organizationId
      ? await this.prisma.organization.findUnique({ where: { id: user.organizationId } })
      : null;
    const notes: string[] = [];
    const issues: string[] = [];
    let aluminum: AluminumDetail[] = [];

    if (brand === 'Eurohouse') {
      aluminum = await this.eurohouseAluminum(input, organization as any, formulaAllowed, issues, notes);
    } else {
      aluminum = this.otherBrandAluminum(input, organization as any, brand, issues);
    }

    const accessoriesCost = this.accessoriesCost(input);
    const summary = summarizeCostEstimate({
      aluminum,
      accessoriesCost,
      laborCost: input.laborCost,
      installCost: input.installCost,
      depreciation: input.depreciation,
      margins: input.margins,
      extraMissing: issues,
    });
    return {
      brand,
      aluminum: aluminum.map((row) => ({ ...row, amount: row.pricePerKg && row.pricePerKg > 0 ? Math.round(row.kg * row.pricePerKg) : null })),
      summary,
      notes,
      disclaimer: COST_DISCLAIMER,
    };
  }

  private accessoriesCost(input: QuotationInput) {
    const perItem = input.items.reduce((sum, item) => sum + (item.includesAccessories === false ? (item.accessoriesPrice || 0) * (item.quantity || 1) : 0), 0);
    const extras = this.quotations.calcQuotation(input).extraProductsAmount ?? 0;
    return (input.accessoryCost || 0) + perItem + extras;
  }

  private async eurohouseAluminum(input: QuotationInput, organization: any, formulaAllowed: boolean, issues: string[], notes: string[]): Promise<AluminumDetail[]> {
    if (!formulaAllowed) {
      issues.push('Cơ sở chưa được kích hoạt công thức cắt Eurohouse nên chưa tính được kg nhôm.');
      return [];
    }
    const nppOrgId = organization?.type === 'NPP' ? organization.id : organization?.managedByNppId ?? null;
    const estimate = await this.bom.estimateAluminum(
      input.items.map((item) => ({
        templateId: item.templateId ?? null,
        system: item.system ?? '',
        widthMm: item.widthMm,
        heightMm: item.heightMm,
        quantity: item.quantity,
        color: item.color ?? null,
        dynamicInputs: item.dynamicInputs ?? {},
      })),
      { defaultColor: 'CAFE_METALIC' },
    );
    issues.push(...estimate.issues);
    if (!nppOrgId) issues.push('Cơ sở chưa liên kết NPP nên chưa có đơn giá nhôm theo màu.');

    const colors = await this.catalog.colors();
    const priceRows = nppOrgId ? await this.prisma.nppColorPrice.findMany({ where: { nppOrgId } }) : [];
    const priceByCode = new Map(priceRows.map((row) => [row.colorCode, row]));
    let usedBundle = false;
    const rows = estimate.rows.map((row): AluminumDetail => {
      const code = matchColorCode(row.colorCode, colors);
      const colorName = colors.find((color) => color.code === code)?.name ?? row.colorCode;
      const price = code ? priceByCode.get(code) : undefined;
      let pricePerKg: number | null = null;
      if (price && price.barePricePerKg > 0) pricePerKg = price.barePricePerKg;
      else if (price && price.bundlePricePerKg > 0) {
        pricePerKg = price.bundlePricePerKg;
        usedBundle = true;
      }
      return {
        key: `${row.systemName}|${colorName}`,
        label: `${row.systemName} · ${colorName}`,
        system: row.systemName,
        color: colorName,
        kg: row.orderKg,
        usedKg: row.usedKg,
        bars: row.bars,
        pricePerKg,
        amount: null,
      };
    });
    if (rows.length) notes.push('Kg nhôm tính theo số cây phải mua (đã gồm đoạn dư), đơn giá là giá nhôm trần theo màu mà NPP đã nhập.');
    if (usedBundle) notes.push('Có màu chưa nhập giá nhôm trần nên tạm dùng giá bó nguyên.');
    return rows;
  }

  private otherBrandAluminum(input: QuotationInput, organization: any, brand: string, issues: string[]): AluminumDetail[] {
    const { kgPerM2, pricePerKg } = brandCostInputs(organization?.aluminumProfile, brand);
    if (!kgPerM2) issues.push(`Hãng ${brand} chưa có "kg nhôm trên m²" ở Hồ sơ cơ sở nên chưa tính được kg nhôm.`);
    if (!pricePerKg) issues.push(`Hãng ${brand} chưa có đơn giá nhôm (đ/kg) ở Hồ sơ cơ sở.`);
    if (!kgPerM2) return [];
    const grouped = new Map<string, AluminumDetail>();
    for (const item of input.items) {
      const area = (item.widthMm / 1000) * (item.heightMm / 1000) * (item.quantity || 1);
      const system = item.system || '(chưa chọn hệ)';
      const color = item.color || '(chưa chọn màu)';
      const key = `${system}|${color}`;
      const row = grouped.get(key) ?? { key, label: `${system} · ${color}`, system, color, kg: 0, pricePerKg: pricePerKg ?? null, amount: null };
      row.kg = Number((row.kg + area * kgPerM2).toFixed(2));
      grouped.set(key, row);
    }
    return Array.from(grouped.values());
  }
}
