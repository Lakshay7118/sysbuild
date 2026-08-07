'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { AlertCircle, Loader2, Lock, RefreshCw, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';

type MatrixAction = 'create' | 'read' | 'update' | 'delete' | 'approve' | 'reject' | 'export' | 'print';

type RoleItem = {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  permissions: string[];
  isSystem?: boolean;
  archivedAt?: string | null;
};

const ACTIONS: Array<{ id: MatrixAction; label: string; permissions: string[] }> = [
  {
    id: 'create',
    label: 'Create',
    permissions: [
      'crm:create',
      'sales:create',
      'projects:create',
      'planning:create',
      'procurement:create',
      'inventory:create',
      'resources:create',
      'hr:create',
      'site-ops:create',
      'finance:create',
      'documents:create',
      'admin:create',
    ],
  },
  {
    id: 'read',
    label: 'Read',
    permissions: [
      'dashboard:read',
      'crm:read',
      'sales:read',
      'projects:read',
      'planning:read',
      'procurement:read',
      'inventory:read',
      'resources:read',
      'hr:read',
      'site-ops:read',
      'finance:read',
      'documents:read',
      'admin:read',
    ],
  },
  {
    id: 'update',
    label: 'Update',
    permissions: [
      'crm:update',
      'sales:update',
      'projects:update',
      'planning:update',
      'procurement:update',
      'inventory:update',
      'resources:update',
      'hr:update',
      'site-ops:update',
      'finance:update',
      'documents:update',
      'admin:update',
      'admin:settings',
      'admin:manage-users',
      'admin:manage-roles',
    ],
  },
  {
    id: 'delete',
    label: 'Delete',
    permissions: [
      'crm:delete',
      'sales:delete',
      'projects:delete',
      'planning:delete',
      'procurement:delete',
      'inventory:delete',
      'resources:delete',
      'hr:delete',
      'site-ops:delete',
      'finance:delete',
      'documents:delete',
      'admin:delete',
    ],
  },
  {
    id: 'approve',
    label: 'Approve',
    permissions: ['procurement:approve', 'documents:approve'],
  },
  {
    id: 'reject',
    label: 'Reject',
    permissions: ['procurement:approve', 'documents:approve'],
  },
  {
    id: 'export',
    label: 'Export',
    permissions: ['crm:export', 'projects:export', 'procurement:export', 'hr:export', 'finance:export', 'documents:export'],
  },
  {
    id: 'print',
    label: 'Print',
    permissions: ['projects:print', 'procurement:print', 'hr:print', 'finance:print', 'documents:print'],
  },
];

const MATRIX_PERMISSION_IDS = Array.from(new Set(ACTIONS.flatMap((action) => action.permissions)));

const LEGACY_MODULE_PERMISSIONS: Record<string, string[]> = {
  all: ['*'],
  dashboard: ['dashboard:read'],
  crm: ['crm:*', 'sales:*'],
  sales: ['sales:*'],
  projects: ['projects:*'],
  planning: ['planning:*'],
  procurement: ['procurement:*'],
  inventory: ['inventory:*'],
  resources: ['resources:*'],
  hr: ['hr:*'],
  'site-operations': ['site-ops:*'],
  'site-ops': ['site-ops:*'],
  finance: ['finance:*'],
  documents: ['documents:*'],
  administration: ['admin:*'],
  admin: ['admin:*'],
};

function expandWildcardPermission(permission: string) {
  if (permission === '*') return MATRIX_PERMISSION_IDS;
  if (!permission.endsWith(':*')) return [permission];
  const prefix = permission.slice(0, -1);
  const matches = MATRIX_PERMISSION_IDS.filter((id) => id.startsWith(prefix));
  return matches.length ? matches : [permission];
}

function normalizeStoredPermissions(raw: unknown): string[] {
  let values: unknown[] = [];
  if (Array.isArray(raw)) {
    values = raw;
  } else if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      values = Array.isArray(parsed) ? parsed : [raw];
    } catch {
      values = [raw];
    }
  }

  const result = new Set<string>();
  values.forEach((value) => {
    if (typeof value !== 'string') return;
    const normalized = value.trim().toLowerCase();
    if (!normalized) return;
    const legacyPermissions = LEGACY_MODULE_PERMISSIONS[normalized] || [normalized];
    legacyPermissions.flatMap(expandWildcardPermission).forEach((permission) => result.add(permission));
  });
  return Array.from(result);
}

function actionIsChecked(permissions: string[], action: (typeof ACTIONS)[number]) {
  if (permissions.includes('*')) return true;
  return action.permissions.some((permission) => permissions.includes(permission));
}

function nextPermissionsForAction(permissions: string[], action: (typeof ACTIONS)[number], checked: boolean) {
  const current = new Set(normalizeStoredPermissions(permissions));
  action.permissions.forEach((permission) => {
    if (checked) current.add(permission);
    else current.delete(permission);
  });
  return Array.from(current);
}

export default function RolesPage() {
  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [savingRoleId, setSavingRoleId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const sortedRoles = useMemo(
    () => [...roles].sort((a, b) => Number(Boolean(b.isSystem)) - Number(Boolean(a.isSystem)) || a.name.localeCompare(b.name)),
    [roles]
  );

  const loadRoles = async () => {
    setIsLoading(true);
    setError('');
    try {
      const response = await fetch('/api/hr/roles', { cache: 'no-store' });
      const payload = await response.json();
      if (!response.ok || !payload.success || !Array.isArray(payload.data)) {
        throw new Error(payload.error?.message || 'Failed to load roles');
      }

      setRoles(payload.data
        .filter((role: any) => !role.archivedAt)
        .map((role: any) => ({
          id: role.id,
          name: role.name,
          slug: role.slug,
          description: role.description || '',
          permissions: normalizeStoredPermissions(role.permissions),
          isSystem: Boolean(role.isSystem),
          archivedAt: role.archivedAt || null,
        })));
    } catch (err: any) {
      setError(err.message || 'Failed to load roles');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadRoles();
  }, []);

  const refreshCurrentSession = async () => {
    await fetch('/api/auth/refresh', { method: 'POST', credentials: 'include', cache: 'no-store' }).catch(() => null);
    await fetch('/api/auth/me', { credentials: 'include', cache: 'no-store' }).catch(() => null);
  };

  const togglePermission = async (role: RoleItem, action: (typeof ACTIONS)[number]) => {
    if (role.isSystem || savingRoleId) return;

    const currentlyChecked = actionIsChecked(role.permissions, action);
    const nextPermissions = nextPermissionsForAction(role.permissions, action, !currentlyChecked);
    const previousRoles = roles;

    setSavingRoleId(role.id);
    setError('');
    setSuccess('');
    setRoles((currentRoles) => currentRoles.map((item) => (
      item.id === role.id ? { ...item, permissions: nextPermissions } : item
    )));

    try {
      const response = await fetch(`/api/hr/roles/${role.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ permissions: nextPermissions }),
      });
      const payload = await response.json();
      if (!response.ok || !payload.success) {
        throw new Error(payload.error?.message || 'Failed to update role permissions');
      }

      await refreshCurrentSession();
      setSuccess(`${role.name} permissions updated.`);
    } catch (err: any) {
      setRoles(previousRoles);
      setError(err.message || 'Failed to update role permissions');
    } finally {
      setSavingRoleId(null);
    }
  };

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Roles & Permissions Matrix"
        description="Manage Create, Read, Update, Delete, Approve, Reject, Export, and Print permissions across live workspace roles."
        actions={(
          <button
            onClick={loadRoles}
            disabled={isLoading}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-card px-3 text-xs font-bold text-foreground hover:bg-muted disabled:opacity-60"
          >
            <RefreshCw className={cn('h-4 w-4', isLoading && 'animate-spin')} />
            Refresh
          </button>
        )}
      />

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs font-semibold text-rose-600">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs font-semibold text-emerald-700">
          {success}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-border bg-card text-xs shadow-md">
        {isLoading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" />
            <span className="font-semibold">Loading roles...</span>
          </div>
        ) : sortedRoles.length === 0 ? (
          <div className="py-16 text-center text-xs font-semibold text-muted-foreground">
            No active roles found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] border-collapse text-left text-xs text-foreground">
              <thead>
                <tr className="border-b border-border bg-secondary/40 font-semibold uppercase tracking-wider text-muted-foreground">
                  <th className="p-4">Workspace Role</th>
                  {ACTIONS.map((action) => (
                    <th key={action.id} className="p-4 text-center">{action.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {sortedRoles.map((role) => {
                  const isSaving = savingRoleId === role.id;

                  return (
                    <tr key={role.id} className="transition-all hover:bg-secondary/15">
                      <td className="p-4 font-bold text-foreground">
                        <div className="flex items-center gap-2">
                          <ShieldCheck className="h-4.5 w-4.5 shrink-0 text-primary" />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="truncate">{role.name}</span>
                              {role.isSystem && (
                                <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-black text-amber-700">
                                  <Lock className="h-3 w-3" />
                                  SYSTEM
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 text-[10px] font-medium text-muted-foreground">{role.slug}</div>
                          </div>
                        </div>
                      </td>

                      {ACTIONS.map((action) => {
                        const isAllowed = actionIsChecked(role.permissions, action);

                        return (
                          <td key={action.id} className="p-4 text-center">
                            <input
                              type="checkbox"
                              checked={isAllowed}
                              disabled={Boolean(role.isSystem) || isSaving || Boolean(savingRoleId)}
                              onChange={() => togglePermission(role, action)}
                              title={role.isSystem ? 'System roles are locked' : `${isAllowed ? 'Remove' : 'Grant'} ${action.label}`}
                              className="h-4 w-4 cursor-pointer rounded border-border text-primary disabled:cursor-not-allowed disabled:opacity-50"
                            />
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
