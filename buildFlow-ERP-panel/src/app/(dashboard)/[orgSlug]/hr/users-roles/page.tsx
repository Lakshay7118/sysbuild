'use client';

import React, { useState, useEffect } from 'react';
import { HrSubmoduleNav } from '@/components/hr/hr-submodule-nav';
import { 
  ShieldCheck, Plus, CheckCircle2, Trash2, Edit, Loader2, AlertCircle, X, RefreshCw, Lock, Archive, RotateCcw
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface RoleItem {
  id: string;
  tenantId?: string | null;
  name: string;
  slug: string;
  description?: string;
  permissions: string[];
  isSystem?: boolean;
  archivedAt?: string | null;
}

type PermissionAction = {
  id: string;
  label: string;
  desc?: string;
};

type PermissionGroup = {
  id: string;
  name: string;
  desc: string;
  actions: PermissionAction[];
};

const ROLE_PERMISSION_GROUPS: PermissionGroup[] = [
  {
    id: 'dashboard',
    name: 'Dashboard',
    desc: 'Workspace overview access',
    actions: [{ id: 'dashboard:read', label: 'View Dashboard' }],
  },
  {
    id: 'crm',
    name: 'CRM & Leads',
    desc: 'Leads, customers, opportunities, contacts, notes',
    actions: [
      { id: 'crm:read', label: 'View CRM' },
      { id: 'crm:create', label: 'Create Leads' },
      { id: 'crm:update', label: 'Edit CRM' },
      { id: 'crm:delete', label: 'Delete CRM' },
      { id: 'sales:read', label: 'View Sales' },
      { id: 'sales:create', label: 'Create Quotations' },
      { id: 'sales:update', label: 'Edit Sales' },
    ],
  },
  {
    id: 'projects',
    name: 'Projects',
    desc: 'Projects, BOQ, tasks, milestones, tenders',
    actions: [
      { id: 'projects:read', label: 'View Projects' },
      { id: 'projects:create', label: 'Create Projects' },
      { id: 'projects:update', label: 'Edit Projects' },
      { id: 'projects:delete', label: 'Delete Projects' },
    ],
  },
  {
    id: 'planning',
    name: 'Planning',
    desc: 'Schedule and execution planning',
    actions: [
      { id: 'planning:read', label: 'View Planning' },
      { id: 'planning:create', label: 'Create Plans' },
      { id: 'planning:update', label: 'Edit Planning' },
      { id: 'planning:delete', label: 'Delete Planning' },
    ],
  },
  {
    id: 'site-operations',
    name: 'Site Operations',
    desc: 'DPR, site diary, issues, inspections, work updates',
    actions: [
      { id: 'site-ops:read', label: 'View Site Data' },
      { id: 'site-ops:create', label: 'Upload DPR / Site Diary' },
      { id: 'site-ops:update', label: 'Edit DPR / Resolve Issues' },
      { id: 'site-ops:delete', label: 'Delete Site Data' },
    ],
  },
  {
    id: 'procurement',
    name: 'Procurement',
    desc: 'Vendors, PR, PO, GRN, bills, returns',
    actions: [
      { id: 'procurement:read', label: 'View Procurement' },
      { id: 'procurement:create', label: 'Create Requests / Orders' },
      { id: 'procurement:update', label: 'Edit Procurement' },
      { id: 'procurement:approve', label: 'Approve Procurement' },
      { id: 'procurement:delete', label: 'Delete Procurement' },
    ],
  },
  {
    id: 'inventory',
    name: 'Inventory',
    desc: 'Items, stock movements, warehouse records',
    actions: [
      { id: 'inventory:read', label: 'View Inventory' },
      { id: 'inventory:create', label: 'Create Inventory' },
      { id: 'inventory:update', label: 'Edit Stock' },
      { id: 'inventory:delete', label: 'Delete Inventory' },
    ],
  },
  {
    id: 'resources',
    name: 'Resources',
    desc: 'Assets, machinery, fleet, allocations, fuel logs',
    actions: [
      { id: 'resources:read', label: 'View Resources' },
      { id: 'resources:create', label: 'Create Resources' },
      { id: 'resources:update', label: 'Edit Resources' },
      { id: 'resources:delete', label: 'Delete Resources' },
    ],
  },
  {
    id: 'hr',
    name: 'Users & HR',
    desc: 'Employees, attendance, payroll, leaves, roles',
    actions: [
      { id: 'hr:read', label: 'View HR' },
      { id: 'hr:create', label: 'Create Employees' },
      { id: 'hr:update', label: 'Edit HR / Payroll' },
      { id: 'hr:delete', label: 'Delete Employees' },
    ],
  },
  {
    id: 'finance',
    name: 'Finance',
    desc: 'Accounts, invoices, expenses, payments, taxes',
    actions: [
      { id: 'finance:read', label: 'View Finance' },
      { id: 'finance:create', label: 'Create Finance Records' },
      { id: 'finance:update', label: 'Edit / Approve Finance' },
      { id: 'finance:delete', label: 'Delete Finance Records' },
    ],
  },
  {
    id: 'documents',
    name: 'Documents',
    desc: 'Drawings, files, approvals, site photos',
    actions: [
      { id: 'documents:read', label: 'View Documents' },
      { id: 'documents:create', label: 'Upload Documents' },
      { id: 'documents:update', label: 'Edit Documents' },
      { id: 'documents:approve', label: 'Approve / Reject Documents' },
      { id: 'documents:delete', label: 'Delete Documents' },
    ],
  },
  {
    id: 'administration',
    name: 'Administration',
    desc: 'Company users, roles, settings, audit logs',
    actions: [
      { id: 'admin:read', label: 'View Administration' },
      { id: 'admin:manage-users', label: 'Manage Users' },
      { id: 'admin:manage-roles', label: 'Manage Roles' },
      { id: 'admin:settings', label: 'Company Settings' },
      { id: 'admin:view-audit', label: 'View Audit Logs' },
    ],
  },
];

const ALL_PERMISSION_IDS = ROLE_PERMISSION_GROUPS.flatMap((group) => group.actions.map((action) => action.id));
const PERMISSION_LABELS = new Map(ROLE_PERMISSION_GROUPS.flatMap((group) => group.actions.map((action) => [action.id, action.label] as const)));

const LEGACY_MODULE_PERMISSIONS: Record<string, string[]> = {
  dashboard: ['dashboard:read'],
  crm: ['crm:*', 'sales:*'],
  projects: ['projects:*'],
  planning: ['planning:*'],
  procurement: ['procurement:*'],
  inventory: ['inventory:*'],
  resources: ['resources:*'],
  hr: ['hr:*'],
  'site-operations': ['site-ops:*'],
  finance: ['finance:*'],
  documents: ['documents:*'],
  analytics: ['dashboard:read'],
  administration: ['admin:*'],
};

const ROLE_PRESETS = [
  {
    name: 'Site Engineer',
    permissions: [
      'dashboard:read',
      'projects:read',
      'planning:read',
      'site-ops:read',
      'site-ops:create',
      'site-ops:update',
      'documents:read',
      'documents:create',
      'inventory:read',
      'procurement:read',
      'procurement:create',
    ],
  },
  {
    name: 'HR Manager',
    permissions: ['dashboard:read', 'hr:*', 'documents:read', 'documents:create', 'finance:read'],
  },
  {
    name: 'Finance Manager',
    permissions: ['dashboard:read', 'finance:*', 'procurement:read', 'hr:read', 'documents:read'],
  },
  {
    name: 'Procurement Officer',
    permissions: ['dashboard:read', 'procurement:*', 'inventory:read', 'inventory:update', 'documents:read', 'documents:create'],
  },
  {
    name: 'Company Admin',
    permissions: ['*'],
  },
];

function expandWildcardPermission(permission: string) {
  if (permission === '*') return ['*'];
  if (!permission.endsWith(':*')) return [permission];
  const prefix = permission.slice(0, -1);
  const matches = ALL_PERMISSION_IDS.filter((id) => id.startsWith(prefix));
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

function getPermissionLabel(permission: string) {
  if (permission === '*') return 'Full Access';
  if (permission.endsWith(':*')) {
    const modulePrefix = permission.slice(0, -2);
    return `${modulePrefix.replace(/-/g, ' ')} Full Access`;
  }
  return PERMISSION_LABELS.get(permission) || permission;
}

export default function RolesSubmodulePage() {
  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [archivedRoles, setArchivedRoles] = useState<RoleItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [isSuccessMsg, setIsSuccessMsg] = useState('');

  // Dynamic Role Modal State
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [editingRoleId, setEditingRoleId] = useState<string | null>(null);
  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleDesc, setNewRoleDesc] = useState('');
  const [selectedRolePermissions, setSelectedRolePermissions] = useState<string[]>(['dashboard:read', 'hr:read']);
  const [savingRole, setSavingRole] = useState(false);
  const [activeTab, setActiveTab] = useState<'active' | 'archived'>('active');

  const parsePermissions = (raw: unknown): string[] => {
    const permissions = normalizeStoredPermissions(raw);
    return permissions.length ? permissions : ['dashboard:read'];
  };

  const fetchRolesData = async () => {
    setIsLoading(true);
    setError('');
    try {
      const [roleRes, archivedRoleRes] = await Promise.all([
        fetch('/api/hr/roles', { cache: 'no-store' }).then((res) => res.json()).catch(() => null),
        fetch('/api/hr/roles?archived=true', { cache: 'no-store' }).then((res) => res.json()).catch(() => null),
      ]);

      if (roleRes && roleRes.success && Array.isArray(roleRes.data)) {
        const mappedRoles: RoleItem[] = roleRes.data.map((r: any) => ({
          id: r.id,
          name: r.name,
          slug: r.slug,
          description: r.description || '',
          permissions: parsePermissions(r.permissions),
          tenantId: r.tenantId,
          isSystem: Boolean(r.isSystem),
          archivedAt: r.archivedAt || null,
        }));
        setRoles(mappedRoles.filter((role) => !role.archivedAt));
      }

      if (archivedRoleRes && archivedRoleRes.success && Array.isArray(archivedRoleRes.data)) {
        const mappedArchivedRoles: RoleItem[] = archivedRoleRes.data.map((r: any) => ({
          id: r.id,
          name: r.name,
          slug: r.slug,
          description: r.description || '',
          permissions: parsePermissions(r.permissions),
          tenantId: r.tenantId,
          isSystem: Boolean(r.isSystem),
          archivedAt: r.archivedAt || null,
        }));
        setArchivedRoles(mappedArchivedRoles.filter((role) => role.archivedAt));
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load roles');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRolesData();
  }, []);

  const showSuccess = (msg: string) => {
    setIsSuccessMsg(msg);
    setTimeout(() => setIsSuccessMsg(''), 4000);
  };

  const openCreateRoleModal = () => {
    setEditingRoleId(null);
    setNewRoleName('');
    setNewRoleDesc('');
    setSelectedRolePermissions(['dashboard:read', 'hr:read']);
    setShowRoleModal(true);
  };

  const openEditRoleModal = (role: RoleItem) => {
    if (role.isSystem) return;
    setEditingRoleId(role.id);
    setNewRoleName(role.name);
    setNewRoleDesc(role.description || '');
    setSelectedRolePermissions(role.permissions || []);
    setShowRoleModal(true);
  };

  const closeRoleModal = () => {
    setShowRoleModal(false);
    setEditingRoleId(null);
    setNewRoleName('');
    setNewRoleDesc('');
    setSelectedRolePermissions(['dashboard:read', 'hr:read']);
  };

  const handleCreateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoleName.trim()) return;

    setSavingRole(true);
    const payload = {
      name: newRoleName.trim(),
      slug: newRoleName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      description: newRoleDesc.trim(),
      permissions: selectedRolePermissions,
    };

    try {
      const res = await fetch(editingRoleId ? `/api/hr/roles/${editingRoleId}` : '/api/hr/roles', {
        method: editingRoleId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error?.message || 'Failed to save role');

      closeRoleModal();
      showSuccess(`Role '${newRoleName}' ${editingRoleId ? 'updated' : 'saved'} successfully!`);
      await fetchRolesData();
    } catch (err: any) {
      setError(err.message || 'Role save failed');
    } finally {
      setSavingRole(false);
    }
  };

  const handleArchiveRole = async (role: RoleItem) => {
    if (role.isSystem) return;
    if (!confirm(`Move role "${role.name}" to archive?`)) return;

    try {
      const res = await fetch(`/api/hr/roles/${role.id}/archive`, { method: 'PATCH' });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error?.message || 'Failed to archive role');

      showSuccess(`Role '${role.name}' moved to archive.`);
      await fetchRolesData();
    } catch (err: any) {
      setError(err.message || 'Role archive failed');
    }
  };

  const handleRestoreRole = async (role: RoleItem) => {
    try {
      const res = await fetch(`/api/hr/roles/${role.id}/restore`, { method: 'PATCH' });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error?.message || 'Failed to restore role');

      showSuccess(`Role '${role.name}' restored.`);
      await fetchRolesData();
    } catch (err: any) {
      setError(err.message || 'Role restore failed');
    }
  };

  const handlePermanentDeleteRole = async (role: RoleItem) => {
    if (!confirm(`Permanently delete archived role "${role.name}"? This cannot be undone.`)) return;

    try {
      const res = await fetch(`/api/hr/roles/${role.id}`, { method: 'DELETE' });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error?.message || 'Failed to delete role');

      showSuccess(`Role '${role.name}' deleted permanently.`);
      await fetchRolesData();
    } catch (err: any) {
      setError(err.message || 'Role deletion failed');
    }
  };

  const togglePermission = (permId: string) => {
    if (selectedRolePermissions.includes(permId)) {
      setSelectedRolePermissions(selectedRolePermissions.filter((p) => p !== permId));
    } else {
      setSelectedRolePermissions([...selectedRolePermissions, permId]);
    }
  };

  const setGroupPermissions = (group: PermissionGroup, enabled: boolean) => {
    const groupPermissionIds = group.actions.map((action) => action.id);
    setSelectedRolePermissions((prev) => {
      const next = new Set(prev);
      groupPermissionIds.forEach((permission) => {
        if (enabled) next.add(permission);
        else next.delete(permission);
      });
      return Array.from(next);
    });
  };

  const applyPreset = (permissions: string[]) => {
    setSelectedRolePermissions(normalizeStoredPermissions(permissions));
  };

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <HrSubmoduleNav />

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-foreground">Dynamic Roles & Access Control</h2>
          <p className="text-xs text-muted-foreground">
            Configure system roles, granular module permissions, and access privileges for employees.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchRolesData}
            disabled={isLoading}
            className="p-2 rounded-xl border border-border bg-card text-foreground hover:bg-muted transition-colors"
          >
            <RefreshCw className={cn('w-4 h-4', isLoading && 'animate-spin')} />
          </button>
          <button
            onClick={openCreateRoleModal}
            className="px-5 py-2.5 rounded-xl bg-teal-700 text-white text-xs font-bold hover:bg-teal-800 transition-all shadow-md flex items-center gap-2"
          >
            <Plus className="w-4 h-4" /> Create Dynamic Role
          </button>
        </div>
      </div>

      {/* Banners */}
      {error && (
        <div className="flex items-center gap-2 p-3 rounded-xl border border-rose-500/20 bg-rose-500/10 text-rose-600 text-xs font-semibold">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {error}
          <button onClick={() => setError('')} className="ml-auto"><X className="w-3.5 h-3.5" /></button>
        </div>
      )}
      {isSuccessMsg && (
        <div className="p-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-700 text-xs font-semibold">
          ✓ {isSuccessMsg}
        </div>
      )}

      {/* Tab bar for Active vs Archived */}
      <div className="flex border-b border-border gap-2">
        <button
          onClick={() => setActiveTab('active')}
          className={cn(
            'px-4 py-2 text-xs font-bold border-b-2 transition-all flex items-center gap-2 cursor-pointer',
            activeTab === 'active' ? 'border-teal-700 text-teal-700 font-extrabold' : 'border-transparent text-muted-foreground hover:text-foreground'
          )}
        >
          <ShieldCheck className="w-4 h-4" />
          Active Roles ({roles.length})
        </button>
        <button
          onClick={() => setActiveTab('archived')}
          className={cn(
            'px-4 py-2 text-xs font-bold border-b-2 transition-all flex items-center gap-2 cursor-pointer',
            activeTab === 'archived' ? 'border-teal-700 text-teal-700 font-extrabold' : 'border-transparent text-muted-foreground hover:text-foreground'
          )}
        >
          <Archive className="w-4 h-4" />
          Archived Roles ({archivedRoles.length})
        </button>
      </div>

      {/* Loading state */}
      {isLoading && (
        <div className="flex items-center justify-center py-16 text-muted-foreground">
          <Loader2 className="w-6 h-6 animate-spin mr-2" />
          <span className="text-sm font-medium">Loading roles...</span>
        </div>
      )}

      {/* Roles Grid */}
      {!isLoading && (
        <>
          {activeTab === 'active' && (
            roles.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 border border-dashed border-border rounded-2xl text-center space-y-3">
                <ShieldCheck className="w-8 h-8 text-muted-foreground" />
                <p className="text-sm font-bold text-foreground">No active roles found</p>
                <p className="text-xs text-muted-foreground">Create your first dynamic role to assign permissions.</p>
                <button
                  onClick={openCreateRoleModal}
                  className="mt-2 px-5 py-2 rounded-xl bg-teal-700 text-white text-xs font-bold hover:bg-teal-800"
                >
                  + Create Dynamic Role
                </button>
              </div>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {roles.map((role) => (
                  <div
                    key={role.id}
                    className="p-6 rounded-2xl border border-border bg-card shadow-sm space-y-4 hover:border-teal-500/40 transition-all flex flex-col justify-between"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-base font-extrabold text-foreground">{role.name}</h3>
                            {role.isSystem && (
                              <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-700 text-[10px] font-black border border-amber-500/30 flex items-center gap-1">
                                <Lock className="w-2.5 h-2.5" /> SYSTEM
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground mt-1">
                            {role.description || 'No description provided.'}
                          </p>
                        </div>
                      </div>

                      {/* Permissions List */}
                      <div className="pt-2 border-t border-border space-y-1.5">
                        <div className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider">
                          Module Permissions ({role.permissions.length})
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {role.permissions.map((perm) => (
                            <span
                              key={perm}
                              className="px-2.5 py-1 rounded-lg bg-teal-500/10 text-teal-700 text-[11px] font-bold border border-teal-500/20 flex items-center gap-1"
                            >
                              <CheckCircle2 className="w-3 h-3 text-teal-600" />
                              {getPermissionLabel(perm)}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Footer buttons */}
                    <div className="pt-4 border-t border-border flex items-center justify-between text-xs">
                      <span className="text-[10px] text-muted-foreground font-mono">{role.slug}</span>
                      {!role.isSystem && (
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => openEditRoleModal(role)}
                            className="p-1.5 rounded-lg border border-border bg-background hover:bg-muted text-foreground transition-colors flex items-center gap-1 text-xs font-bold"
                          >
                            <Edit className="w-3.5 h-3.5" /> Edit
                          </button>
                          <button
                            onClick={() => handleArchiveRole(role)}
                            className="p-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-700 hover:bg-amber-500/20 transition-colors flex items-center gap-1 text-xs font-bold"
                          >
                            <Archive className="w-3.5 h-3.5" /> Archive
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )
          )}

          {activeTab === 'archived' && (
            archivedRoles.length === 0 ? (
              <div className="py-16 text-center border border-dashed border-border rounded-2xl text-xs text-muted-foreground italic">
                No archived roles.
              </div>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {archivedRoles.map((role) => (
                  <div
                    key={role.id}
                    className="p-6 rounded-2xl border border-border bg-card/60 shadow-sm space-y-4 flex flex-col justify-between opacity-80 hover:opacity-100 transition-all"
                  >
                    <div className="space-y-3">
                      <div>
                        <h3 className="text-base font-extrabold text-foreground">{role.name}</h3>
                        <p className="text-xs text-muted-foreground mt-1">{role.description || 'No description'}</p>
                      </div>
                      <div className="flex flex-wrap gap-1.5 pt-2 border-t border-border">
                        {role.permissions.map((perm) => (
                          <span key={perm} className="px-2 py-0.5 rounded bg-muted text-muted-foreground text-[10px] font-semibold">
                            {getPermissionLabel(perm)}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="pt-4 border-t border-border flex items-center justify-end gap-2">
                      <button
                        onClick={() => handleRestoreRole(role)}
                        className="px-3 py-1.5 rounded-lg bg-teal-500/10 text-teal-700 border border-teal-500/20 text-xs font-bold hover:bg-teal-500/20 flex items-center gap-1"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Restore
                      </button>
                      <button
                        onClick={() => handlePermanentDeleteRole(role)}
                        className="px-3 py-1.5 rounded-lg bg-rose-500/10 text-rose-600 border border-rose-500/20 text-xs font-bold hover:bg-rose-500/20 flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )
          )}
        </>
      )}

      {/* CREATE / EDIT ROLE MODAL */}
      {showRoleModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-4xl bg-card border border-border rounded-2xl shadow-2xl animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between p-5 border-b border-border shrink-0">
              <h3 className="text-sm font-extrabold text-foreground">
                {editingRoleId ? 'Edit Dynamic Role' : 'Create New Dynamic Role'}
              </h3>
              <button onClick={closeRoleModal} className="text-muted-foreground hover:text-foreground">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateRole} className="p-5 space-y-4 overflow-y-auto flex-1">
              <div>
                <label className="text-xs font-bold text-foreground block mb-1">Role Name *</label>
                <input
                  type="text"
                  value={newRoleName}
                  onChange={(e) => setNewRoleName(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  placeholder="e.g. Site Supervisor, Finance Auditor"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-bold text-foreground block mb-1">Description</label>
                <textarea
                  rows={2}
                  value={newRoleDesc}
                  onChange={(e) => setNewRoleDesc(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-input bg-background text-xs font-medium focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  placeholder="Describe access level and responsibilities..."
                />
              </div>

              {/* Permission Presets */}
              <div className="space-y-2 pt-2 border-t border-border">
                <label className="text-xs font-bold text-foreground block">Quick Permission Presets</label>
                <div className="flex flex-wrap gap-2">
                  {ROLE_PRESETS.map((preset) => (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => applyPreset(preset.permissions)}
                      className="rounded-lg border border-border bg-background px-3 py-2 text-[11px] font-bold text-foreground hover:border-teal-500/40 hover:bg-teal-500/10 hover:text-teal-700"
                    >
                      {preset.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Action Permissions Matrix */}
              <div className="space-y-2 pt-2 border-t border-border">
                <div className="flex items-center justify-between gap-3">
                  <label className="text-xs font-bold text-foreground block">Action Permissions</label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedRolePermissions(ALL_PERMISSION_IDS)}
                      className="rounded-lg border border-border px-2.5 py-1 text-[10px] font-bold text-muted-foreground hover:bg-muted"
                    >
                      Select All
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedRolePermissions(['dashboard:read'])}
                      className="rounded-lg border border-border px-2.5 py-1 text-[10px] font-bold text-muted-foreground hover:bg-muted"
                    >
                      Clear
                    </button>
                  </div>
                </div>
                <div className="grid gap-3 max-h-[48vh] overflow-y-auto pr-1 md:grid-cols-2">
                  {ROLE_PERMISSION_GROUPS.map((group) => {
                    const groupPermissionIds = group.actions.map((action) => action.id);
                    const selectedCount = groupPermissionIds.filter((permission) => selectedRolePermissions.includes(permission)).length;
                    const isAllSelected = selectedCount === groupPermissionIds.length;
                    const isPartiallySelected = selectedCount > 0 && !isAllSelected;
                    return (
                      <div key={group.id} className="rounded-xl border border-border bg-background p-3">
                        <div className="mb-3 flex items-start justify-between gap-3">
                          <div>
                            <div className="text-xs font-extrabold text-foreground">{group.name}</div>
                            <div className="mt-0.5 text-[10px] font-medium text-muted-foreground">{group.desc}</div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setGroupPermissions(group, !isAllSelected)}
                            className={cn(
                              'rounded-lg border px-2 py-1 text-[10px] font-black',
                              isAllSelected
                                ? 'border-teal-500/30 bg-teal-500/10 text-teal-700'
                                : isPartiallySelected
                                  ? 'border-amber-500/30 bg-amber-500/10 text-amber-700'
                                  : 'border-border text-muted-foreground hover:bg-muted'
                            )}
                          >
                            {isAllSelected ? 'All' : isPartiallySelected ? `${selectedCount}/${groupPermissionIds.length}` : 'None'}
                          </button>
                        </div>
                        <div className="grid gap-2">
                          {group.actions.map((action) => {
                            const isChecked = selectedRolePermissions.includes(action.id);
                            return (
                              <label
                                key={action.id}
                                className={cn(
                                  'flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-[11px] transition-colors',
                                  isChecked
                                    ? 'border-teal-500/30 bg-teal-500/10 text-teal-700'
                                    : 'border-border bg-card text-foreground hover:bg-muted'
                                )}
                              >
                                <span className="font-bold">{action.label}</span>
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => togglePermission(action.id)}
                                  className="rounded border-input text-teal-600 focus:ring-teal-500"
                                />
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={closeRoleModal}
                  className="px-4 py-2 rounded-lg border border-input text-xs font-bold hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingRole}
                  className="px-5 py-2 rounded-lg bg-teal-700 text-white text-xs font-bold hover:bg-teal-800 disabled:opacity-60 flex items-center gap-2"
                >
                  {savingRole && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {editingRoleId ? 'Update Role' : 'Save Dynamic Role'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
