'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Search, Download, RefreshCw, ChevronLeft, ChevronRight, FlaskConical,
  AlertTriangle, Clock, X, Calendar, Building2, Mail, Phone, User,
  CheckCircle, AlertCircle, BarChart2, ArrowRight
} from 'lucide-react';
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

interface TrialCompany {
  id: string; name: string; slug: string;
  trialStartDate?: string; trialEndDate?: string;
  trialConverted: boolean; isActive: boolean;
  remainingDays: number; trialStatus: string;
  owner?: { id: string; email: string; firstName: string; lastName: string; phone?: string };
}

function RemainingBadge({ days, status }: { days: number; status: string }) {
  if (status === 'CONVERTED_TO_PAID') return <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full border bg-emerald-500/10 text-emerald-400 border-emerald-500/30">Paid</span>;
  if (status === 'TRIAL_EXPIRED') return <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full border bg-red-500/10 text-red-400 border-red-500/30">Expired</span>;
  const color = days <= 1 ? 'bg-red-500/10 text-red-400 border-red-500/30' : days <= 3 ? 'bg-orange-500/10 text-orange-400 border-orange-500/30' : days <= 7 ? 'bg-amber-500/10 text-amber-400 border-amber-500/30' : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30';
  return <span className={cn('text-[10px] font-bold px-2.5 py-0.5 rounded-full border', color)}>{days}d left</span>;
}

function ExtendTrialModal({ company, onClose, onSuccess }: { company: TrialCompany; onClose: () => void; onSuccess: () => void }) {
  const [days, setDays] = useState(7);
  const [customDays, setCustomDays] = useState('');
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const finalDays = customDays ? parseInt(customDays) : days;

  async function submit() {
    if (!finalDays || finalDays < 1) return setError('Enter valid days');
    setLoading(true); setError('');
    try {
      await fetchBilling(`/trials/${company.id}/extend`, { method: 'POST', body: JSON.stringify({ days: finalDays, reason }) });
      onSuccess();
    } catch (e: any) { setError(e.message); }
    finally { setLoading(false); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-card border border-border rounded-2xl shadow-2xl p-6 w-full max-w-sm space-y-4 mx-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-foreground">Extend Trial</h3>
          <button onClick={onClose}><X className="h-4 w-4 text-muted-foreground" /></button>
        </div>
        <p className="text-xs text-muted-foreground">Extending trial for <strong className="text-foreground">{company.name}</strong></p>
        <div className="grid grid-cols-4 gap-2">
          {[3, 7, 15].map(d => (
            <button key={d} onClick={() => { setDays(d); setCustomDays(''); }}
              className={cn('py-2 text-xs font-bold rounded-lg border transition-all', days === d && !customDays ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground hover:bg-secondary')}>
              +{d}d
            </button>
          ))}
          <input value={customDays} onChange={e => setCustomDays(e.target.value)} placeholder="Custom" type="number" min={1}
            className={cn('py-2 px-2 text-xs rounded-lg border text-center bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary/50', customDays ? 'border-primary' : 'border-border')} />
        </div>
        <textarea value={reason} onChange={e => setReason(e.target.value)} placeholder="Reason for extension (optional)" rows={2}
          className="w-full px-3 py-2 text-xs border border-border rounded-lg bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary/50 resize-none" />
        {error && <p className="text-xs text-red-400">{error}</p>}
        <div className="flex gap-2">
          <button onClick={onClose} className="flex-1 py-2 text-xs font-semibold rounded-lg border border-border hover:bg-secondary transition-all">Cancel</button>
          <button onClick={submit} disabled={loading}
            className="flex-1 py-2 text-xs font-bold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-all disabled:opacity-50">
            {loading ? 'Extending...' : `Extend +${finalDays}d`}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function TrialCompaniesPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [extendTarget, setExtendTarget] = useState<TrialCompany | null>(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['trial-companies', page, search, status],
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (search) params.set('search', search);
      if (status) params.set('status', status);
      return fetchBilling(`/trials?${params}`).then(r => r.data);
    },
    placeholderData: (prev) => prev,
  });

  const companies: TrialCompany[] = data?.data ?? [];
  const total: number = data?.total ?? 0;
  const totalPages = Math.ceil(total / 20);

  function exportCSV() {
    const headers = ['Company', 'Owner', 'Email', 'Trial Start', 'Trial End', 'Remaining Days', 'Status'];
    const rows = companies.map(c => [
      c.name, c.owner ? `${c.owner.firstName} ${c.owner.lastName}` : '',
      c.owner?.email ?? '', c.trialStartDate ? new Date(c.trialStartDate).toLocaleDateString('en-IN') : '',
      c.trialEndDate ? new Date(c.trialEndDate).toLocaleDateString('en-IN') : '',
      c.remainingDays, c.trialStatus
    ]);
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
    const a = document.createElement('a');
    a.href = `data:text/csv;charset=utf-8,${encodeURIComponent(csv)}`;
    a.download = `trial-companies-${Date.now()}.csv`;
    a.click();
  }

  return (
    <div className="space-y-6 text-left">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-foreground tracking-tight">Trial Companies</h1>
          <p className="text-xs text-muted-foreground mt-1">Newly approved companies on their 14-day free trial.</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => refetch()} className="p-2 rounded-lg border border-border bg-card hover:bg-secondary transition-all">
            <RefreshCw className="h-3.5 w-3.5 text-muted-foreground" />
          </button>
          <button onClick={exportCSV} className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-border bg-card hover:bg-secondary transition-all text-muted-foreground">
            <Download className="h-3.5 w-3.5" /><span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Trials', value: total, color: 'text-foreground', icon: FlaskConical },
          { label: 'Active', value: companies.filter(c => c.trialStatus === 'TRIAL_ACTIVE').length, color: 'text-emerald-500', icon: CheckCircle },
          { label: 'Expiring Soon', value: companies.filter(c => c.trialStatus === 'EXPIRING_SOON').length, color: 'text-amber-500', icon: AlertCircle },
          { label: 'Converted', value: companies.filter(c => c.trialStatus === 'CONVERTED_TO_PAID').length, color: 'text-primary', icon: BarChart2 },
        ].map(stat => (
          <div key={stat.label} className="p-4 rounded-xl border border-border bg-card shadow-sm flex items-center gap-3">
            <div className="h-8 w-8 rounded-lg bg-secondary flex items-center justify-center shrink-0">
              <stat.icon className={cn('h-4 w-4', stat.color)} />
            </div>
            <div>
              <p className="text-[10px] text-muted-foreground uppercase font-semibold tracking-wide">{stat.label}</p>
              <p className={cn('text-xl font-black', stat.color)}>{stat.value}</p>
            </div>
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
          <option value="TRIAL_ACTIVE">Trial Active</option>
          <option value="EXPIRING_SOON">Expiring Soon</option>
          <option value="TRIAL_EXPIRED">Trial Expired</option>
          <option value="CONVERTED_TO_PAID">Converted to Paid</option>
        </select>
      </div>

      {/* Table */}
      <div className="overflow-hidden border border-border rounded-xl bg-card shadow-md">
        {isLoading ? (
          <div className="p-12 space-y-3 animate-pulse">
            {[...Array(6)].map((_, i) => <div key={i} className="h-12 bg-secondary/30 rounded-lg" />)}
          </div>
        ) : isError ? (
          <div className="p-12 text-center">
            <AlertTriangle className="h-8 w-8 text-red-400 mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">Failed to load trial companies</p>
          </div>
        ) : companies.length === 0 ? (
          <div className="p-12 text-center">
            <FlaskConical className="h-8 w-8 text-muted-foreground mx-auto mb-2 opacity-40" />
            <p className="text-sm text-muted-foreground">No trial companies found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-secondary/40 border-b border-border">
                <tr className="text-muted-foreground uppercase tracking-wider text-[10px] font-semibold">
                  <th className="px-4 py-3">Company</th>
                  <th className="px-4 py-3">Owner</th>
                  <th className="px-4 py-3">Trial Start</th>
                  <th className="px-4 py-3">Trial End</th>
                  <th className="px-4 py-3">Remaining</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {companies.map(company => (
                  <tr key={company.id} className={cn('hover:bg-secondary/10 transition-all', company.remainingDays <= 1 && company.trialStatus !== 'CONVERTED_TO_PAID' ? 'bg-red-500/5' : company.remainingDays <= 3 && company.trialStatus !== 'CONVERTED_TO_PAID' ? 'bg-orange-500/5' : '')}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="h-7 w-7 rounded-lg bg-violet-500/10 text-violet-400 flex items-center justify-center shrink-0">
                          <Building2 className="h-3.5 w-3.5" />
                        </div>
                        <div>
                          <div className="font-bold text-foreground">{company.name}</div>
                          <div className="text-[10px] text-muted-foreground">/{company.slug}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {company.owner ? (
                        <div>
                          <div className="font-medium text-foreground">{company.owner.firstName} {company.owner.lastName}</div>
                          <div className="text-[10px] text-muted-foreground truncate max-w-[160px]">{company.owner.email}</div>
                        </div>
                      ) : <span className="text-muted-foreground">—</span>}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {company.trialStartDate ? new Date(company.trialStartDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {company.trialEndDate ? new Date(company.trialEndDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <RemainingBadge days={company.remainingDays} status={company.trialStatus} />
                    </td>
                    <td className="px-4 py-3">
                      <span className={cn('text-[10px] font-bold px-2 py-0.5 rounded border',
                        company.trialStatus === 'TRIAL_ACTIVE' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' :
                        company.trialStatus === 'EXPIRING_SOON' ? 'bg-amber-500/10 text-amber-400 border-amber-500/30' :
                        company.trialStatus === 'TRIAL_EXPIRED' ? 'bg-red-500/10 text-red-400 border-red-500/30' :
                        'bg-primary/10 text-primary border-primary/30'
                      )}>
                        {company.trialStatus.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-1.5">
                        <button onClick={() => setExtendTarget(company)}
                          className="flex items-center gap-1 px-2.5 py-1.5 text-[10px] font-semibold rounded-lg border border-primary/30 text-primary bg-primary/5 hover:bg-primary/10 transition-all">
                          <Clock className="h-3 w-3" /><span>Extend</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-border bg-secondary/10">
            <span className="text-[11px] text-muted-foreground">Showing {(page - 1) * 20 + 1}–{Math.min(page * 20, total)} of {total}</span>
            <div className="flex items-center gap-2">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="p-1.5 rounded-lg border border-border hover:bg-secondary disabled:opacity-40 transition-all"><ChevronLeft className="h-3.5 w-3.5" /></button>
              <span className="text-xs font-semibold text-foreground">{page} / {totalPages}</span>
              <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="p-1.5 rounded-lg border border-border hover:bg-secondary disabled:opacity-40 transition-all"><ChevronRight className="h-3.5 w-3.5" /></button>
            </div>
          </div>
        )}
      </div>

      {extendTarget && (
        <ExtendTrialModal
          company={extendTarget}
          onClose={() => setExtendTarget(null)}
          onSuccess={() => { setExtendTarget(null); qc.invalidateQueries({ queryKey: ['trial-companies'] }); }}
        />
      )}
    </div>
  );
}
