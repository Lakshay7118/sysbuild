-- =============================================================================
-- Migration: 20260730160000_fix_schema_drift
-- Purpose  : Make the database EXACTLY match schema.prisma.
--            All statements are fully idempotent and safe to re-run.
--            No existing data is deleted.
-- =============================================================================

DO $fix$ BEGIN

-- ═══════════════════════════════════════════════════════════════════════════
-- SECTION 1: MISSING COLUMNS ON EXISTING TABLES
-- ═══════════════════════════════════════════════════════════════════════════

-- ── 1.1  users ──────────────────────────────────────────────────────────────
IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='users') THEN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='users' AND column_name='email_verified') THEN
        ALTER TABLE "users" ADD COLUMN "email_verified" BOOLEAN NOT NULL DEFAULT false;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='users' AND column_name='email_verified_at') THEN
        ALTER TABLE "users" ADD COLUMN "email_verified_at" TIMESTAMP(3);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='users' AND column_name='password_changed_at') THEN
        ALTER TABLE "users" ADD COLUMN "password_changed_at" TIMESTAMP(3);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='users' AND column_name='failed_login_attempts') THEN
        ALTER TABLE "users" ADD COLUMN "failed_login_attempts" INTEGER NOT NULL DEFAULT 0;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='users' AND column_name='locked_until') THEN
        ALTER TABLE "users" ADD COLUMN "locked_until" TIMESTAMP(3);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='users' AND column_name='refresh_token_version') THEN
        ALTER TABLE "users" ADD COLUMN "refresh_token_version" INTEGER NOT NULL DEFAULT 1;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='users' AND column_name='created_by') THEN
        ALTER TABLE "users" ADD COLUMN "created_by" TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='users' AND column_name='updated_by') THEN
        ALTER TABLE "users" ADD COLUMN "updated_by" TEXT;
    END IF;
END IF;

-- ── 1.2  tenants ────────────────────────────────────────────────────────────
IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='tenants') THEN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='tenants' AND column_name='active_subscription_id') THEN
        ALTER TABLE "tenants" ADD COLUMN "active_subscription_id" TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='tenants' AND column_name='trial_converted') THEN
        ALTER TABLE "tenants" ADD COLUMN "trial_converted" BOOLEAN NOT NULL DEFAULT false;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='tenants' AND column_name='trial_end_date') THEN
        ALTER TABLE "tenants" ADD COLUMN "trial_end_date" TIMESTAMP(3);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='tenants' AND column_name='trial_extensions') THEN
        ALTER TABLE "tenants" ADD COLUMN "trial_extensions" JSONB NOT NULL DEFAULT '[]';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='tenants' AND column_name='trial_start_date') THEN
        ALTER TABLE "tenants" ADD COLUMN "trial_start_date" TIMESTAMP(3);
    END IF;
END IF;

-- ── 1.3  payrolls ───────────────────────────────────────────────────────────
IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='payrolls') THEN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='payrolls' AND column_name='present_days') THEN
        ALTER TABLE "payrolls" ADD COLUMN "present_days" INTEGER NOT NULL DEFAULT 0;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='payrolls' AND column_name='absent_days') THEN
        ALTER TABLE "payrolls" ADD COLUMN "absent_days" INTEGER NOT NULL DEFAULT 0;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='payrolls' AND column_name='half_days') THEN
        ALTER TABLE "payrolls" ADD COLUMN "half_days" INTEGER NOT NULL DEFAULT 0;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='payrolls' AND column_name='paid_leaves') THEN
        ALTER TABLE "payrolls" ADD COLUMN "paid_leaves" INTEGER NOT NULL DEFAULT 0;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='payrolls' AND column_name='weekly_offs') THEN
        ALTER TABLE "payrolls" ADD COLUMN "weekly_offs" INTEGER NOT NULL DEFAULT 0;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='payrolls' AND column_name='overtime_amount') THEN
        ALTER TABLE "payrolls" ADD COLUMN "overtime_amount" DECIMAL(15,2) NOT NULL DEFAULT 0;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='payrolls' AND column_name='fine_deductions') THEN
        ALTER TABLE "payrolls" ADD COLUMN "fine_deductions" DECIMAL(15,2) NOT NULL DEFAULT 0;
    END IF;
    -- These were added by migration 2 but guard them anyway
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='payrolls' AND column_name='paid_leave_deductions') THEN
        ALTER TABLE "payrolls" ADD COLUMN "paid_leave_deductions" DECIMAL(15,2) NOT NULL DEFAULT 0;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='payrolls' AND column_name='advance_deducted') THEN
        ALTER TABLE "payrolls" ADD COLUMN "advance_deducted" DECIMAL(15,2) NOT NULL DEFAULT 0;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='payrolls' AND column_name='bank_account_id') THEN
        ALTER TABLE "payrolls" ADD COLUMN "bank_account_id" TEXT;
    END IF;
END IF;

-- ── 1.4  purchase_requests ──────────────────────────────────────────────────
IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='purchase_requests') THEN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='purchase_requests' AND column_name='boq_item_id') THEN
        ALTER TABLE "purchase_requests" ADD COLUMN "boq_item_id" TEXT;
    END IF;
END IF;

-- ── 1.5  employees (migration-2 columns – guard them) ──────────────────────
IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='employees') THEN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='employees' AND column_name='role_id') THEN
        ALTER TABLE "employees" ADD COLUMN "role_id" TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='employees' AND column_name='salary_basis') THEN
        ALTER TABLE "employees" ADD COLUMN "salary_basis" TEXT NOT NULL DEFAULT 'MONTHLY';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='employees' AND column_name='daily_work_hours') THEN
        ALTER TABLE "employees" ADD COLUMN "daily_work_hours" DECIMAL(4,2) NOT NULL DEFAULT 8.0;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='employees' AND column_name='payroll_cycle') THEN
        ALTER TABLE "employees" ADD COLUMN "payroll_cycle" TEXT NOT NULL DEFAULT 'MONTHLY';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='employees' AND column_name='country') THEN
        ALTER TABLE "employees" ADD COLUMN "country" TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='employees' AND column_name='state') THEN
        ALTER TABLE "employees" ADD COLUMN "state" TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='employees' AND column_name='city') THEN
        ALTER TABLE "employees" ADD COLUMN "city" TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='employees' AND column_name='address') THEN
        ALTER TABLE "employees" ADD COLUMN "address" TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='employees' AND column_name='bank_name') THEN
        ALTER TABLE "employees" ADD COLUMN "bank_name" TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='employees' AND column_name='account_number') THEN
        ALTER TABLE "employees" ADD COLUMN "account_number" TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='employees' AND column_name='ifsc_code') THEN
        ALTER TABLE "employees" ADD COLUMN "ifsc_code" TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='employees' AND column_name='upi_id') THEN
        ALTER TABLE "employees" ADD COLUMN "upi_id" TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='employees' AND column_name='advance_balance') THEN
        ALTER TABLE "employees" ADD COLUMN "advance_balance" DECIMAL(15,2) NOT NULL DEFAULT 0;
    END IF;
END IF;

-- ── 1.6  attendances (migration-2 columns – guard them) ────────────────────
IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='attendances') THEN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='attendances' AND column_name='overtime_hours') THEN
        ALTER TABLE "attendances" ADD COLUMN "overtime_hours" DECIMAL(5,2) NOT NULL DEFAULT 0;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='attendances' AND column_name='overtime_amount') THEN
        ALTER TABLE "attendances" ADD COLUMN "overtime_amount" DECIMAL(15,2) NOT NULL DEFAULT 0;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='attendances' AND column_name='fine_amount') THEN
        ALTER TABLE "attendances" ADD COLUMN "fine_amount" DECIMAL(15,2) NOT NULL DEFAULT 0;
    END IF;
END IF;

-- ── 1.7  departments (migration-2 columns – guard them) ────────────────────
IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='departments') THEN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='departments' AND column_name='description') THEN
        ALTER TABLE "departments" ADD COLUMN "description" TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='departments' AND column_name='off_days') THEN
        ALTER TABLE "departments" ADD COLUMN "off_days" JSONB NOT NULL DEFAULT '["Sun"]';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='departments' AND column_name='paid_leaves_per_cycle') THEN
        ALTER TABLE "departments" ADD COLUMN "paid_leaves_per_cycle" INTEGER NOT NULL DEFAULT 1;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='departments' AND column_name='short_leaves_per_cycle') THEN
        ALTER TABLE "departments" ADD COLUMN "short_leaves_per_cycle" INTEGER NOT NULL DEFAULT 2;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='departments' AND column_name='shifts') THEN
        ALTER TABLE "departments" ADD COLUMN "shifts" JSONB NOT NULL DEFAULT '[]';
    END IF;
END IF;

-- ═══════════════════════════════════════════════════════════════════════════
-- SECTION 2: CREATE hr_bank_accounts (if not exists, from migration 2)
-- ═══════════════════════════════════════════════════════════════════════════
IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='hr_bank_accounts') THEN
    CREATE TABLE "hr_bank_accounts" (
        "id"             TEXT         NOT NULL,
        "tenant_id"      TEXT         NOT NULL,
        "account_name"   TEXT         NOT NULL,
        "bank_name"      TEXT         NOT NULL,
        "account_number" TEXT         NOT NULL,
        "ifsc_code"      TEXT,
        "balance"        DECIMAL(15,2) NOT NULL DEFAULT 0,
        "created_at"     TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updated_at"     TIMESTAMP(3) NOT NULL,
        CONSTRAINT "hr_bank_accounts_pkey" PRIMARY KEY ("id")
    );
END IF;

-- ── FK for hr_bank_accounts ─────────────────────────────────────────────────
IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'hr_bank_accounts_tenant_id_fkey') THEN
    ALTER TABLE "hr_bank_accounts" ADD CONSTRAINT "hr_bank_accounts_tenant_id_fkey"
        FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
END IF;

-- ── FK payrolls.bank_account_id ─────────────────────────────────────────────
IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'payrolls_bank_account_id_fkey') THEN
    ALTER TABLE "payrolls" ADD CONSTRAINT "payrolls_bank_account_id_fkey"
        FOREIGN KEY ("bank_account_id") REFERENCES "hr_bank_accounts"("id") ON DELETE SET NULL ON UPDATE CASCADE;
END IF;

-- ═══════════════════════════════════════════════════════════════════════════
-- SECTION 3: CREATE hr_bank_transactions (if not exists, from migration 2)
-- ═══════════════════════════════════════════════════════════════════════════
IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='hr_bank_transactions') THEN
    CREATE TABLE "hr_bank_transactions" (
        "id"               TEXT         NOT NULL,
        "tenant_id"        TEXT         NOT NULL,
        "bank_account_id"  TEXT         NOT NULL,
        "employee_id"      TEXT,
        "payroll_id"       TEXT,
        "party_name"       TEXT         NOT NULL,
        "details"          TEXT         NOT NULL,
        "sub_details"      TEXT,
        "type"             TEXT         NOT NULL,
        "amount"           DECIMAL(15,2) NOT NULL,
        "balance_after"    DECIMAL(15,2) NOT NULL,
        "transaction_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "created_at"       TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "hr_bank_transactions_pkey" PRIMARY KEY ("id")
    );
END IF;

-- ── category column on hr_bank_transactions ─────────────────────────────────
IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='hr_bank_transactions' AND column_name='category') THEN
    ALTER TABLE "hr_bank_transactions" ADD COLUMN "category" TEXT;
END IF;

-- ── FKs for hr_bank_transactions ────────────────────────────────────────────
IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'hr_bank_transactions_tenant_id_fkey') THEN
    ALTER TABLE "hr_bank_transactions" ADD CONSTRAINT "hr_bank_transactions_tenant_id_fkey"
        FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
END IF;
IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'hr_bank_transactions_bank_account_id_fkey') THEN
    ALTER TABLE "hr_bank_transactions" ADD CONSTRAINT "hr_bank_transactions_bank_account_id_fkey"
        FOREIGN KEY ("bank_account_id") REFERENCES "hr_bank_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
END IF;
IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'hr_bank_transactions_employee_id_fkey') THEN
    ALTER TABLE "hr_bank_transactions" ADD CONSTRAINT "hr_bank_transactions_employee_id_fkey"
        FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE SET NULL ON UPDATE CASCADE;
END IF;
IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'hr_bank_transactions_payroll_id_fkey') THEN
    ALTER TABLE "hr_bank_transactions" ADD CONSTRAINT "hr_bank_transactions_payroll_id_fkey"
        FOREIGN KEY ("payroll_id") REFERENCES "payrolls"("id") ON DELETE SET NULL ON UPDATE CASCADE;
END IF;

-- ── employees.role_id FK ────────────────────────────────────────────────────
IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'employees_role_id_fkey') THEN
    ALTER TABLE "employees" ADD CONSTRAINT "employees_role_id_fkey"
        FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE SET NULL ON UPDATE CASCADE;
END IF;

-- ── purchase_requests.boq_item_id FK ────────────────────────────────────────
IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'purchase_requests_boq_item_id_fkey') THEN
    ALTER TABLE "purchase_requests" ADD CONSTRAINT "purchase_requests_boq_item_id_fkey"
        FOREIGN KEY ("boq_item_id") REFERENCES "boq_items"("id") ON DELETE SET NULL ON UPDATE CASCADE;
END IF;

-- ═══════════════════════════════════════════════════════════════════════════
-- SECTION 4: MISSING ENUMS
-- ═══════════════════════════════════════════════════════════════════════════
IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'AllocationStatus') THEN
    CREATE TYPE "AllocationStatus" AS ENUM ('SCHEDULED', 'ACTIVE', 'COMPLETED', 'CANCELLED');
END IF;
IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'ResourceCategory') THEN
    CREATE TYPE "ResourceCategory" AS ENUM ('ASSET', 'FLEET', 'MACHINERY');
END IF;
IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'ResourceStatus') THEN
    CREATE TYPE "ResourceStatus" AS ENUM ('AVAILABLE', 'IN_USE', 'MAINTENANCE', 'DISPOSED');
END IF;
IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'WorkOrderStatus') THEN
    CREATE TYPE "WorkOrderStatus" AS ENUM ('PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');
END IF;

-- ═══════════════════════════════════════════════════════════════════════════
-- SECTION 5: MISSING TABLES
-- ═══════════════════════════════════════════════════════════════════════════

-- ── enquiries ───────────────────────────────────────────────────────────────
IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='enquiries') THEN
    CREATE TABLE "enquiries" (
        "id"                    TEXT         NOT NULL,
        "company_name"          TEXT         NOT NULL,
        "contact_person"        TEXT         NOT NULL,
        "email"                 TEXT         NOT NULL,
        "phone"                 TEXT,
        "city"                  TEXT,
        "state"                 TEXT,
        "country"               TEXT         DEFAULT 'India',
        "industry"              TEXT,
        "company_size"          TEXT,
        "message"               TEXT,
        "interested_modules"    JSONB        NOT NULL DEFAULT '[]',
        "status"                TEXT         NOT NULL DEFAULT 'NEW',
        "assigned_to_id"        TEXT,
        "notes"                 TEXT,
        "source"                TEXT         NOT NULL DEFAULT 'Website',
        "ip_address"            TEXT,
        "user_agent"            TEXT,
        "converted_to_lead_id"  TEXT,
        "converted_to_tenant_id" TEXT,
        "approved_by"           TEXT,
        "approved_at"           TIMESTAMP(3),
        "declined_by"           TEXT,
        "declined_at"           TIMESTAMP(3),
        "decline_reason"        TEXT,
        "created_at"            TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updated_at"            TIMESTAMP(3) NOT NULL,
        CONSTRAINT "enquiries_pkey" PRIMARY KEY ("id")
    );
END IF;
IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'enquiries_assigned_to_id_fkey') THEN
    ALTER TABLE "enquiries" ADD CONSTRAINT "enquiries_assigned_to_id_fkey"
        FOREIGN KEY ("assigned_to_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
END IF;

-- ── visitor_signups ─────────────────────────────────────────────────────────
IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='visitor_signups') THEN
    CREATE TABLE "visitor_signups" (
        "id"            TEXT         NOT NULL,
        "full_name"     TEXT         NOT NULL,
        "company_name"  TEXT,
        "email"         TEXT         NOT NULL,
        "phone"         TEXT,
        "password_hash" TEXT         NOT NULL,
        "status"        TEXT         NOT NULL DEFAULT 'REGISTERED',
        "source"        TEXT         NOT NULL DEFAULT 'Landing Page',
        "ip_address"    TEXT,
        "user_agent"    TEXT,
        "created_at"    TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updated_at"    TIMESTAMP(3) NOT NULL,
        CONSTRAINT "visitor_signups_pkey" PRIMARY KEY ("id")
    );
END IF;

-- ── demo_schedules ──────────────────────────────────────────────────────────
IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='demo_schedules') THEN
    CREATE TABLE "demo_schedules" (
        "id"             TEXT         NOT NULL,
        "full_name"      TEXT         NOT NULL,
        "company_name"   TEXT,
        "email"          TEXT         NOT NULL,
        "phone"          TEXT,
        "scheduled_date" TEXT         NOT NULL,
        "scheduled_time" TEXT         NOT NULL,
        "timezone"       TEXT         NOT NULL DEFAULT 'Sydney NSW (AEST)',
        "status"         TEXT         NOT NULL DEFAULT 'SCHEDULED',
        "created_at"     TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updated_at"     TIMESTAMP(3) NOT NULL,
        CONSTRAINT "demo_schedules_pkey" PRIMARY KEY ("id")
    );
END IF;

-- ── subscription_payments ───────────────────────────────────────────────────
IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='subscription_payments') THEN
    CREATE TABLE "subscription_payments" (
        "id"                   TEXT             NOT NULL,
        "razorpay_order_id"    TEXT             NOT NULL,
        "razorpay_payment_id"  TEXT,
        "razorpay_signature"   TEXT,
        "email"                TEXT             NOT NULL,
        "full_name"            TEXT             NOT NULL,
        "company_name"         TEXT             NOT NULL,
        "phone"                TEXT,
        "plan_id"              TEXT             NOT NULL,
        "plan_name"            TEXT             NOT NULL,
        "amount"               DOUBLE PRECISION NOT NULL,
        "currency"             TEXT             NOT NULL DEFAULT 'INR',
        "status"               TEXT             NOT NULL DEFAULT 'PENDING',
        "tenant_id"            TEXT,
        "user_id"              TEXT,
        "idempotency_key"      TEXT             NOT NULL,
        "created_at"           TIMESTAMP(3)     NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updated_at"           TIMESTAMP(3)     NOT NULL,
        CONSTRAINT "subscription_payments_pkey" PRIMARY KEY ("id")
    );
END IF;

-- ── website_pages ───────────────────────────────────────────────────────────
IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='website_pages') THEN
    CREATE TABLE "website_pages" (
        "id"             TEXT         NOT NULL,
        "slug"           TEXT         NOT NULL,
        "title"          TEXT         NOT NULL,
        "published_data" JSONB,
        "draft_data"     JSONB        NOT NULL,
        "status"         TEXT         NOT NULL DEFAULT 'DRAFT',
        "published_at"   TIMESTAMP(3),
        "created_at"     TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updated_at"     TIMESTAMP(3) NOT NULL,
        CONSTRAINT "website_pages_pkey" PRIMARY KEY ("id")
    );
END IF;

-- ── subscription_plans ──────────────────────────────────────────────────────
IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='subscription_plans') THEN
    CREATE TABLE "subscription_plans" (
        "id"               TEXT          NOT NULL,
        "name"             TEXT          NOT NULL,
        "slug"             TEXT          NOT NULL,
        "description"      TEXT,
        "monthly_price"    DECIMAL(12,2) NOT NULL,
        "yearly_price"     DECIMAL(12,2) NOT NULL,
        "trial_days"       INTEGER       NOT NULL DEFAULT 14,
        "max_users"        INTEGER       NOT NULL DEFAULT 10,
        "max_storage_gb"   INTEGER       NOT NULL DEFAULT 10,
        "included_modules" JSONB         NOT NULL DEFAULT '[]',
        "ai_credits"       INTEGER       NOT NULL DEFAULT 0,
        "support_level"    TEXT          NOT NULL DEFAULT 'EMAIL',
        "status"           TEXT          NOT NULL DEFAULT 'ACTIVE',
        "is_popular"       BOOLEAN       NOT NULL DEFAULT false,
        "sort_order"       INTEGER       NOT NULL DEFAULT 0,
        "metadata"         JSONB         NOT NULL DEFAULT '{}',
        "created_at"       TIMESTAMP(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updated_at"       TIMESTAMP(3)  NOT NULL,
        CONSTRAINT "subscription_plans_pkey" PRIMARY KEY ("id")
    );
END IF;

-- ── tenant_subscriptions ────────────────────────────────────────────────────
IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='tenant_subscriptions') THEN
    CREATE TABLE "tenant_subscriptions" (
        "id"                    TEXT             NOT NULL,
        "tenant_id"             TEXT             NOT NULL,
        "plan_id"               TEXT             NOT NULL,
        "billing_cycle"         TEXT             NOT NULL,
        "status"                TEXT             NOT NULL DEFAULT 'TRIAL',
        "current_period_start"  TIMESTAMP(3)     NOT NULL,
        "current_period_end"    TIMESTAMP(3)     NOT NULL,
        "renewal_date"          TIMESTAMP(3),
        "cancelled_at"          TIMESTAMP(3),
        "cancel_reason"         TEXT,
        "paused_at"             TIMESTAMP(3),
        "resumed_at"            TIMESTAMP(3),
        "auto_renew"            BOOLEAN          NOT NULL DEFAULT true,
        "seats_used"            INTEGER          NOT NULL DEFAULT 1,
        "storage_used_gb"       DOUBLE PRECISION NOT NULL DEFAULT 0,
        "last_payment_date"     TIMESTAMP(3),
        "next_invoice_date"     TIMESTAMP(3),
        "grace_until"           TIMESTAMP(3),
        "metadata"              JSONB            NOT NULL DEFAULT '{}',
        "created_at"            TIMESTAMP(3)     NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updated_at"            TIMESTAMP(3)     NOT NULL,
        CONSTRAINT "tenant_subscriptions_pkey" PRIMARY KEY ("id")
    );
    ALTER TABLE "tenant_subscriptions"
        ADD CONSTRAINT "tenant_subscriptions_tenant_id_fkey"
            FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE,
        ADD CONSTRAINT "tenant_subscriptions_plan_id_fkey"
            FOREIGN KEY ("plan_id") REFERENCES "subscription_plans"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
END IF;

-- ── payment_transactions ────────────────────────────────────────────────────
IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='payment_transactions') THEN
    CREATE TABLE "payment_transactions" (
        "id"                    TEXT          NOT NULL,
        "tenant_id"             TEXT          NOT NULL,
        "subscription_id"       TEXT,
        "plan_id"               TEXT,
        "razorpay_order_id"     TEXT          NOT NULL,
        "razorpay_payment_id"   TEXT UNIQUE,
        "razorpay_signature"    TEXT,
        "customer_name"         TEXT          NOT NULL,
        "customer_email"        TEXT          NOT NULL,
        "customer_phone"        TEXT,
        "billing_cycle"         TEXT          NOT NULL,
        "amount"                DECIMAL(12,2) NOT NULL,
        "gst_amount"            DECIMAL(12,2) NOT NULL DEFAULT 0,
        "discount_amount"       DECIMAL(12,2) NOT NULL DEFAULT 0,
        "coupon_code"           TEXT,
        "currency"              TEXT          NOT NULL DEFAULT 'INR',
        "payment_method"        TEXT,
        "status"                TEXT          NOT NULL DEFAULT 'PENDING',
        "webhook_verified"      BOOLEAN       NOT NULL DEFAULT false,
        "idempotency_key"       TEXT          NOT NULL,
        "metadata"              JSONB         NOT NULL DEFAULT '{}',
        "transaction_date"      TIMESTAMP(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "created_at"            TIMESTAMP(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updated_at"            TIMESTAMP(3)  NOT NULL,
        CONSTRAINT "payment_transactions_pkey" PRIMARY KEY ("id")
    );
    ALTER TABLE "payment_transactions"
        ADD CONSTRAINT "payment_transactions_tenant_id_fkey"
            FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE,
        ADD CONSTRAINT "payment_transactions_subscription_id_fkey"
            FOREIGN KEY ("subscription_id") REFERENCES "tenant_subscriptions"("id") ON DELETE SET NULL ON UPDATE CASCADE,
        ADD CONSTRAINT "payment_transactions_plan_id_fkey"
            FOREIGN KEY ("plan_id") REFERENCES "subscription_plans"("id") ON DELETE SET NULL ON UPDATE CASCADE;
END IF;

-- ── failed_payments ─────────────────────────────────────────────────────────
IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='failed_payments') THEN
    CREATE TABLE "failed_payments" (
        "id"                    TEXT          NOT NULL,
        "tenant_id"             TEXT,
        "razorpay_order_id"     TEXT,
        "razorpay_payment_id"   TEXT,
        "customer_name"         TEXT,
        "customer_email"        TEXT          NOT NULL,
        "customer_phone"        TEXT,
        "amount"                DECIMAL(12,2) NOT NULL,
        "currency"              TEXT          NOT NULL DEFAULT 'INR',
        "payment_method"        TEXT,
        "failure_reason"        TEXT,
        "razorpay_error_code"   TEXT,
        "razorpay_error_desc"   TEXT,
        "retry_count"           INTEGER       NOT NULL DEFAULT 0,
        "status"                TEXT          NOT NULL DEFAULT 'FAILED',
        "metadata"              JSONB         NOT NULL DEFAULT '{}',
        "attempt_date"          TIMESTAMP(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "created_at"            TIMESTAMP(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updated_at"            TIMESTAMP(3)  NOT NULL,
        CONSTRAINT "failed_payments_pkey" PRIMARY KEY ("id")
    );
END IF;

-- ── subscription_invoices ───────────────────────────────────────────────────
IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='subscription_invoices') THEN
    CREATE TABLE "subscription_invoices" (
        "id"              TEXT          NOT NULL,
        "invoice_number"  TEXT          NOT NULL,
        "tenant_id"       TEXT          NOT NULL,
        "subscription_id" TEXT,
        "transaction_id"  TEXT          NOT NULL,
        "customer_name"   TEXT          NOT NULL,
        "customer_email"  TEXT          NOT NULL,
        "billing_address" JSONB         NOT NULL DEFAULT '{}',
        "plan_name"       TEXT          NOT NULL,
        "billing_cycle"   TEXT          NOT NULL,
        "subtotal"        DECIMAL(12,2) NOT NULL,
        "gst_rate"        DECIMAL(5,2)  NOT NULL DEFAULT 18,
        "gst_amount"      DECIMAL(12,2) NOT NULL DEFAULT 0,
        "discount_amount" DECIMAL(12,2) NOT NULL DEFAULT 0,
        "total_amount"    DECIMAL(12,2) NOT NULL,
        "currency"        TEXT          NOT NULL DEFAULT 'INR',
        "status"          TEXT          NOT NULL DEFAULT 'ISSUED',
        "pdf_url"         TEXT,
        "sent_at"         TIMESTAMP(3),
        "paid_at"         TIMESTAMP(3),
        "issued_at"       TIMESTAMP(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "created_at"      TIMESTAMP(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updated_at"      TIMESTAMP(3)  NOT NULL,
        CONSTRAINT "subscription_invoices_pkey" PRIMARY KEY ("id")
    );
    ALTER TABLE "subscription_invoices"
        ADD CONSTRAINT "subscription_invoices_subscription_id_fkey"
            FOREIGN KEY ("subscription_id") REFERENCES "tenant_subscriptions"("id") ON DELETE SET NULL ON UPDATE CASCADE,
        ADD CONSTRAINT "subscription_invoices_transaction_id_fkey"
            FOREIGN KEY ("transaction_id") REFERENCES "payment_transactions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
END IF;

-- ── payment_refunds ─────────────────────────────────────────────────────────
IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='payment_refunds') THEN
    CREATE TABLE "payment_refunds" (
        "id"             TEXT          NOT NULL,
        "refund_id"      TEXT          NOT NULL,
        "transaction_id" TEXT          NOT NULL,
        "tenant_id"      TEXT,
        "customer_name"  TEXT,
        "customer_email" TEXT          NOT NULL,
        "refund_amount"  DECIMAL(12,2) NOT NULL,
        "currency"       TEXT          NOT NULL DEFAULT 'INR',
        "reason"         TEXT,
        "status"         TEXT          NOT NULL DEFAULT 'PENDING',
        "processed_by"   TEXT,
        "notes"          TEXT,
        "razorpay_data"  JSONB         NOT NULL DEFAULT '{}',
        "refunded_at"    TIMESTAMP(3),
        "created_at"     TIMESTAMP(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updated_at"     TIMESTAMP(3)  NOT NULL,
        CONSTRAINT "payment_refunds_pkey" PRIMARY KEY ("id")
    );
    ALTER TABLE "payment_refunds"
        ADD CONSTRAINT "payment_refunds_transaction_id_fkey"
            FOREIGN KEY ("transaction_id") REFERENCES "payment_transactions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
END IF;

-- ── payment_logs ────────────────────────────────────────────────────────────
IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='payment_logs') THEN
    CREATE TABLE "payment_logs" (
        "id"         TEXT         NOT NULL,
        "tenant_id"  TEXT,
        "event"      TEXT         NOT NULL,
        "payment_id" TEXT,
        "user_id"    TEXT,
        "ip_address" TEXT,
        "result"     TEXT         NOT NULL DEFAULT 'SUCCESS',
        "details"    JSONB        NOT NULL DEFAULT '{}',
        "metadata"   JSONB        NOT NULL DEFAULT '{}',
        "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "payment_logs_pkey" PRIMARY KEY ("id")
    );
    ALTER TABLE "payment_logs"
        ADD CONSTRAINT "payment_logs_payment_id_fkey"
            FOREIGN KEY ("payment_id") REFERENCES "payment_transactions"("razorpay_payment_id") ON DELETE SET NULL ON UPDATE CASCADE,
        ADD CONSTRAINT "payment_logs_tenant_id_fkey"
            FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE SET NULL ON UPDATE CASCADE;
END IF;

-- ── razorpay_webhooks ───────────────────────────────────────────────────────
IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='razorpay_webhooks') THEN
    CREATE TABLE "razorpay_webhooks" (
        "id"                TEXT         NOT NULL,
        "razorpay_event_id" TEXT         NOT NULL,
        "event"             TEXT         NOT NULL,
        "payment_id"        TEXT,
        "order_id"          TEXT,
        "tenant_id"         TEXT,
        "payload"           JSONB        NOT NULL DEFAULT '{}',
        "signature_valid"   BOOLEAN      NOT NULL DEFAULT false,
        "processing_status" TEXT         NOT NULL DEFAULT 'PENDING',
        "processing_error"  TEXT,
        "retry_count"       INTEGER      NOT NULL DEFAULT 0,
        "received_at"       TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "processed_at"      TIMESTAMP(3),
        "created_at"        TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updated_at"        TIMESTAMP(3) NOT NULL,
        CONSTRAINT "razorpay_webhooks_pkey" PRIMARY KEY ("id")
    );
END IF;

-- ── billing_settings ────────────────────────────────────────────────────────
IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='billing_settings') THEN
    CREATE TABLE "billing_settings" (
        "id"                    TEXT          NOT NULL,
        "trial_duration_days"   INTEGER       NOT NULL DEFAULT 14,
        "grace_period_days"     INTEGER       NOT NULL DEFAULT 3,
        "auto_lock_on_expiry"   BOOLEAN       NOT NULL DEFAULT true,
        "invoice_prefix"        TEXT          NOT NULL DEFAULT 'INV',
        "currency"              TEXT          NOT NULL DEFAULT 'INR',
        "gst_percentage"        DECIMAL(5,2)  NOT NULL DEFAULT 18,
        "company_name"          TEXT          NOT NULL DEFAULT 'BuildFlow ERP Technologies',
        "company_address"       TEXT          NOT NULL DEFAULT '',
        "company_gstin"         TEXT          NOT NULL DEFAULT '',
        "invoice_footer"        TEXT          NOT NULL DEFAULT 'Thank you for your business.',
        "reminder_days_before"  JSONB         NOT NULL DEFAULT '[7, 3, 1]',
        "razorpay_key_id"       TEXT          NOT NULL DEFAULT '',
        "razorpay_key_secret"   TEXT          NOT NULL DEFAULT '',
        "auto_renewal"          BOOLEAN       NOT NULL DEFAULT true,
        "support_email"         TEXT          NOT NULL DEFAULT 'support@buildflow.io',
        "updated_by"            TEXT,
        "updated_at"            TIMESTAMP(3)  NOT NULL,
        "created_at"            TIMESTAMP(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "billing_settings_pkey" PRIMARY KEY ("id")
    );
END IF;

-- ── corporate_assets ────────────────────────────────────────────────────────
IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='corporate_assets') THEN
    CREATE TABLE "corporate_assets" (
        "id"                 TEXT              NOT NULL,
        "tenant_id"          TEXT              NOT NULL,
        "name"               TEXT              NOT NULL,
        "serial_number"      TEXT              NOT NULL,
        "category"           "ResourceCategory" NOT NULL DEFAULT 'ASSET',
        "purchase_date"      TIMESTAMP(3)      NOT NULL,
        "acquisition_cost"   DECIMAL(12,2)     NOT NULL,
        "warranty_months"    INTEGER           NOT NULL DEFAULT 12,
        "depreciation_rate"  DECIMAL(5,2)      NOT NULL DEFAULT 10,
        "status"             "ResourceStatus"  NOT NULL DEFAULT 'AVAILABLE',
        "notes"              TEXT,
        "created_at"         TIMESTAMP(3)      NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updated_at"         TIMESTAMP(3)      NOT NULL,
        CONSTRAINT "corporate_assets_pkey" PRIMARY KEY ("id")
    );
    ALTER TABLE "corporate_assets"
        ADD CONSTRAINT "corporate_assets_tenant_id_fkey"
            FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
END IF;

-- ── fleet_vehicles ──────────────────────────────────────────────────────────
IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='fleet_vehicles') THEN
    CREATE TABLE "fleet_vehicles" (
        "id"               TEXT         NOT NULL,
        "tenant_id"        TEXT         NOT NULL,
        "asset_id"         TEXT         NOT NULL,
        "license_plate"    TEXT         NOT NULL,
        "gps_coordinates"  TEXT,
        "driver_name"      TEXT,
        "insurance_policy" TEXT,
        "insurance_expiry" TIMESTAMP(3),
        "odometer_km"      INTEGER      NOT NULL DEFAULT 0,
        "next_service_km"  INTEGER      NOT NULL DEFAULT 10000,
        "created_at"       TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updated_at"       TIMESTAMP(3) NOT NULL,
        CONSTRAINT "fleet_vehicles_pkey" PRIMARY KEY ("id")
    );
    ALTER TABLE "fleet_vehicles"
        ADD CONSTRAINT "fleet_vehicles_asset_id_fkey"
            FOREIGN KEY ("asset_id") REFERENCES "corporate_assets"("id") ON DELETE CASCADE ON UPDATE CASCADE;
END IF;

-- ── fuel_logs ───────────────────────────────────────────────────────────────
IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='fuel_logs') THEN
    CREATE TABLE "fuel_logs" (
        "id"                TEXT          NOT NULL,
        "tenant_id"         TEXT          NOT NULL,
        "asset_id"          TEXT          NOT NULL,
        "project_id"        TEXT,
        "logged_by"         TEXT,
        "log_date"          TIMESTAMP(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "fuel_liters"       DECIMAL(10,2) NOT NULL,
        "cost_per_liter"    DECIMAL(10,2) NOT NULL,
        "total_cost"        DECIMAL(12,2) NOT NULL,
        "odometer_or_hours" INTEGER,
        "notes"             TEXT,
        "created_at"        TIMESTAMP(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updated_at"        TIMESTAMP(3)  NOT NULL,
        CONSTRAINT "fuel_logs_pkey" PRIMARY KEY ("id")
    );
    ALTER TABLE "fuel_logs"
        ADD CONSTRAINT "fuel_logs_asset_id_fkey"
            FOREIGN KEY ("asset_id") REFERENCES "corporate_assets"("id") ON DELETE CASCADE ON UPDATE CASCADE,
        ADD CONSTRAINT "fuel_logs_project_id_fkey"
            FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE SET NULL ON UPDATE CASCADE,
        ADD CONSTRAINT "fuel_logs_tenant_id_fkey"
            FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
END IF;

-- ── heavy_machineries ───────────────────────────────────────────────────────
IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='heavy_machineries') THEN
    CREATE TABLE "heavy_machineries" (
        "id"                 TEXT         NOT NULL,
        "tenant_id"          TEXT         NOT NULL,
        "asset_id"           TEXT         NOT NULL,
        "operator_name"      TEXT,
        "running_hours"      INTEGER      NOT NULL DEFAULT 0,
        "fuel_level_percent" INTEGER      NOT NULL DEFAULT 100,
        "last_service_date"  TIMESTAMP(3),
        "next_service_date"  TIMESTAMP(3),
        "created_at"         TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updated_at"         TIMESTAMP(3) NOT NULL,
        CONSTRAINT "heavy_machineries_pkey" PRIMARY KEY ("id")
    );
    ALTER TABLE "heavy_machineries"
        ADD CONSTRAINT "heavy_machineries_asset_id_fkey"
            FOREIGN KEY ("asset_id") REFERENCES "corporate_assets"("id") ON DELETE CASCADE ON UPDATE CASCADE;
END IF;

-- ── resource_allocations ────────────────────────────────────────────────────
IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='resource_allocations') THEN
    CREATE TABLE "resource_allocations" (
        "id"           TEXT               NOT NULL,
        "tenant_id"    TEXT               NOT NULL,
        "asset_id"     TEXT               NOT NULL,
        "project_id"   TEXT,
        "allocated_by" TEXT,
        "start_date"   TIMESTAMP(3)       NOT NULL,
        "end_date"     TIMESTAMP(3),
        "status"       "AllocationStatus" NOT NULL DEFAULT 'ACTIVE',
        "notes"        TEXT,
        "created_at"   TIMESTAMP(3)       NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updated_at"   TIMESTAMP(3)       NOT NULL,
        CONSTRAINT "resource_allocations_pkey" PRIMARY KEY ("id")
    );
    ALTER TABLE "resource_allocations"
        ADD CONSTRAINT "resource_allocations_asset_id_fkey"
            FOREIGN KEY ("asset_id") REFERENCES "corporate_assets"("id") ON DELETE CASCADE ON UPDATE CASCADE,
        ADD CONSTRAINT "resource_allocations_project_id_fkey"
            FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE SET NULL ON UPDATE CASCADE,
        ADD CONSTRAINT "resource_allocations_tenant_id_fkey"
            FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
END IF;

-- ── work_orders ─────────────────────────────────────────────────────────────
IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='work_orders') THEN
    CREATE TABLE "work_orders" (
        "id"                TEXT              NOT NULL,
        "tenant_id"         TEXT              NOT NULL,
        "asset_id"          TEXT              NOT NULL,
        "work_order_number" TEXT              NOT NULL,
        "title"             TEXT              NOT NULL,
        "description"       TEXT,
        "service_type"      TEXT              NOT NULL DEFAULT 'PREVENTIVE',
        "priority"          TEXT              NOT NULL DEFAULT 'MEDIUM',
        "status"            "WorkOrderStatus" NOT NULL DEFAULT 'PENDING',
        "cost"              DECIMAL(12,2)     NOT NULL DEFAULT 0,
        "scheduled_date"    TIMESTAMP(3)      NOT NULL,
        "completed_date"    TIMESTAMP(3),
        "assigned_to"       TEXT,
        "created_at"        TIMESTAMP(3)      NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updated_at"        TIMESTAMP(3)      NOT NULL,
        CONSTRAINT "work_orders_pkey" PRIMARY KEY ("id")
    );
    ALTER TABLE "work_orders"
        ADD CONSTRAINT "work_orders_asset_id_fkey"
            FOREIGN KEY ("asset_id") REFERENCES "corporate_assets"("id") ON DELETE CASCADE ON UPDATE CASCADE,
        ADD CONSTRAINT "work_orders_tenant_id_fkey"
            FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
END IF;

END $fix$;

-- =============================================================================
-- SECTION 6: INDEXES (outside DO block, using IF NOT EXISTS)
-- =============================================================================
CREATE INDEX IF NOT EXISTS "hr_bank_accounts_tenant_id_idx"            ON "hr_bank_accounts"("tenant_id");
CREATE INDEX IF NOT EXISTS "hr_bank_transactions_tenant_id_idx"         ON "hr_bank_transactions"("tenant_id");
CREATE INDEX IF NOT EXISTS "hr_bank_transactions_bank_account_id_idx"   ON "hr_bank_transactions"("bank_account_id");
CREATE INDEX IF NOT EXISTS "hr_bank_transactions_employee_id_idx"       ON "hr_bank_transactions"("employee_id");
CREATE INDEX IF NOT EXISTS "purchase_requests_boq_item_id_idx"          ON "purchase_requests"("boq_item_id");

-- enquiries
CREATE INDEX IF NOT EXISTS "enquiries_status_idx"     ON "enquiries"("status");
CREATE INDEX IF NOT EXISTS "enquiries_created_at_idx" ON "enquiries"("created_at");

-- visitor_signups
CREATE UNIQUE INDEX IF NOT EXISTS "visitor_signups_email_key"      ON "visitor_signups"("email");
CREATE INDEX        IF NOT EXISTS "visitor_signups_email_idx"      ON "visitor_signups"("email");
CREATE INDEX        IF NOT EXISTS "visitor_signups_created_at_idx" ON "visitor_signups"("created_at");

-- demo_schedules
CREATE INDEX IF NOT EXISTS "demo_schedules_email_idx"          ON "demo_schedules"("email");
CREATE INDEX IF NOT EXISTS "demo_schedules_scheduled_date_idx" ON "demo_schedules"("scheduled_date");

-- subscription_payments
CREATE UNIQUE INDEX IF NOT EXISTS "subscription_payments_razorpay_order_id_key"   ON "subscription_payments"("razorpay_order_id");
CREATE UNIQUE INDEX IF NOT EXISTS "subscription_payments_razorpay_payment_id_key" ON "subscription_payments"("razorpay_payment_id");
CREATE UNIQUE INDEX IF NOT EXISTS "subscription_payments_idempotency_key_key"     ON "subscription_payments"("idempotency_key");
CREATE INDEX        IF NOT EXISTS "subscription_payments_email_idx"               ON "subscription_payments"("email");
CREATE INDEX        IF NOT EXISTS "subscription_payments_razorpay_order_id_idx"   ON "subscription_payments"("razorpay_order_id");
CREATE INDEX        IF NOT EXISTS "subscription_payments_idempotency_key_idx"     ON "subscription_payments"("idempotency_key");

-- website_pages
CREATE UNIQUE INDEX IF NOT EXISTS "website_pages_slug_key" ON "website_pages"("slug");
CREATE INDEX        IF NOT EXISTS "website_pages_slug_idx" ON "website_pages"("slug");

-- subscription_plans
CREATE UNIQUE INDEX IF NOT EXISTS "subscription_plans_name_key"   ON "subscription_plans"("name");
CREATE UNIQUE INDEX IF NOT EXISTS "subscription_plans_slug_key"   ON "subscription_plans"("slug");
CREATE INDEX        IF NOT EXISTS "subscription_plans_status_idx" ON "subscription_plans"("status");

-- tenant_subscriptions
CREATE INDEX IF NOT EXISTS "tenant_subscriptions_tenant_id_idx"          ON "tenant_subscriptions"("tenant_id");
CREATE INDEX IF NOT EXISTS "tenant_subscriptions_status_idx"             ON "tenant_subscriptions"("status");
CREATE INDEX IF NOT EXISTS "tenant_subscriptions_current_period_end_idx" ON "tenant_subscriptions"("current_period_end");

-- payment_transactions
CREATE UNIQUE INDEX IF NOT EXISTS "payment_transactions_razorpay_order_id_key"   ON "payment_transactions"("razorpay_order_id");
CREATE UNIQUE INDEX IF NOT EXISTS "payment_transactions_razorpay_payment_id_key" ON "payment_transactions"("razorpay_payment_id");
CREATE UNIQUE INDEX IF NOT EXISTS "payment_transactions_idempotency_key_key"     ON "payment_transactions"("idempotency_key");
CREATE INDEX        IF NOT EXISTS "payment_transactions_tenant_id_idx"           ON "payment_transactions"("tenant_id");
CREATE INDEX        IF NOT EXISTS "payment_transactions_customer_email_idx"      ON "payment_transactions"("customer_email");
CREATE INDEX        IF NOT EXISTS "payment_transactions_status_idx"              ON "payment_transactions"("status");
CREATE INDEX        IF NOT EXISTS "payment_transactions_transaction_date_idx"    ON "payment_transactions"("transaction_date");

-- failed_payments
CREATE INDEX IF NOT EXISTS "failed_payments_tenant_id_idx"      ON "failed_payments"("tenant_id");
CREATE INDEX IF NOT EXISTS "failed_payments_customer_email_idx" ON "failed_payments"("customer_email");
CREATE INDEX IF NOT EXISTS "failed_payments_status_idx"         ON "failed_payments"("status");

-- subscription_invoices
CREATE UNIQUE INDEX IF NOT EXISTS "subscription_invoices_invoice_number_key" ON "subscription_invoices"("invoice_number");
CREATE UNIQUE INDEX IF NOT EXISTS "subscription_invoices_transaction_id_key" ON "subscription_invoices"("transaction_id");
CREATE INDEX        IF NOT EXISTS "subscription_invoices_tenant_id_idx"      ON "subscription_invoices"("tenant_id");
CREATE INDEX        IF NOT EXISTS "subscription_invoices_customer_email_idx" ON "subscription_invoices"("customer_email");
CREATE INDEX        IF NOT EXISTS "subscription_invoices_status_idx"         ON "subscription_invoices"("status");
CREATE INDEX        IF NOT EXISTS "subscription_invoices_issued_at_idx"      ON "subscription_invoices"("issued_at");

-- payment_refunds
CREATE UNIQUE INDEX IF NOT EXISTS "payment_refunds_refund_id_key"      ON "payment_refunds"("refund_id");
CREATE INDEX        IF NOT EXISTS "payment_refunds_transaction_id_idx" ON "payment_refunds"("transaction_id");
CREATE INDEX        IF NOT EXISTS "payment_refunds_tenant_id_idx"      ON "payment_refunds"("tenant_id");
CREATE INDEX        IF NOT EXISTS "payment_refunds_status_idx"         ON "payment_refunds"("status");

-- payment_logs
CREATE INDEX IF NOT EXISTS "payment_logs_tenant_id_idx"  ON "payment_logs"("tenant_id");
CREATE INDEX IF NOT EXISTS "payment_logs_event_idx"      ON "payment_logs"("event");
CREATE INDEX IF NOT EXISTS "payment_logs_payment_id_idx" ON "payment_logs"("payment_id");
CREATE INDEX IF NOT EXISTS "payment_logs_created_at_idx" ON "payment_logs"("created_at");

-- razorpay_webhooks
CREATE UNIQUE INDEX IF NOT EXISTS "razorpay_webhooks_razorpay_event_id_key" ON "razorpay_webhooks"("razorpay_event_id");
CREATE INDEX        IF NOT EXISTS "razorpay_webhooks_event_idx"             ON "razorpay_webhooks"("event");
CREATE INDEX        IF NOT EXISTS "razorpay_webhooks_payment_id_idx"        ON "razorpay_webhooks"("payment_id");
CREATE INDEX        IF NOT EXISTS "razorpay_webhooks_processing_status_idx" ON "razorpay_webhooks"("processing_status");
CREATE INDEX        IF NOT EXISTS "razorpay_webhooks_received_at_idx"       ON "razorpay_webhooks"("received_at");

-- corporate_assets
CREATE UNIQUE INDEX IF NOT EXISTS "corporate_assets_tenant_id_serial_number_key" ON "corporate_assets"("tenant_id", "serial_number");
CREATE INDEX        IF NOT EXISTS "corporate_assets_category_idx"                ON "corporate_assets"("category");
CREATE INDEX        IF NOT EXISTS "corporate_assets_status_idx"                  ON "corporate_assets"("status");
CREATE INDEX        IF NOT EXISTS "corporate_assets_tenant_id_idx"               ON "corporate_assets"("tenant_id");

-- fleet_vehicles
CREATE UNIQUE INDEX IF NOT EXISTS "fleet_vehicles_asset_id_key"  ON "fleet_vehicles"("asset_id");
CREATE INDEX        IF NOT EXISTS "fleet_vehicles_tenant_id_idx" ON "fleet_vehicles"("tenant_id");

-- fuel_logs
CREATE INDEX IF NOT EXISTS "fuel_logs_asset_id_idx"  ON "fuel_logs"("asset_id");
CREATE INDEX IF NOT EXISTS "fuel_logs_tenant_id_idx" ON "fuel_logs"("tenant_id");

-- heavy_machineries
CREATE UNIQUE INDEX IF NOT EXISTS "heavy_machineries_asset_id_key"  ON "heavy_machineries"("asset_id");
CREATE INDEX        IF NOT EXISTS "heavy_machineries_tenant_id_idx" ON "heavy_machineries"("tenant_id");

-- resource_allocations
CREATE INDEX IF NOT EXISTS "resource_allocations_asset_id_idx"   ON "resource_allocations"("asset_id");
CREATE INDEX IF NOT EXISTS "resource_allocations_project_id_idx" ON "resource_allocations"("project_id");
CREATE INDEX IF NOT EXISTS "resource_allocations_tenant_id_idx"  ON "resource_allocations"("tenant_id");

-- work_orders
CREATE UNIQUE INDEX IF NOT EXISTS "work_orders_tenant_id_work_order_number_key" ON "work_orders"("tenant_id", "work_order_number");
CREATE INDEX        IF NOT EXISTS "work_orders_asset_id_idx"                    ON "work_orders"("asset_id");
CREATE INDEX        IF NOT EXISTS "work_orders_status_idx"                      ON "work_orders"("status");
CREATE INDEX        IF NOT EXISTS "work_orders_tenant_id_idx"                   ON "work_orders"("tenant_id");
