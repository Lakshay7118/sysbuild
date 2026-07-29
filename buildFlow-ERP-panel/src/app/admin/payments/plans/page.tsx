'use client';
import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Search, Download, RefreshCw, ChevronLeft, ChevronRight, Package, AlertTriangle, Plus, X, Edit2, Copy, Users, HardDrive, Zap, CheckCircle, Archive, RotateCcw, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';

async function fetchBilling(path: string, opts?: RequestInit) {
  const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
  const res = await fetch(`/api/super-admin/billing${path}`, {
    ...opts,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...((opts?.headers ?? {}) as any) },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message ?? 'Request failed');
  return data;
}

function formatCurrency(amount: number) { return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount); }

const defaultForm = {
  name: '', slug: '', description: '', monthlyPrice: '', yearlyPrice: '',
  maxUsers: '10', maxStorageGb: '10', trialDays: '14',
  supportLevel: 'EMAIL', isPopular: false, sortOrder: '0',
  includedModules: [] as string[],
};

const ALL_MODULES = ['CRM', 'Projects', 'Finance', 'HR', 'Inventory', 'Procurement', 'Site Operations', 'Planning', 'Documents', 'AI Assistant'];

function PlanModal({ plan, onClose, onSave }: { plan?: any; onClose: () => void; onSave: (data: any) => Promise<void> }) {
  const [form, setForm] = useState(plan ? {
    name: plan.name, slug: plan.slug, description: plan.description ?? '',
    monthlyPrice: String(plan.monthlyPrice), yearlyPrice: String(plan.yearlyPrice),
    maxUsers: String(plan.maxUsers), maxStorageGb: String(plan.maxStorageGb), trialDays: String(plan.trialDays),
    supportLevel: plan.supportLevel, isPopular: plan.isPopular, sortOrder: String(plan.sortOrder),
    includedModules: (plan.includedModules as string[]) ?? [],
  } : defaultForm);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const field = (key: keyof typeof form) => ({
    value: form[key] as string,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setForm(f => ({ ...f, [key]: e.target.value })),
  });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      await onSave({ ...form, monthlyPrice: Number(form.monthlyPrice), yearlyPrice: Number(form.yearlyPrice), maxUsers: Number(form.maxUsers), maxStorageGb: Number(form.maxStorageGb), trialDays: Number(form.trialDays), sortOrder: Number(form.sortOrder) });
      onClose();
    } catch (e: any) { setError(e.message); }
    finally { setLoading(false); }
  }

  const inp = "w-full px-3 py-2 text-xs border border-border rounded-lg bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary/50";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <form onSubmit={submit} className="relative bg-card border border-border rounded-2xl shadow-2xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto mx-4 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-foreground">{plan ? 'Edit Plan' : 'Create New Plan'}</h3>
          <button type="button" onClick={onClose}><X className="h-4 w-4 text-muted-foreground" /></button>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2"><label className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wide mb-1 block">Plan Name</label><input {...field('name')} placeholder="Pro" required className={inp} /></div>
          <div><label className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wide mb-1 block">Slug</label><input {...field('slug')} placeholder="pro" required className={inp} /></div>
          <div><label className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wide mb-1 block">Support Level</label>
            <select {...field('supportLevel')} className={inp}>
              <option value="EMAIL">Email</option><option value="PRIORITY">Priority</option><option value="DEDICATED">Dedicated</option>
            </select>
          </div>
          <div><label className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wide mb-1 block">Monthly Price (₹)</label><input type="number" {...field('monthlyPrice')} placeholder="999" required className={inp} /></div>
          <div><label className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wide mb-1 block">Yearly Price (₹)</label><input type="number" {...field('yearlyPrice')} placeholder="9999" required className={inp} /></div>
          <div><label className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wide mb-1 block">Max Users</label><input type="number" {...field('maxUsers')} className={inp} /></div>
          <div><label className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wide mb-1 block">Storage (GB)</label><input type="number" {...field('maxStorageGb')} className={inp} /></div>
          <div><label className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wide mb-1 block">Trial Days</label><input type="number" {...field('trialDays')} className={inp} /></div>
          <div><label className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wide mb-1 block">Sort Order</label><input type="number" {...field('sortOrder')} className={inp} /></div>
          <div className="col-span-2"><label className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wide mb-1 block">Description</label><textarea {...field('description')} rows={2} className={cn(inp, 'resize-none')} /></div>
          <div className="col-span-2">
            <label className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wide mb-2 block">Included Modules</label>
            <div className="grid grid-cols-3 gap-1.5">
              {ALL_MODULES.map(m => (
                <label key={m} className="flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={form.includedModules.includes(m)}
                    onChange={e => setForm(f => ({ ...f, includedModules: e.target.checked ? [...f.includedModules, m] : f.includedModules.filter(x => x !== m) }))}
                    className="h-3 w-3 rounded border-border" />
                  <span className="text-[10px] text-foreground">{m}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="col-span-2 flex items-center gap-2">
            <input type="checkbox" id="popular" checked={form.isPopular} onChange={e => setForm(f => ({ ...f, isPopular: e.target.checked }))} className="h-3 w-3 rounded" />
            <label htmlFor="popular" className="text-xs text-foreground cursor-pointer">Mark as Popular</label>
          </div>
        </div>
        {error && <p className="text-xs text-red-400">{error}</p>}
        <div className="flex gap-2 pt-2">
          <button type="button" onClick={onClose} className="flex-1 py-2 text-xs font-semibold rounded-lg border border-border hover:bg-secondary transition-all">Cancel</button>
          <button type="submit" disabled={loading} className="flex-1 py-2 text-xs font-bold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-all disabled:opacity-50">{loading ? 'Saving...' : plan ? 'Update Plan' : 'Create Plan'}</button>
        </div>
      </form>
    </div>
  );
}

export default function PlansPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<'ACTIVE' | 'ARCHIVED'>('ACTIVE');
  const [modal, setModal] = useState<null | 'create' | any>(null);
  const [deletePlanTarget, setDeletePlanTarget] = useState<any | null>(null);

  // Fetch active / non-archived plans
  const { data: activeData, isLoading: activeLoading, isError: activeError, refetch: refetchActive } = useQuery({
    queryKey: ['plans', 'active', search],
    queryFn: () => {
      const params = new URLSearchParams({ page: '1', limit: '50' });
      if (search) params.set('search', search);
      return fetchBilling(`/plans?${params}`).then(r => r.data);
    },
  });

  // Fetch archived plans
  const { data: archivedData, isLoading: archivedLoading, isError: archivedError, refetch: refetchArchived } = useQuery({
    queryKey: ['plans', 'archived', search],
    queryFn: () => {
      const params = new URLSearchParams({ page: '1', limit: '50', status: 'ARCHIVED' });
      if (search) params.set('search', search);
      return fetchBilling(`/plans?${params}`).then(r => r.data);
    },
  });

  const activePlans = activeData?.data ?? [];
  const archivedPlans = archivedData?.data ?? [];
  const displayedPlans = viewMode === 'ACTIVE' ? activePlans : archivedPlans;
  const isLoading = viewMode === 'ACTIVE' ? activeLoading : archivedLoading;
  const isError = viewMode === 'ACTIVE' ? activeError : archivedError;

  const refreshAll = () => {
    refetchActive();
    refetchArchived();
  };

  const createMutation = async (body: any) => {
    await fetchBilling('/plans', { method: 'POST', body: JSON.stringify(body) });
    qc.invalidateQueries({ queryKey: ['plans'] });
    refreshAll();
  };
  const updateMutation = async (id: string, body: any) => {
    await fetchBilling(`/plans/${id}`, { method: 'PATCH', body: JSON.stringify(body) });
    qc.invalidateQueries({ queryKey: ['plans'] });
    refreshAll();
  };
  const archiveMutation = async (id: string) => {
    await fetchBilling(`/plans/${id}`, { method: 'PATCH', body: JSON.stringify({ status: 'ARCHIVED' }) });
    qc.invalidateQueries({ queryKey: ['plans'] });
    refreshAll();
  };
  const restoreMutation = async (id: string) => {
    await fetchBilling(`/plans/${id}`, { method: 'PATCH', body: JSON.stringify({ status: 'ACTIVE' }) });
    qc.invalidateQueries({ queryKey: ['plans'] });
    refreshAll();
  };
  const deletePermanentlyMutation = async (id: string) => {
    await fetchBilling(`/plans/${id}`, { method: 'DELETE' });
    qc.invalidateQueries({ queryKey: ['plans'] });
    setDeletePlanTarget(null);
    refreshAll();
  };

  return (
    <div className="space-y-6 text-left">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-foreground tracking-tight">
            {viewMode === 'ACTIVE' ? 'Subscription Plans' : 'Archived Plans Vault'}
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            {viewMode === 'ACTIVE' 
              ? 'Manage active SaaS plans. Archived plans are safely stored separately in the Vault.' 
              : 'View and manage archived plans. You can restore them to active or delete them permanently.'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={refreshAll} className="p-2 rounded-lg border border-border bg-card hover:bg-secondary transition-all" title="Refresh">
            <RefreshCw className="h-3.5 w-3.5 text-muted-foreground" />
          </button>
          
          {/* Archive Vault Toggle */}
          <button 
            onClick={() => setViewMode(v => v === 'ACTIVE' ? 'ARCHIVED' : 'ACTIVE')}
            className={cn(
              'flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg border transition-all cursor-pointer',
              viewMode === 'ARCHIVED' 
                ? 'bg-amber-500/10 text-amber-500 border-amber-500/30'
                : 'border-border bg-card text-muted-foreground hover:bg-secondary'
            )}
          >
            <Archive className="h-3.5 w-3.5" />
            <span>{viewMode === 'ARCHIVED' ? 'Active Plans' : 'Archived Plans'}</span>
            {archivedPlans.length > 0 && (
              <span className="ml-0.5 bg-amber-500/20 text-amber-600 dark:text-amber-400 text-[10px] px-1.5 py-0.2 rounded-full font-mono">
                {archivedPlans.length}
              </span>
            )}
          </button>

          {viewMode === 'ACTIVE' && (
            <button onClick={() => setModal('create')} className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-all">
              <Plus className="h-3.5 w-3.5" /><span>New Plan</span>
            </button>
          )}
        </div>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search plans..."
          className="w-full pl-9 pr-4 py-2 text-xs border border-border rounded-lg bg-card text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary/50" />
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => <div key={i} className="h-64 bg-secondary/30 rounded-2xl animate-pulse" />)}
        </div>
      ) : isError ? (
        <div className="p-12 text-center border border-border rounded-xl bg-card">
          <AlertTriangle className="h-8 w-8 text-red-400 mx-auto mb-2" />
          <p className="text-sm text-muted-foreground">Failed to load plans</p>
        </div>
      ) : displayedPlans.length === 0 ? (
        <div className="p-12 text-center border border-border rounded-xl bg-card">
          <Package className="h-8 w-8 text-muted-foreground mx-auto mb-2 opacity-40" />
          <p className="text-sm text-muted-foreground mb-3">
            {viewMode === 'ACTIVE' ? 'No active plans found' : 'No archived plans in vault'}
          </p>
          {viewMode === 'ACTIVE' && (
            <button onClick={() => setModal('create')} className="px-4 py-2 text-xs font-bold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-all">Create First Plan</button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {displayedPlans.map((plan: any) => (
            <div key={plan.id} className={cn('relative p-5 rounded-2xl border bg-card shadow-md hover:shadow-lg transition-all group', plan.isPopular ? 'border-primary/50 ring-1 ring-primary/20' : 'border-border')}>
              {plan.isPopular && (
                <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 px-3 py-0.5 text-[9px] font-black bg-primary text-primary-foreground rounded-full uppercase tracking-wider">Most Popular</div>
              )}
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="text-sm font-black text-foreground">{plan.name}</h3>
                  <code className="text-[10px] text-muted-foreground">{plan.slug}</code>
                </div>
                <span className={cn('text-[10px] font-bold px-2 py-0.5 rounded-full border', plan.status === 'ACTIVE' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' : plan.status === 'ARCHIVED' ? 'bg-amber-500/10 text-amber-500 border-amber-500/30' : 'bg-slate-500/10 text-slate-400 border-slate-500/30')}>{plan.status}</span>
              </div>
              <p className="text-[11px] text-muted-foreground mb-4 min-h-[32px]">{plan.description}</p>

              <div className="space-y-2 mb-4">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] text-muted-foreground">Monthly</span>
                  <span className="text-sm font-black text-foreground">{formatCurrency(Number(plan.monthlyPrice))}<span className="text-[10px] font-normal text-muted-foreground">/mo</span></span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[10px] text-muted-foreground">Yearly</span>
                  <span className="text-sm font-black text-foreground">{formatCurrency(Number(plan.yearlyPrice))}<span className="text-[10px] font-normal text-muted-foreground">/yr</span></span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 mb-4">
                {[
                  { icon: Users, label: `${plan.maxUsers} users` },
                  { icon: HardDrive, label: `${plan.maxStorageGb}GB` },
                  { icon: Zap, label: `${plan.trialDays}d trial` },
                ].map(item => (
                  <div key={item.label} className="flex items-center gap-1 text-[10px] text-muted-foreground">
                    <item.icon className="h-3 w-3" /><span>{item.label}</span>
                  </div>
                ))}
              </div>

              <div className="mb-4">
                <p className="text-[10px] text-muted-foreground mb-1">Subscribers</p>
                <p className="text-lg font-black text-primary">{plan.subscriberCount ?? 0}</p>
              </div>

              {viewMode === 'ACTIVE' ? (
                <div className="flex items-center gap-1.5">
                  <button onClick={() => setModal(plan)} className="flex-1 flex items-center justify-center gap-1 py-1.5 text-[10px] font-bold rounded-lg border border-border hover:bg-secondary transition-all cursor-pointer">
                    <Edit2 className="h-3 w-3" /><span>Edit</span>
                  </button>
                  <button onClick={() => fetchBilling(`/plans/${plan.id}/duplicate`, { method: 'POST' }).then(() => refreshAll())}
                    className="flex-1 flex items-center justify-center gap-1 py-1.5 text-[10px] font-bold rounded-lg border border-border hover:bg-secondary transition-all cursor-pointer">
                    <Copy className="h-3 w-3" /><span>Duplicate</span>
                  </button>
                  <button onClick={() => archiveMutation(plan.id)} className="p-1.5 rounded-lg border border-border hover:bg-amber-500/10 hover:border-amber-500/30 hover:text-amber-500 text-muted-foreground transition-all cursor-pointer" title="Archive Plan">
                    <Archive className="h-3 w-3" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  <button 
                    onClick={() => restoreMutation(plan.id)} 
                    className="flex-1 flex items-center justify-center gap-1 py-1.5 text-[10px] font-bold rounded-lg border border-emerald-500/30 text-emerald-500 bg-emerald-500/10 hover:bg-emerald-500/20 transition-all cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" /><span>Restore Plan</span>
                  </button>
                  <button 
                    onClick={() => setDeletePlanTarget(plan)}
                    className="flex-1 flex items-center justify-center gap-1 py-1.5 text-[10px] font-bold rounded-lg border border-red-500/30 text-red-500 bg-red-500/10 hover:bg-red-500/20 transition-all cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" /><span>Delete</span>
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* CREATE / EDIT MODAL */}
      {modal && (
        <PlanModal
          plan={modal === 'create' ? undefined : modal}
          onClose={() => setModal(null)}
          onSave={modal === 'create' ? createMutation : (body) => updateMutation(modal.id, body)}
        />
      )}

      {/* DELETE PERMANENTLY CONFIRMATION MODAL */}
      {deletePlanTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-xs" onClick={() => setDeletePlanTarget(null)} />
          <div className="relative bg-card border border-border rounded-2xl shadow-2xl p-6 w-full max-w-sm mx-4 space-y-4 text-center">
            <div className="h-12 w-12 rounded-full bg-red-500/10 text-red-500 border border-red-500/20 flex items-center justify-center mx-auto">
              <Trash2 className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-foreground">Delete Plan Permanently?</h3>
              <p className="text-xs text-muted-foreground mt-1">
                Are you sure you want to permanently delete <strong>{deletePlanTarget.name}</strong> ({deletePlanTarget.slug})? This action cannot be undone.
              </p>
            </div>
            <div className="flex gap-2 pt-2">
              <button 
                type="button" 
                onClick={() => setDeletePlanTarget(null)} 
                className="flex-1 py-2 text-xs font-semibold rounded-lg border border-border hover:bg-secondary transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button 
                type="button" 
                onClick={() => deletePermanentlyMutation(deletePlanTarget.id)} 
                className="flex-1 py-2 text-xs font-bold rounded-lg bg-red-600 text-white hover:bg-red-500 transition-all cursor-pointer"
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
