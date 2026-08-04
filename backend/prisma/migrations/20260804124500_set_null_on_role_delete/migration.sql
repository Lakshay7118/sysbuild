ALTER TABLE "tenant_users" DROP CONSTRAINT IF EXISTS "tenant_users_role_id_fkey";

ALTER TABLE "tenant_users" ALTER COLUMN "role_id" DROP NOT NULL;

ALTER TABLE "tenant_users"
  ADD CONSTRAINT "tenant_users_role_id_fkey"
  FOREIGN KEY ("role_id") REFERENCES "roles"("id")
  ON DELETE SET NULL
  ON UPDATE CASCADE;
