-- Persist remaining procurement submodules: returns, supplier quote comparisons,
-- warehouse bin tags, and inter-warehouse transfers.

CREATE TABLE IF NOT EXISTS "warehouse_bins" (
  "id" TEXT PRIMARY KEY,
  "tenant_id" TEXT NOT NULL,
  "warehouse_id" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "warehouse_bins_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE,
  CONSTRAINT "warehouse_bins_warehouse_id_fkey" FOREIGN KEY ("warehouse_id") REFERENCES "warehouses"("id") ON DELETE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "warehouse_bins_tenant_warehouse_code_key"
  ON "warehouse_bins"("tenant_id", "warehouse_id", "code");
CREATE INDEX IF NOT EXISTS "warehouse_bins_tenant_id_idx" ON "warehouse_bins"("tenant_id");
CREATE INDEX IF NOT EXISTS "warehouse_bins_warehouse_id_idx" ON "warehouse_bins"("warehouse_id");

CREATE TABLE IF NOT EXISTS "warehouse_transfers" (
  "id" TEXT PRIMARY KEY,
  "tenant_id" TEXT NOT NULL,
  "transfer_no" TEXT NOT NULL,
  "from_warehouse_id" TEXT NOT NULL,
  "to_warehouse_id" TEXT NOT NULL,
  "item_name" TEXT NOT NULL,
  "quantity" INTEGER NOT NULL DEFAULT 0,
  "transfer_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "status" TEXT NOT NULL DEFAULT 'DISPATCHED',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "warehouse_transfers_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE,
  CONSTRAINT "warehouse_transfers_from_warehouse_id_fkey" FOREIGN KEY ("from_warehouse_id") REFERENCES "warehouses"("id"),
  CONSTRAINT "warehouse_transfers_to_warehouse_id_fkey" FOREIGN KEY ("to_warehouse_id") REFERENCES "warehouses"("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "warehouse_transfers_tenant_transfer_no_key"
  ON "warehouse_transfers"("tenant_id", "transfer_no");
CREATE INDEX IF NOT EXISTS "warehouse_transfers_tenant_id_idx" ON "warehouse_transfers"("tenant_id");

CREATE TABLE IF NOT EXISTS "procurement_returns" (
  "id" TEXT PRIMARY KEY,
  "tenant_id" TEXT NOT NULL,
  "return_number" TEXT NOT NULL,
  "purchase_order_id" TEXT,
  "goods_receipt_id" TEXT,
  "po_number" TEXT,
  "grn_number" TEXT,
  "vendor_name" TEXT,
  "item_description" TEXT NOT NULL,
  "quantity_returned" INTEGER NOT NULL DEFAULT 0,
  "unit" TEXT,
  "reason" TEXT NOT NULL,
  "credit_note_number" TEXT,
  "credit_amount" DECIMAL(15, 2) NOT NULL DEFAULT 0,
  "return_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "status" TEXT NOT NULL DEFAULT 'RAISED',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "procurement_returns_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE,
  CONSTRAINT "procurement_returns_purchase_order_id_fkey" FOREIGN KEY ("purchase_order_id") REFERENCES "purchase_orders"("id"),
  CONSTRAINT "procurement_returns_goods_receipt_id_fkey" FOREIGN KEY ("goods_receipt_id") REFERENCES "goods_receipts"("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "procurement_returns_tenant_return_number_key"
  ON "procurement_returns"("tenant_id", "return_number");
CREATE INDEX IF NOT EXISTS "procurement_returns_tenant_id_idx" ON "procurement_returns"("tenant_id");

CREATE TABLE IF NOT EXISTS "supplier_quote_comparisons" (
  "id" TEXT PRIMARY KEY,
  "tenant_id" TEXT NOT NULL,
  "rfq_number" TEXT NOT NULL,
  "material_name" TEXT NOT NULL,
  "quantity" DECIMAL(15, 2) NOT NULL DEFAULT 0,
  "unit" TEXT,
  "project" TEXT,
  "quotes" JSONB NOT NULL DEFAULT '[]',
  "status" TEXT NOT NULL DEFAULT 'OPEN',
  "awarded_vendor_name" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "supplier_quote_comparisons_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "supplier_quote_comparisons_tenant_rfq_number_key"
  ON "supplier_quote_comparisons"("tenant_id", "rfq_number");
CREATE INDEX IF NOT EXISTS "supplier_quote_comparisons_tenant_id_idx" ON "supplier_quote_comparisons"("tenant_id");
