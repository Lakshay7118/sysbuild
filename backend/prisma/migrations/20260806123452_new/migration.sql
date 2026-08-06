/*
  Warnings:

  - You are about to drop the `project_estimations` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `project_tenders` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "procurement_returns" DROP CONSTRAINT "procurement_returns_goods_receipt_id_fkey";

-- DropForeignKey
ALTER TABLE "procurement_returns" DROP CONSTRAINT "procurement_returns_purchase_order_id_fkey";

-- DropForeignKey
ALTER TABLE "procurement_returns" DROP CONSTRAINT "procurement_returns_tenant_id_fkey";

-- DropForeignKey
ALTER TABLE "project_estimations" DROP CONSTRAINT "project_estimations_project_id_fkey";

-- DropForeignKey
ALTER TABLE "project_estimations" DROP CONSTRAINT "project_estimations_tenant_id_fkey";

-- DropForeignKey
ALTER TABLE "project_tenders" DROP CONSTRAINT "project_tenders_project_id_fkey";

-- DropForeignKey
ALTER TABLE "project_tenders" DROP CONSTRAINT "project_tenders_tenant_id_fkey";

-- DropForeignKey
ALTER TABLE "supplier_quote_comparisons" DROP CONSTRAINT "supplier_quote_comparisons_tenant_id_fkey";

-- DropForeignKey
ALTER TABLE "warehouse_bins" DROP CONSTRAINT "warehouse_bins_tenant_id_fkey";

-- DropForeignKey
ALTER TABLE "warehouse_bins" DROP CONSTRAINT "warehouse_bins_warehouse_id_fkey";

-- DropForeignKey
ALTER TABLE "warehouse_transfers" DROP CONSTRAINT "warehouse_transfers_from_warehouse_id_fkey";

-- DropForeignKey
ALTER TABLE "warehouse_transfers" DROP CONSTRAINT "warehouse_transfers_tenant_id_fkey";

-- DropForeignKey
ALTER TABLE "warehouse_transfers" DROP CONSTRAINT "warehouse_transfers_to_warehouse_id_fkey";

-- DropIndex
DROP INDEX "roles_tenant_id_archived_at_idx";

-- AlterTable
ALTER TABLE "payrolls" ALTER COLUMN "status" SET DEFAULT 'DRAFT';

-- AlterTable
ALTER TABLE "procurement_returns" ALTER COLUMN "updated_at" DROP DEFAULT;

-- AlterTable
ALTER TABLE "supplier_quote_comparisons" ALTER COLUMN "updated_at" DROP DEFAULT;

-- AlterTable
ALTER TABLE "warehouse_bins" ALTER COLUMN "updated_at" DROP DEFAULT;

-- AlterTable
ALTER TABLE "warehouse_transfers" ALTER COLUMN "updated_at" DROP DEFAULT;

-- DropTable
DROP TABLE "project_estimations";

-- DropTable
DROP TABLE "project_tenders";

-- AddForeignKey
ALTER TABLE "warehouse_bins" ADD CONSTRAINT "warehouse_bins_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "warehouse_bins" ADD CONSTRAINT "warehouse_bins_warehouse_id_fkey" FOREIGN KEY ("warehouse_id") REFERENCES "warehouses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "warehouse_transfers" ADD CONSTRAINT "warehouse_transfers_from_warehouse_id_fkey" FOREIGN KEY ("from_warehouse_id") REFERENCES "warehouses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "warehouse_transfers" ADD CONSTRAINT "warehouse_transfers_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "warehouse_transfers" ADD CONSTRAINT "warehouse_transfers_to_warehouse_id_fkey" FOREIGN KEY ("to_warehouse_id") REFERENCES "warehouses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "procurement_returns" ADD CONSTRAINT "procurement_returns_goods_receipt_id_fkey" FOREIGN KEY ("goods_receipt_id") REFERENCES "goods_receipts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "procurement_returns" ADD CONSTRAINT "procurement_returns_purchase_order_id_fkey" FOREIGN KEY ("purchase_order_id") REFERENCES "purchase_orders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "procurement_returns" ADD CONSTRAINT "procurement_returns_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "supplier_quote_comparisons" ADD CONSTRAINT "supplier_quote_comparisons_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
