ALTER TABLE "roles" ADD COLUMN IF NOT EXISTS "archived_at" TIMESTAMP(3);

CREATE INDEX IF NOT EXISTS "roles_tenant_id_archived_at_idx" ON "roles"("tenant_id", "archived_at");
