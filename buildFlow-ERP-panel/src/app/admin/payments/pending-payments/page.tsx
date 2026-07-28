'use client';
import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, Download, RefreshCw, ChevronLeft, ChevronRight, Clock, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';

async function fetchBilling(path: string) {
  const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
  const res = await fetch(`/api/super-admin/billing${path}`, { headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) } });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message ?? 'Request failed');
  return data;
}
function formatCurrency(amount: number) { return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount); }

export default function PendingPaymentsPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['pending-payments', page, search],
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (search) params.set('search', search);
      return fetchBilling(`/pending-payments?${params}`).then(r => r.data);
    },
    placeholderData: (prev) => prev,
    refetchInterval: 30000, // Auto-refresh every 30s
  });

  const payments = data?.data ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.ceil(total / 20);

  return (
    <div className="space-y-6 text-left">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-foreground tracking-tight">Pending Payments</h1>
          <p className="text-xs text-muted-foreground mt-1">Payment orders created but not yet completed. Auto-refreshes every 30s.</p>
        </div>
        <button onClick={() => refetch()} className="p-2 rounded-lg border border-border bg-card hover:bg-secondary transition-all"><RefreshCw className="h-3.5 w-3.5 text-muted-foreground" /></button>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
        <input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} placeholder="Search order ID, email..."
          className="w-full pl-9 pr-4 py-2 text-xs border border-border rounded-lg bg-card text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary/50" />
      </div>

      <div className="overflow-hidden border border-border rounded-xl bg-card shadow-md">
        {isLoading ? <div className="p-12 space-y-3 animate-pulse">{[...Array(4)].map((_, i) => <div key={i} className="h-10 bg-secondary/30 rounded-lg" />)}</div>
        : isError ? <div className="p-12 text-center"><AlertTriangle className="h-8 w-8 text-red-400 mx-auto mb-2" /><p className="text-sm text-muted-foreground">Failed to load data</p></div>
        : payments.length === 0 ? <div className="p-12 text-center"><Clock className="h-8 w-8 text-muted-foreground mx-auto mb-2 opacity-40" /><p className="text-sm text-muted-foreground">No pending payments</p></div>
        : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-secondary/40 border-b border-border">
                <tr className="text-muted-foreground uppercase tracking-wider text-[10px] font-semibold">
                  <th className="px-4 py-3">Razorpay Order ID</th>
                  <th className="px-4 py-3">Company</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Plan</th>
                  <th className="px-4 py-3">Cycle</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3">Age</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {payments.map((p: any) => {
                  const ageMs = Date.now() - new Date(p.createdAt).getTime();
                  const ageHours = Math.floor(ageMs / (1000 * 60 * 60));
                  const ageMins = Math.floor((ageMs % (1000 * 60 * 60)) / (1000 * 60));
                  return (
                    <tr key={p.id} className={cn('hover:bg-secondary/10 transition-all', ageHours >= 24 ? 'bg-red-500/5' : ageHours >= 2 ? 'bg-amber-500/5' : '')}>
                      <td className="px-4 py-3"><code className="text-[10px] font-mono text-muted-foreground">{p.razorpayOrderId}</code></td>
                      <td className="px-4 py-3 font-medium text-foreground">{p.tenant?.name ?? '—'}</td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-foreground">{p.customerName}</div>
                        <div className="text-[10px] text-muted-foreground">{p.customerEmail}</div>
                      </td>
                      <td className="px-4 py-3 text-primary font-semibold">{p.plan?.name ?? '—'}</td>
                      <td className="px-4 py-3"><span className={cn('text-[10px] font-bold px-2 py-0.5 rounded border', p.billingCycle === 'YEARLY' ? 'bg-violet-500/10 text-violet-400 border-violet-500/30' : 'bg-blue-500/10 text-blue-400 border-blue-500/30')}>{p.billingCycle}</span></td>
                      <td className="px-4 py-3 font-bold text-foreground">{formatCurrency(Number(p.amount))}</td>
                      <td className="px-4 py-3 text-muted-foreground">{new Date(p.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}</td>
                      <td className="px-4 py-3">
                        <span className={cn('text-[10px] font-bold', ageHours >= 24 ? 'text-red-400' : ageHours >= 2 ? 'text-amber-400' : 'text-muted-foreground')}>
                          {ageHours > 0 ? `${ageHours}h ${ageMins}m` : `${ageMins}m`}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-border bg-secondary/10">
            <span className="text-[11px] text-muted-foreground">Showing {(page-1)*20+1}–{Math.min(page*20,total)} of {total}</span>
            <div className="flex items-center gap-2">
              <button onClick={() => setPage(p => Math.max(1,p-1))} disabled={page===1} className="p-1.5 rounded-lg border border-border hover:bg-secondary disabled:opacity-40 transition-all"><ChevronLeft className="h-3.5 w-3.5" /></button>
              <span className="text-xs font-semibold">{page}/{totalPages}</span>
              <button onClick={() => setPage(p => Math.min(totalPages,p+1))} disabled={page===totalPages} className="p-1.5 rounded-lg border border-border hover:bg-secondary disabled:opacity-40 transition-all"><ChevronRight className="h-3.5 w-3.5" /></button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
