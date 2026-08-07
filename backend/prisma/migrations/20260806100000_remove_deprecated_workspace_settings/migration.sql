UPDATE "tenants"
SET "settings" = (
  "settings"::jsonb
  - 'branding'
  - 'modules'
  - 'documentNumbering'
  - 'projects'
  - 'procurement'
  - 'hr'
  - 'notifications'
  - 'integrations'
  - 'aiCopilot'
)::jsonb
WHERE "settings" IS NOT NULL;
