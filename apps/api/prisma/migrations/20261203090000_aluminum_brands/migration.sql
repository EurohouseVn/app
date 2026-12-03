ALTER TABLE "Organization" ADD COLUMN "aluminumProfile" JSONB;
ALTER TABLE "Quotation" ADD COLUMN "aluminumBrand" TEXT NOT NULL DEFAULT 'Eurohouse';
