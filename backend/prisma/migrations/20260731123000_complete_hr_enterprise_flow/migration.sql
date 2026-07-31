-- Complete HR enterprise payroll, loan, and deduction ledger support.

ALTER TABLE "payrolls"
ADD COLUMN IF NOT EXISTS "present_days" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS "absent_days" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS "half_days" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS "paid_leaves" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS "weekly_offs" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS "unpaid_leaves" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS "overtime_amount" DECIMAL(15,2) NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS "fine_deductions" DECIMAL(15,2) NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS "absent_deduction_total" DECIMAL(15,2) NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS "half_day_deduction_total" DECIMAL(15,2) NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS "unpaid_leave_deduction_total" DECIMAL(15,2) NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS "other_deductions" DECIMAL(15,2) NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS "has_deduction_overflow" BOOLEAN NOT NULL DEFAULT false;

UPDATE "payrolls" SET "status" = 'DRAFT' WHERE "status" = 'PENDING';
ALTER TABLE "hr_bank_transactions" ADD COLUMN IF NOT EXISTS "loan_id" TEXT;

CREATE TABLE IF NOT EXISTS "hr_loans" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "employee_id" TEXT NOT NULL,
    "bank_account_id" TEXT NOT NULL,
    "total_amount" DECIMAL(15,2) NOT NULL,
    "outstanding_balance" DECIMAL(15,2) NOT NULL,
    "monthly_emi" DECIMAL(15,2) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "issued_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "closed_at" TIMESTAMP(3),
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "hr_loans_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "payroll_settings" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "default_absent_deduction_amount" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "default_half_day_deduction_amount" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "default_unpaid_leave_deduction_amount" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payroll_settings_pkey" PRIMARY KEY ("id")
);

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'hr_loans_tenant_id_fkey') THEN
        ALTER TABLE "hr_loans" ADD CONSTRAINT "hr_loans_tenant_id_fkey"
        FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'hr_loans_employee_id_fkey') THEN
        ALTER TABLE "hr_loans" ADD CONSTRAINT "hr_loans_employee_id_fkey"
        FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'hr_loans_bank_account_id_fkey') THEN
        ALTER TABLE "hr_loans" ADD CONSTRAINT "hr_loans_bank_account_id_fkey"
        FOREIGN KEY ("bank_account_id") REFERENCES "hr_bank_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'hr_bank_transactions_loan_id_fkey') THEN
        ALTER TABLE "hr_bank_transactions" ADD CONSTRAINT "hr_bank_transactions_loan_id_fkey"
        FOREIGN KEY ("loan_id") REFERENCES "hr_loans"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'payroll_settings_tenant_id_fkey') THEN
        ALTER TABLE "payroll_settings" ADD CONSTRAINT "payroll_settings_tenant_id_fkey"
        FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS "hr_loans_tenant_id_idx" ON "hr_loans"("tenant_id");
CREATE INDEX IF NOT EXISTS "hr_loans_employee_id_idx" ON "hr_loans"("employee_id");
CREATE INDEX IF NOT EXISTS "hr_loans_bank_account_id_idx" ON "hr_loans"("bank_account_id");
CREATE UNIQUE INDEX IF NOT EXISTS "payroll_settings_tenant_id_key" ON "payroll_settings"("tenant_id");
