export const BASE_MODULES = [
  'dashboard',
  'administration',
  'settings',
  'notifications',
] as const;

export const BILLABLE_MODULES = [
  'crm',
  'sales',
  'projects',
  'planning',
  'procurement',
  'inventory',
  'resources',
  'hr',
  'site-operations',
  'finance',
  'documents',
  'analytics',
  'ai-copilot',
] as const;

export const ALL_MODULES = [...BASE_MODULES, ...BILLABLE_MODULES] as const;

export type ModuleSlug = typeof ALL_MODULES[number];

const MODULE_ALIASES: Record<string, ModuleSlug | 'all'> = {
  all: 'all',
  '*': 'all',
  'full-erp-access': 'all',
  'full-erp': 'all',
  'erp': 'all',
  dashboard: 'dashboard',
  administration: 'administration',
  admin: 'administration',
  settings: 'settings',
  notifications: 'notifications',
  crm: 'crm',
  'crm-and-leads': 'crm',
  leads: 'crm',
  sales: 'sales',
  projects: 'projects',
  project: 'projects',
  'boq-and-estimation': 'projects',
  'boq-estimation': 'projects',
  boq: 'projects',
  estimation: 'projects',
  planning: 'planning',
  procurement: 'procurement',
  'procurement-and-rfqs-ledger': 'procurement',
  inventory: 'inventory',
  'inventory-and-warehouse-logs': 'inventory',
  warehouse: 'inventory',
  resources: 'resources',
  resource: 'resources',
  hr: 'hr',
  'workforce-hr': 'hr',
  users: 'hr',
  'users-hr': 'hr',
  'users-and-hr': 'hr',
  employees: 'hr',
  payroll: 'hr',
  'attendance-and-payroll': 'hr',
  'attendance-payroll': 'hr',
  attendance: 'hr',
  'banks-and-advances': 'hr',
  'banks-advances': 'hr',
  'site-operations': 'site-operations',
  'site-ops': 'site-operations',
  'site-execution': 'site-operations',
  'daily-site-execution-diary': 'site-operations',
  finance: 'finance',
  'finance-ledger': 'finance',
  'finance-ledger-and-profit-margins': 'finance',
  documents: 'documents',
  document: 'documents',
  analytics: 'analytics',
  'reports-and-analytics': 'analytics',
  reports: 'analytics',
  'ai-assistant': 'ai-copilot',
  'ai-copilot': 'ai-copilot',
};

export function slugifyModuleName(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export function normalizeModuleSlug(value: unknown): ModuleSlug | 'all' | null {
  if (typeof value !== 'string') return null;
  const slug = slugifyModuleName(value);
  const alias = MODULE_ALIASES[slug];
  if (alias) return alias;
  return (ALL_MODULES as readonly string[]).includes(slug) ? slug as ModuleSlug : null;
}

export function normalizeModuleList(values: unknown, includeBase = true): ModuleSlug[] {
  let raw: unknown[] = [];
  if (Array.isArray(values)) {
    raw = values;
  } else if (typeof values === 'string') {
    try {
      const parsed = JSON.parse(values);
      raw = Array.isArray(parsed) ? parsed : [values];
    } catch {
      raw = [values];
    }
  }
  const normalized = raw
    .map(normalizeModuleSlug)
    .filter(Boolean) as Array<ModuleSlug | 'all'>;

  if (normalized.includes('all')) return [...ALL_MODULES];

  const result = new Set<ModuleSlug>(includeBase ? BASE_MODULES : []);
  normalized.forEach((moduleSlug) => result.add(moduleSlug as ModuleSlug));
  return Array.from(result);
}

export function hasModuleAccess(enabledModules: readonly string[] | undefined, moduleSlug: string) {
  const normalized = normalizeModuleSlug(moduleSlug);
  if (!normalized) return true;
  if (normalized === 'all') return true;
  return Boolean(enabledModules?.includes(normalized));
}

const MODULE_PERMISSION_PREFIX: Record<ModuleSlug, string | null> = {
  dashboard: null,
  administration: 'admin',
  settings: 'admin',
  notifications: null,
  crm: 'crm',
  sales: 'sales',
  projects: 'projects',
  planning: 'planning',
  procurement: 'procurement',
  inventory: 'inventory',
  resources: 'resources',
  hr: 'hr',
  'site-operations': 'site-ops',
  finance: 'finance',
  documents: 'documents',
  analytics: null,
  'ai-copilot': null,
};

function normalizePermissionValue(value: string) {
  const raw = value.trim().toLowerCase();
  if (!raw) return null;
  if (raw === '*') return '*';
  if (raw.includes(':')) return raw;
  if (raw.endsWith('_*')) return `${raw.slice(0, -2).replace(/_/g, '-')}:*`;

  const moduleSlug = normalizeModuleSlug(raw);
  if (!moduleSlug || moduleSlug === 'all') return moduleSlug === 'all' ? '*' : raw;
  const prefix = MODULE_PERMISSION_PREFIX[moduleSlug];
  return prefix ? `${prefix}:*` : null;
}

export function normalizePermissionList(value: unknown): string[] {
  let raw: unknown[] = [];
  if (Array.isArray(value)) {
    raw = value;
  } else if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      raw = Array.isArray(parsed) ? parsed : [value];
    } catch {
      raw = [value];
    }
  }

  const result = new Set<string>();
  raw.forEach((permission) => {
    if (typeof permission !== 'string') return;
    const normalized = normalizePermissionValue(permission);
    if (normalized) result.add(normalized);
  });
  return Array.from(result);
}
