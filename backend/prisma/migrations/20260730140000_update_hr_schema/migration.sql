-- AlterTable "departments"
ALTER TABLE "departments" ADD COLUMN IF NOT EXISTS "description" TEXT,
ADD COLUMN IF NOT EXISTS "off_days" JSONB NOT NULL DEFAULT '["Sun"]',
ADD COLUMN IF NOT EXISTS "paid_leaves_per_cycle" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN IF NOT EXISTS "short_leaves_per_cycle" INTEGER NOT NULL DEFAULT 2,
ADD COLUMN IF NOT EXISTS "shifts" JSONB NOT NULL DEFAULT '[]';

-- AlterTable "employees"
ALTER TABLE "employees" ADD COLUMN IF NOT EXISTS "role_id" TEXT,
ADD COLUMN IF NOT EXISTS "salary_basis" TEXT NOT NULL DEFAULT 'MONTHLY',
ADD COLUMN IF NOT EXISTS "daily_work_hours" DECIMAL(4,2) NOT NULL DEFAULT 8.0,
ADD COLUMN IF NOT EXISTS "payroll_cycle" TEXT NOT NULL DEFAULT 'MONTHLY',
ADD COLUMN IF NOT EXISTS "country" TEXT,
ADD COLUMN IF NOT EXISTS "state" TEXT,
ADD COLUMN IF NOT EXISTS "city" TEXT,
ADD COLUMN IF NOT EXISTS "address" TEXT,
ADD COLUMN IF NOT EXISTS "bank_name" TEXT,
ADD COLUMN IF NOT EXISTS "account_number" TEXT,
ADD COLUMN IF NOT EXISTS "ifsc_code" TEXT,
ADD COLUMN IF NOT EXISTS "upi_id" TEXT,
ADD COLUMN IF NOT EXISTS "advance_balance" DECIMAL(15,2) NOT NULL DEFAULT 0;

-- AlterTable "attendances"
ALTER TABLE "attendances" ADD COLUMN IF NOT EXISTS "overtime_hours" DECIMAL(5,2) NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS "overtime_amount" DECIMAL(15,2) NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS "fine_amount" DECIMAL(15,2) NOT NULL DEFAULT 0;

-- AlterTable "payrolls"
ALTER TABLE "payrolls" ADD COLUMN IF NOT EXISTS "paid_leave_deductions" DECIMAL(15,2) NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS "advance_deducted" DECIMAL(15,2) NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS "bank_account_id" TEXT;

-- CreateTable "hr_bank_accounts"
CREATE TABLE IF NOT EXISTS "hr_bank_accounts" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "account_name" TEXT NOT NULL,
    "bank_name" TEXT NOT NULL,
    "account_number" TEXT NOT NULL,
    "ifsc_code" TEXT,
    "balance" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "hr_bank_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable "hr_bank_transactions"
CREATE TABLE IF NOT EXISTS "hr_bank_transactions" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "bank_account_id" TEXT NOT NULL,
    "employee_id" TEXT,
    "payroll_id" TEXT,
    "party_name" TEXT NOT NULL,
    "details" TEXT NOT NULL,
    "sub_details" TEXT,
    "type" TEXT NOT NULL,
    "amount" DECIMAL(15,2) NOT NULL,
    "balance_after" DECIMAL(15,2) NOT NULL,
    "transaction_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "hr_bank_transactions_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'employees_role_id_fkey') THEN
        ALTER TABLE "employees" ADD CONSTRAINT "employees_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'payrolls_bank_account_id_fkey') THEN
        ALTER TABLE "payrolls" ADD CONSTRAINT "payrolls_bank_account_id_fkey" FOREIGN KEY ("bank_account_id") REFERENCES "hr_bank_accounts"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'hr_bank_accounts_tenant_id_fkey') THEN
        ALTER TABLE "hr_bank_accounts" ADD CONSTRAINT "hr_bank_accounts_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'hr_bank_transactions_tenant_id_fkey') THEN
        ALTER TABLE "hr_bank_transactions" ADD CONSTRAINT "hr_bank_transactions_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'hr_bank_transactions_bank_account_id_fkey') THEN
        ALTER TABLE "hr_bank_transactions" ADD CONSTRAINT "hr_bank_transactions_bank_account_id_fkey" FOREIGN KEY ("bank_account_id") REFERENCES "hr_bank_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'hr_bank_transactions_employee_id_fkey') THEN
        ALTER TABLE "hr_bank_transactions" ADD CONSTRAINT "hr_bank_transactions_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'hr_bank_transactions_payroll_id_fkey') THEN
        ALTER TABLE "hr_bank_transactions" ADD CONSTRAINT "hr_bank_transactions_payroll_id_fkey" FOREIGN KEY ("payroll_id") REFERENCES "payrolls"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;
