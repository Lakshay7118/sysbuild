CREATE TABLE IF NOT EXISTS project_estimations (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  project_id TEXT NOT NULL,
  material_cost DECIMAL(15, 2) NOT NULL DEFAULT 0,
  labour_cost DECIMAL(15, 2) NOT NULL DEFAULT 0,
  equipment_cost DECIMAL(15, 2) NOT NULL DEFAULT 0,
  transport_cost DECIMAL(15, 2) NOT NULL DEFAULT 0,
  overhead_cost DECIMAL(15, 2) NOT NULL DEFAULT 0,
  profit_margin DECIMAL(5, 2) NOT NULL DEFAULT 0,
  subtotal DECIMAL(15, 2) NOT NULL DEFAULT 0,
  grand_total DECIMAL(15, 2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'DRAFT',
  approved_at TIMESTAMP(3),
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT project_estimations_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  CONSTRAINT project_estimations_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS project_estimations_tenant_project_key
  ON project_estimations(tenant_id, project_id);

CREATE INDEX IF NOT EXISTS project_estimations_tenant_id_idx
  ON project_estimations(tenant_id);

CREATE INDEX IF NOT EXISTS project_estimations_project_id_idx
  ON project_estimations(project_id);

CREATE TABLE IF NOT EXISTS project_tenders (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  project_id TEXT NOT NULL,
  reference TEXT NOT NULL,
  title TEXT NOT NULL,
  boq_category TEXT,
  closing_date TIMESTAMP(3),
  estimated_budget DECIMAL(15, 2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'OPEN',
  bids JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP(3),
  CONSTRAINT project_tenders_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  CONSTRAINT project_tenders_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS project_tenders_tenant_reference_key
  ON project_tenders(tenant_id, reference);

CREATE INDEX IF NOT EXISTS project_tenders_tenant_id_idx
  ON project_tenders(tenant_id);

CREATE INDEX IF NOT EXISTS project_tenders_project_id_idx
  ON project_tenders(project_id);

CREATE INDEX IF NOT EXISTS project_tenders_status_idx
  ON project_tenders(status);
