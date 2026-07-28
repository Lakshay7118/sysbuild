'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Search, Filter, Download, RefreshCw, ChevronLeft, ChevronRight,
  Activity, Eye, CreditCard, Pause, Play, XCircle, Clock, Building2,
  User, Mail, Phone, Calendar, Package, ChevronDown, CheckCircle,
  AlertTriangle, MoreHorizontal, X
} from 'lucide-react';
import { cn } from '@/lib/utils';

// ─── Types ────────────────────────────────────────────────────────────────────

interface Subscription {
  id: string;
  status: string;
  billingCycle: string;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  renewalDate?: string;
  autoRenew: boolean;
  seatsUsed: number;
  storageUsedGb: number;
  lastPaymentDate?: string;
  nextInvoiceDate?: string;
  cancelledAt?: string;
  pausedAt?: string;
  plan: { id: string; name: string; slug: string; monthlyPrice: number; yearlyPrice: number; maxUsers: number; maxStorageGb: number };
  tenant: {
    id: string; name: string; slug: string;
    trialStartDate?: string; trialEndDate?: string;
    memberships: Array<{ user: { id: string; email: string; firstName: string; lastName: string; phone?: string } }>;
  };
  transactions?: any[];
  invoices?: any[];
}

// ─── Fetch Helper ─────────────────────────────────────────────────────────────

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

// ─── Status Badge ─────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    ACTIVE: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
    GRACE_PERIOD: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
    PAUSED: 'bg-blue-500/10 text-blue-400 border-blue-500/30',
    CANCELLED: 'bg-red-500/10 text-red-400 border-red-500/30',
    EXPIRED: 'bg-slate-500/10 text-slate-400 border-slate-500/30',
    TRIAL: 'bg-violet-500/10 text-violet-400 border-violet-500/30',
  };
  return (
    <span className={cn('text-[10px] font-bold px-2.5 py-0.5 rounded-full border', map[status] ?? 'bg-secondary text-muted-foreground border-border')}>
      {status.replace('_', ' ')}
    </span>
  );
}

// ─── Detail Drawer ────────────────────────────────────────────────────────────

function SubscriptionDrawer({ sub, onClose }: { sub: Subscription; onClose: () => void }) {
  const qc = useQueryClient();
  const owner = sub.tenant.memberships[0]?.user;

  const mutate = (action: string, body?: object) =>
    fetchBilling(`/subscriptions/${sub.id}/${action}`, { method: 'PATCH', body: JSON.stringify(body ?? {}) })
      .then(() => { qc.invalidateQueries({ queryKey: ['active-subscriptions'] }); onClose(); });

  const [extendDays, setExtendDays] = useState(30);
  const [cancelReason, setCancelReason] = useState('');

  return (
    <div className="fixed inset-0 z-50 flex">
      <div className="flex-1 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="w-[520px] bg-card border-l border-border flex flex-col shadow-2xl overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border shrink-0">
          <div>
            <h2 className="text-sm font-bold text-foreground">{sub.tenant.name}</h2>
            <p className="text-xs text-muted-foreground">{sub.plan.name} · {sub.billingCycle}</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded hover:bg-secondary"><X className="h-4 w-4" /></button>
        </div>

        <div className="p-6 space-y-6 flex-1">
          {/* Status & Plan */}
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 rounded-xl border border-border bg-secondary/20">
              <p className="text-[10px] text-muted-foreground uppercase font-semibold tracking-wide mb-1">Status</p>
              <StatusBadge status={sub.status} />
            </div>
            <div className="p-4 rounded-xl border border-border bg-secondary/20">
              <p className="text-[10px] text-muted-foreground uppercase font-semibold tracking-wide mb-1">Plan</p>
              <p className="text-xs font-bold text-foreground">{sub.plan.name}</p>
            </div>
          </div>

          {/* Owner Info */}
          {owner && (
            <div className="p-4 rounded-xl border border-border bg-secondary/10 space-y-2">
              <p className="text-[10px] text-muted-foreground uppercase font-semibold tracking-wide">Owner</p>
              <div className="flex items-center gap-2 text-xs">
                <User className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="font-semibold">{owner.firstName} {owner.lastName}</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Mail className="h-3.5 w-3.5" /><span>{owner.email}</span>
              </div>
              {owner.phone && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Phone className="h-3.5 w-3.5" /><span>{owner.phone}</span>
                </div>
              )}
            </div>
          )}

          {/* Timeline */}
          <div className="p-4 rounded-xl border border-border bg-secondary/10 space-y-3">
            <p className="text-[10px] text-muted-foreground uppercase font-semibold tracking-wide">Subscription Timeline</p>
            {[
              { label: 'Period Start', value: sub.currentPeriodStart },
              { label: 'Period End', value: sub.currentPeriodEnd },
              { label: 'Renewal Date', value: sub.renewalDate },
              { label: 'Last Payment', value: sub.lastPaymentDate },
              { label: 'Next Invoice', value: sub.nextInvoiceDate },
            ].filter(r => r.value).map(row => (
              <div key={row.label} className="flex justify-between text-xs">
                <span className="text-muted-foreground">{row.label}</span>
                <span className="font-medium">{new Date(row.value!).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
              </div>
            ))}
          </div>

          {/* Usage */}
          <div className="p-4 rounded-xl border border-border bg-secondary/10 space-y-3">
            <p className="text-[10px] text-muted-foreground uppercase font-semibold tracking-wide">Usage</p>
            <div className="space-y-2">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-muted-foreground">Seats</span>
                  <span className="font-semibold">{sub.seatsUsed} / {sub.plan.maxUsers}</span>
                </div>
                <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
                  <div className="h-full bg-primary rounded-full" style={{ width: `${Math.min(100, (sub.seatsUsed / sub.plan.maxUsers) * 100)}%` }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-muted-foreground">Storage</span>
                  <span className="font-semibold">{sub.storageUsedGb.toFixed(1)} / {sub.plan.maxStorageGb} GB</span>
                </div>
                <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${Math.min(100, (sub.storageUsedGb / sub.plan.maxStorageGb) * 100)}%` }} />
                </div>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="space-y-2">
            <p className="text-[10px] text-muted-foreground uppercase font-semibold tracking-wide">Actions</p>
            <div className="grid grid-cols-2 gap-2">
              {sub.status === 'ACTIVE' && (
                <button onClick={() => mutate('pause')} className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-amber-500/30 text-amber-500 bg-amber-500/5 hover:bg-amber-500/10 transition-all">
                  <Pause className="h-3.5 w-3.5" /><span>Pause</span>
                </button>
              )}
              {sub.status === 'PAUSED' && (
                <button onClick={() => mutate('resume')} className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-emerald-500/30 text-emerald-500 bg-emerald-500/5 hover:bg-emerald-500/10 transition-all">
                  <Play className="h-3.5 w-3.5" /><span>Resume</span>
                </button>
              )}
              <div className="col-span-2 flex gap-2 items-center">
                <input type="number" value={extendDays} onChange={e => setExtendDays(Number(e.target.value))} min={1} max={365}
                  className="w-20 px-2 py-1.5 text-xs border border-border rounded-lg bg-background text-foreground" />
                <button onClick={() => mutate('extend', { days: extendDays })}
                  className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-primary/30 text-primary bg-primary/5 hover:bg-primary/10 transition-all">
                  <Clock className="h-3.5 w-3.5" /><span>Extend {extendDays} days</span>
                </button>
              </div>
              {sub.status !== 'CANCELLED' && (
                <div className="col-span-2 space-y-1.5">
                  <input value={cancelReason} onChange={e => setCancelReason(e.target.value)} placeholder="Cancellation reason..."
                    className="w-full px-3 py-2 text-xs border border-border rounded-lg bg-background text-foreground placeholder:text-muted-foreground" />
                  <button onClick={() => mutate('cancel', { reason: cancelReason })}
                    className="w-full flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-red-500/30 text-red-400 bg-red-500/5 hover:bg-red-500/10 transition-all">
                    <XCircle className="h-3.5 w-3.5" /><span>Cancel Subscription</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Export Helper ────────────────────────────────────────────────────────────

function exportCSV(data: Subscription[]) {
  const headers = ['Company', 'Plan', 'Billing Cycle', 'Status', 'Seats', 'Storage (GB)', 'Period End', 'Auto Renew'];
  const rows = data.map(s => [
    s.tenant.name, s.plan.name, s.billingCycle, s.status,
    s.seatsUsed, s.storageUsedGb.toFixed(1),
    new Date(s.currentPeriodEnd).toLocaleDateString('en-IN'),
    s.autoRenew ? 'Yes' : 'No'
  ]);
  const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
  const a = document.createElement('a');
  a.href = `data:text/csv;charset=utf-8,${encodeURIComponent(csv)}`;
  a.download = `active-subscriptions-${Date.now()}.csv`;
  a.click();
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function ActiveSubscriptionsPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [billingCycle, setBillingCycle] = useState('');
  const [selected, setSelected] = useState<Subscription | null>(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['active-subscriptions', page, search, status, billingCycle],
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (search) params.set('search', search);
      if (status) params.set('status', status);
      if (billingCycle) params.set('billingCycle', billingCycle);
      return fetchBilling(`/subscriptions?${params}`).then(r => r.data);
    },
    placeholderData: (prev) => prev,
  });

  const subs: Subscription[] = data?.data ?? [];
  const total: number = data?.total ?? 0;
  const totalPages = Math.ceil(total / 20);

  return (
    <div className="space-y-6 text-left">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-foreground tracking-tight">Active Subscriptions</h1>
          <p className="text-xs text-muted-foreground mt-1">All companies with active subscription plans across the platform.</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button onClick={() => refetch()} className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-border bg-card hover:bg-secondary transition-all">
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
          <button onClick={() => exportCSV(subs)} className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-border bg-card hover:bg-secondary transition-all text-muted-foreground">
            <Download className="h-3.5 w-3.5" /><span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total', value: total, color: 'text-foreground' },
          { label: 'Active', value: subs.filter(s => s.status === 'ACTIVE').length, color: 'text-emerald-500' },
          { label: 'Grace Period', value: subs.filter(s => s.status === 'GRACE_PERIOD').length, color: 'text-amber-500' },
          { label: 'Cancelled', value: subs.filter(s => s.status === 'CANCELLED').length, color: 'text-red-400' },
        ].map(stat => (
          <div key={stat.label} className="p-4 rounded-xl border border-border bg-card shadow-sm">
            <p className="text-[10px] text-muted-foreground uppercase font-semibold tracking-wide">{stat.label}</p>
            <p className={cn('text-2xl font-black mt-1', stat.color)}>{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} placeholder="Search company, email..."
            className="w-full pl-9 pr-4 py-2 text-xs border border-border rounded-lg bg-card text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary/50" />
        </div>
        <select value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}
          className="px-3 py-2 text-xs border border-border rounded-lg bg-card text-foreground focus:outline-none focus:ring-1 focus:ring-primary/50">
          <option value="">All Statuses</option>
          {['ACTIVE', 'GRACE_PERIOD', 'PAUSED', 'CANCELLED', 'EXPIRED'].map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select value={billingCycle} onChange={e => { setBillingCycle(e.target.value); setPage(1); }}
          className="px-3 py-2 text-xs border border-border rounded-lg bg-card text-foreground focus:outline-none focus:ring-1 focus:ring-primary/50">
          <option value="">All Cycles</option>
          <option value="MONTHLY">Monthly</option>
          <option value="YEARLY">Yearly</option>
        </select>
      </div>

      {/* Table */}
      <div className="overflow-hidden border border-border rounded-xl bg-card shadow-md">
        {isLoading ? (
          <div className="p-12 space-y-3 animate-pulse">
            {[...Array(6)].map((_, i) => <div key={i} className="h-10 bg-secondary/30 rounded-lg" />)}
          </div>
        ) : isError ? (
          <div className="p-12 text-center">
            <AlertTriangle className="h-8 w-8 text-red-400 mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">Failed to load subscriptions</p>
            <button onClick={() => refetch()} className="mt-3 text-xs text-primary underline">Retry</button>
          </div>
        ) : subs.length === 0 ? (
          <div className="p-12 text-center">
            <Activity className="h-8 w-8 text-muted-foreground mx-auto mb-2 opacity-40" />
            <p className="text-sm text-muted-foreground">No subscriptions found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-secondary/40 border-b border-border">
                <tr className="text-muted-foreground uppercase tracking-wider text-[10px] font-semibold">
                  <th className="px-4 py-3">Company</th>
                  <th className="px-4 py-3">Owner</th>
                  <th className="px-4 py-3">Plan</th>
                  <th className="px-4 py-3">Billing</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Seats</th>
                  <th className="px-4 py-3">Renewal</th>
                  <th className="px-4 py-3">Auto-Renew</th>
                  <th className="px-4 py-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {subs.map(sub => {
                  const owner = sub.tenant.memberships[0]?.user;
                  return (
                    <tr key={sub.id} className="hover:bg-secondary/10 transition-all">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <div className="h-7 w-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                            <Building2 className="h-3.5 w-3.5" />
                          </div>
                          <div>
                            <div className="font-bold text-foreground truncate max-w-[140px]">{sub.tenant.name}</div>
                            <div className="text-[10px] text-muted-foreground">/{sub.tenant.slug}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {owner ? (
                          <div>
                            <div className="font-medium text-foreground">{owner.firstName} {owner.lastName}</div>
                            <div className="text-[10px] text-muted-foreground truncate max-w-[160px]">{owner.email}</div>
                          </div>
                        ) : <span className="text-muted-foreground">—</span>}
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-semibold text-primary">{sub.plan.name}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={cn('text-[10px] font-bold px-2 py-0.5 rounded border',
                          sub.billingCycle === 'YEARLY' ? 'bg-violet-500/10 text-violet-400 border-violet-500/30' : 'bg-blue-500/10 text-blue-400 border-blue-500/30')}>
                          {sub.billingCycle}
                        </span>
                      </td>
                      <td className="px-4 py-3"><StatusBadge status={sub.status} /></td>
                      <td className="px-4 py-3">
                        <span className="text-foreground font-semibold">{sub.seatsUsed}</span>
                        <span className="text-muted-foreground">/{sub.plan.maxUsers}</span>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {sub.renewalDate ? new Date(sub.renewalDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                      </td>
                      <td className="px-4 py-3">
                        {sub.autoRenew
                          ? <CheckCircle className="h-3.5 w-3.5 text-emerald-500" />
                          : <XCircle className="h-3.5 w-3.5 text-red-400" />}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button onClick={() => setSelected(sub)}
                          className="flex items-center gap-1 px-2.5 py-1.5 text-[10px] font-semibold rounded-lg border border-border bg-background hover:bg-secondary transition-all mx-auto">
                          <Eye className="h-3.5 w-3.5" /><span>Details</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-border bg-secondary/10">
            <span className="text-[11px] text-muted-foreground">
              Showing {(page - 1) * 20 + 1}–{Math.min(page * 20, total)} of {total}
            </span>
            <div className="flex items-center gap-2">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                className="p-1.5 rounded-lg border border-border hover:bg-secondary disabled:opacity-40 transition-all">
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="text-xs font-semibold text-foreground">{page} / {totalPages}</span>
              <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
                className="p-1.5 rounded-lg border border-border hover:bg-secondary disabled:opacity-40 transition-all">
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Detail Drawer */}
      {selected && <SubscriptionDrawer sub={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
