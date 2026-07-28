'use client';
import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, Download, RefreshCw, ChevronLeft, ChevronRight, RotateCcw, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';

async function fetchBilling(path: string) {
  const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
  const res = await fetch(`/api/super-admin/billing${path}`, { headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) } });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message ?? 'Request failed');
  return data;
}
function formatCurrency(a: number) { return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(a); }

export default function RefundsPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['refunds', page, search, status],
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (search) params.set('search', search);
      if (status) params.set('status', status);
      return fetchBilling(`/refunds?${params}`).then(r => r.data);
    },
    placeholderData: (prev) => prev,
  });

  const refunds = data?.data ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.ceil(total / 20);

  function exportCSV() {
    const headers = ['Refund ID', 'Transaction ID', 'Customer', 'Email', 'Amount', 'Reason', 'Status', 'Processed By', 'Refunded At'];
    const rows = refunds.map((r: any) => [r.refundId, r.transactionId, r.customerName ?? '', r.customerEmail, r.refundAmount, r.reason ?? '', r.status, r.processedBy ?? '', r.refundedAt ? new Date(r.refundedAt).toLocaleDateString('en-IN') : '']);
    const csv = [headers, ...rows].map((r: any[]) => r.map(v => `"${v}"`).join(',')).join('\n');
    const a = document.createElement('a'); a.href = `data:text/csv;charset=utf-8,${encodeURIComponent(csv)}`; a.download = `refunds-${Date.now()}.csv`; a.click();
  }

  return (
    <div className="space-y-6 text-left">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-foreground tracking-tight">Payment Refunds</h1>
          <p className="text-xs text-muted-foreground mt-1">Immutable refund records. Refunds are processed through Razorpay.</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => refetch()} className="p-2 rounded-lg border border-border bg-card hover:bg-secondary transition-all"><RefreshCw className="h-3.5 w-3.5 text-muted-foreground" /></button>
          <button onClick={exportCSV} className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-border bg-card hover:bg-secondary text-muted-foreground transition-all"><Download className="h-3.5 w-3.5" /><span>Export CSV</span></button>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} placeholder="Search refund ID, email..."
            className="w-full pl-9 pr-4 py-2 text-xs border border-border rounded-lg bg-card text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary/50" />
        </div>
        <select value={status} onChange={e => { setStatus(e.target.value); setPage(1); }} className="px-3 py-2 text-xs border border-border rounded-lg bg-card text-foreground focus:outline-none focus:ring-1 focus:ring-primary/50">
          <option value="">All Statuses</option>
          <option value="PENDING">Pending</option>
          <option value="PROCESSED">Processed</option>
          <option value="FAILED">Failed</option>
        </select>
      </div>

      <div className="overflow-hidden border border-border rounded-xl bg-card shadow-md">
        {isLoading ? <div className="p-12 space-y-3 animate-pulse">{[...Array(4)].map((_, i) => <div key={i} className="h-10 bg-secondary/30 rounded-lg" />)}</div>
        : isError ? <div className="p-12 text-center"><AlertTriangle className="h-8 w-8 text-red-400 mx-auto mb-2" /><p className="text-sm text-muted-foreground">Failed to load refunds</p></div>
        : refunds.length === 0 ? <div className="p-12 text-center"><RotateCcw className="h-8 w-8 text-muted-foreground mx-auto mb-2 opacity-40" /><p className="text-sm text-muted-foreground">No refunds recorded</p></div>
        : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-secondary/40 border-b border-border">
                <tr className="text-muted-foreground uppercase tracking-wider text-[10px] font-semibold">
                  <th className="px-4 py-3">Refund ID</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Currency</th>
                  <th className="px-4 py-3">Reason</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Processed By</th>
                  <th className="px-4 py-3">Refunded At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {refunds.map((r: any) => {
                  const statusMap: Record<string, string> = { PENDING: 'bg-amber-500/10 text-amber-400 border-amber-500/30', PROCESSED: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30', FAILED: 'bg-red-500/10 text-red-400 border-red-500/30' };
                  return (
                    <tr key={r.id} className="hover:bg-secondary/10 transition-all">
                      <td className="px-4 py-3"><code className="text-[10px] font-mono text-muted-foreground">{r.refundId}</code></td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-foreground">{r.customerName ?? '—'}</div>
                        <div className="text-[10px] text-muted-foreground">{r.customerEmail}</div>
                      </td>
                      <td className="px-4 py-3 font-bold text-foreground">{formatCurrency(Number(r.refundAmount))}</td>
                      <td className="px-4 py-3 text-muted-foreground">{r.currency}</td>
                      <td className="px-4 py-3 text-muted-foreground max-w-[180px]"><p className="truncate">{r.reason ?? '—'}</p></td>
                      <td className="px-4 py-3"><span className={cn('text-[10px] font-bold px-2.5 py-0.5 rounded-full border', statusMap[r.status] ?? '')}>{r.status}</span></td>
                      <td className="px-4 py-3 text-muted-foreground font-mono text-[10px]">{r.processedBy ? r.processedBy.slice(0, 12) + '...' : '—'}</td>
                      <td className="px-4 py-3 text-muted-foreground">{r.refundedAt ? new Date(r.refundedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}</td>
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
