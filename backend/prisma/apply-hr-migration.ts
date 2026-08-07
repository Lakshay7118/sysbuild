/// <reference types="node" />
import { PrismaClient } from '@prisma/client';


const prisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DIRECT_URL || process.env.DATABASE_URL,
    },
  },
});

async function main() {
  console.log('Connecting directly to database DDL engine...');

  const ddlStatements = [
    `ALTER TABLE "departments" ADD COLUMN IF NOT EXISTS "description" TEXT;`,
    `ALTER TABLE "departments" ADD COLUMN IF NOT EXISTS "off_days" JSONB NOT NULL DEFAULT '["Sun"]';`,
    `ALTER TABLE "departments" ADD COLUMN IF NOT EXISTS "paid_leaves_per_cycle" INTEGER NOT NULL DEFAULT 1;`,
    `ALTER TABLE "departments" ADD COLUMN IF NOT EXISTS "short_leaves_per_cycle" INTEGER NOT NULL DEFAULT 2;`,
    `ALTER TABLE "departments" ADD COLUMN IF NOT EXISTS "shifts" JSONB NOT NULL DEFAULT '[]';`,

    `ALTER TABLE "employees" ADD COLUMN IF NOT EXISTS "role_id" TEXT;`,
    `ALTER TABLE "employees" ADD COLUMN IF NOT EXISTS "salary_basis" TEXT NOT NULL DEFAULT 'MONTHLY';`,
    `ALTER TABLE "employees" ADD COLUMN IF NOT EXISTS "daily_work_hours" DECIMAL(4,2) NOT NULL DEFAULT 8.0;`,
    `ALTER TABLE "employees" ADD COLUMN IF NOT EXISTS "payroll_cycle" TEXT NOT NULL DEFAULT 'MONTHLY';`,
    `ALTER TABLE "employees" ADD COLUMN IF NOT EXISTS "country" TEXT;`,
    `ALTER TABLE "employees" ADD COLUMN IF NOT EXISTS "state" TEXT;`,
    `ALTER TABLE "employees" ADD COLUMN IF NOT EXISTS "city" TEXT;`,
    `ALTER TABLE "employees" ADD COLUMN IF NOT EXISTS "address" TEXT;`,
    `ALTER TABLE "employees" ADD COLUMN IF NOT EXISTS "bank_name" TEXT;`,
    `ALTER TABLE "employees" ADD COLUMN IF NOT EXISTS "account_number" TEXT;`,
    `ALTER TABLE "employees" ADD COLUMN IF NOT EXISTS "ifsc_code" TEXT;`,
    `ALTER TABLE "employees" ADD COLUMN IF NOT EXISTS "upi_id" TEXT;`,
    `ALTER TABLE "employees" ADD COLUMN IF NOT EXISTS "advance_balance" DECIMAL(15,2) NOT NULL DEFAULT 0;`,

    `ALTER TABLE "attendances" ADD COLUMN IF NOT EXISTS "overtime_hours" DECIMAL(5,2) NOT NULL DEFAULT 0;`,
    `ALTER TABLE "attendances" ADD COLUMN IF NOT EXISTS "overtime_amount" DECIMAL(15,2) NOT NULL DEFAULT 0;`,
    `ALTER TABLE "attendances" ADD COLUMN IF NOT EXISTS "fine_amount" DECIMAL(15,2) NOT NULL DEFAULT 0;`,

    `ALTER TABLE "payrolls" ADD COLUMN IF NOT EXISTS "present_days" INTEGER NOT NULL DEFAULT 0;`,
    `ALTER TABLE "payrolls" ADD COLUMN IF NOT EXISTS "absent_days" INTEGER NOT NULL DEFAULT 0;`,
    `ALTER TABLE "payrolls" ADD COLUMN IF NOT EXISTS "half_days" INTEGER NOT NULL DEFAULT 0;`,
    `ALTER TABLE "payrolls" ADD COLUMN IF NOT EXISTS "paid_leaves" INTEGER NOT NULL DEFAULT 0;`,
    `ALTER TABLE "payrolls" ADD COLUMN IF NOT EXISTS "weekly_offs" INTEGER NOT NULL DEFAULT 0;`,
    `ALTER TABLE "payrolls" ADD COLUMN IF NOT EXISTS "overtime_amount" DECIMAL(15,2) NOT NULL DEFAULT 0;`,
    `ALTER TABLE "payrolls" ADD COLUMN IF NOT EXISTS "fine_deductions" DECIMAL(15,2) NOT NULL DEFAULT 0;`,
    `ALTER TABLE "payrolls" ADD COLUMN IF NOT EXISTS "paid_leave_deductions" DECIMAL(15,2) NOT NULL DEFAULT 0;`,
    `ALTER TABLE "payrolls" ADD COLUMN IF NOT EXISTS "advance_deducted" DECIMAL(15,2) NOT NULL DEFAULT 0;`,
    `ALTER TABLE "payrolls" ADD COLUMN IF NOT EXISTS "bank_account_id" TEXT;`,

    `CREATE TABLE IF NOT EXISTS "hr_bank_accounts" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "tenant_id" TEXT NOT NULL,
      "account_name" TEXT NOT NULL,
      "bank_name" TEXT NOT NULL,
      "account_number" TEXT NOT NULL,
      "ifsc_code" TEXT,
      "balance" DECIMAL(15,2) NOT NULL DEFAULT 0,
      "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updated_at" TIMESTAMP(3) NOT NULL
    );`,

    `CREATE TABLE IF NOT EXISTS "hr_bank_transactions" (
      "id" TEXT NOT NULL PRIMARY KEY,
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
      "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    );`,

    `CREATE TABLE IF NOT EXISTS "holidays" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "tenant_id" TEXT NOT NULL,
      "name" TEXT NOT NULL,
      "date" DATE NOT NULL,
      "department_id" TEXT,
      "is_paid" BOOLEAN NOT NULL DEFAULT true,
      "description" TEXT,
      "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updated_at" TIMESTAMP(3) NOT NULL
    );`,
  ];

  for (const sql of ddlStatements) {
    try {
      await prisma.$executeRawUnsafe(sql);
      console.log('Successfully executed:', sql.substring(0, 60));
    } catch (err: any) {
      console.error('DDL Statement error:', err.message);
    }
  }

  // Add FK constraints safely
  const fkStatements = [
    `DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'employees_role_id_fkey') THEN ALTER TABLE "employees" ADD CONSTRAINT "employees_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE SET NULL ON UPDATE CASCADE; END IF; END $$;`,
    `DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'payrolls_bank_account_id_fkey') THEN ALTER TABLE "payrolls" ADD CONSTRAINT "payrolls_bank_account_id_fkey" FOREIGN KEY ("bank_account_id") REFERENCES "hr_bank_accounts"("id") ON DELETE SET NULL ON UPDATE CASCADE; END IF; END $$;`,
  ];

  for (const fkSql of fkStatements) {
    try {
      await prisma.$executeRawUnsafe(fkSql);
    } catch (e: any) {
      console.log('FK Statement note:', e.message);
    }
  }

  console.log('PostgreSQL DDL Migration execution complete!');
}

main()
  .catch((e) => {
    console.error('Fatal migration error:', e);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
