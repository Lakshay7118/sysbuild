ALTER TABLE "payroll_settings"
  ADD COLUMN IF NOT EXISTS "attendance_settings" JSONB NOT NULL DEFAULT '{}';
