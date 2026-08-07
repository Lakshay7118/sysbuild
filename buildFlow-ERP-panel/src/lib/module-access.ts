export const BASE_MODULES = [
  'dashboard',
  'administration',
  'settings',
  'notifications',
] as const;

export const BILLABLE_MODULES = [
  'crm',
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
  dashboard: 'dashboard',
  administration: 'administration',
  admin: 'administration',
  settings: 'settings',
  notifications: 'notifications',
  crm: 'crm',
  'crm-and-leads': 'crm',
  leads: 'crm',
  clients: 'crm',
  sales: 'crm',
  projects: 'projects',
  boq: 'projects',
  'boq-and-estimation': 'projects',
  'boq-estimation': 'projects',
  estimation: 'projects',
  planning: 'planning',
  procurement: 'procurement',
  'procurement-and-rfqs-ledger': 'procurement',
  inventory: 'inventory',
  'inventory-and-warehouse-logs': 'inventory',
  warehouse: 'inventory',
  resources: 'resources',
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
  'staff-payroll': 'hr',
  'site-operations': 'site-operations',
  'site-ops': 'site-operations',
  'site-execution': 'site-operations',
  'daily-site-execution-diary': 'site-operations',
  finance: 'finance',
  'finance-ledger': 'finance',
  'finance-ledger-and-profit-margins': 'finance',
  documents: 'documents',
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
  if (!normalized || normalized === 'all') return true;
  return Boolean(enabledModules?.includes(normalized));
}

export const MODULE_PERMISSION_PREFIX: Record<string, string[]> = {
  dashboard: [],
  settings: ['admin:'],
  notifications: [],
  administration: ['admin:'],
  crm: ['crm:', 'sales:'],
  projects: ['projects:'],
  planning: ['planning:'],
  procurement: ['procurement:', 'inventory:'],
  inventory: ['inventory:', 'procurement:'],
  resources: ['resources:'],
  hr: ['hr:'],
  'site-operations': ['site-ops:'],
  finance: ['finance:'],
  documents: ['documents:'],
  analytics: [],
  'ai-copilot': [],
};

function normalizePermission(permission: string) {
  const value = permission.trim().toLowerCase();
  if (value.endsWith('_*')) {
    return `${value.slice(0, -2).replace(/_/g, '-')}:`;
  }
  return value;
}

export function hasRolePermissionForModule(permissions: readonly string[] | undefined, moduleSlug: string) {
  if (!permissions || permissions.length === 0) return false;
  if (permissions.includes('*')) return true;
  const normalized = normalizeModuleSlug(moduleSlug);
  if (!normalized || normalized === 'all') return true;
  const prefixes = MODULE_PERMISSION_PREFIX[normalized] || [];
  if (prefixes.length === 0) return true;
  return permissions.some((permission) => {
    const normalizedPermission = normalizePermission(permission);
    return normalizedPermission === '*' || prefixes.some((prefix) => normalizedPermission.startsWith(prefix));
  });
}
