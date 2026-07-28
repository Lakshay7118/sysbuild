'use client';
import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, Download, RefreshCw, ChevronLeft, ChevronRight, AlertCircle, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';

async function fetchBilling(path: string) {
  const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
  const res = await fetch(`/api/super-admin/billing${path}`, { headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) } });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message ?? 'Request failed');
  return data;
}

function formatCurrency(amount: number) { return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount); }

export default function FailedPaymentsPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['failed-payments', page, search, startDate, endDate],
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (search) params.set('search', search);
      if (startDate) params.set('startDate', startDate);
      if (endDate) params.set('endDate', endDate);
      return fetchBilling(`/failed-payments?${params}`).then(r => r.data);
    },
    placeholderData: (prev) => prev,
  });

  const payments = data?.data ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.ceil(total / 20);

  function exportCSV() {
    const headers = ['Order ID', 'Payment ID', 'Customer', 'Email', 'Amount', 'Method', 'Error Code', 'Failure Reason', 'Retry Count', 'Date'];
    const rows = payments.map((p: any) => [p.razorpayOrderId ?? '', p.razorpayPaymentId ?? '', p.customerName ?? '', p.customerEmail, formatCurrency(p.amount), p.paymentMethod ?? '', p.razorpayErrorCode ?? '', p.failureReason ?? '', p.retryCount, new Date(p.attemptDate).toLocaleDateString('en-IN')]);
    const csv = [headers, ...rows].map((r: any[]) => r.map(v => `"${v}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = `data:text/csv;charset=utf-8,${encodeURIComponent(csv)}`;
    a.download = `failed-payments-${Date.now()}.csv`; a.click();
  }

  return (
    <div className="space-y-6 text-left">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-foreground tracking-tight">Failed Payments</h1>
          <p className="text-xs text-muted-foreground mt-1">All failed Razorpay payment attempts with error details.</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => refetch()} className="p-2 rounded-lg border border-border bg-card hover:bg-secondary transition-all"><RefreshCw className="h-3.5 w-3.5 text-muted-foreground" /></button>
          <button onClick={exportCSV} className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-border bg-card hover:bg-secondary text-muted-foreground transition-all"><Download className="h-3.5 w-3.5" /><span>Export CSV</span></button>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} placeholder="Search payment ID, email..."
            className="w-full pl-9 pr-4 py-2 text-xs border border-border rounded-lg bg-card text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary/50" />
        </div>
        <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="px-3 py-2 text-xs border border-border rounded-lg bg-card text-foreground focus:outline-none focus:ring-1 focus:ring-primary/50" />
        <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="px-3 py-2 text-xs border border-border rounded-lg bg-card text-foreground focus:outline-none focus:ring-1 focus:ring-primary/50" />
      </div>

      <div className="overflow-hidden border border-border rounded-xl bg-card shadow-md">
        {isLoading ? <div className="p-12 space-y-3 animate-pulse">{[...Array(5)].map((_, i) => <div key={i} className="h-10 bg-secondary/30 rounded-lg" />)}</div>
        : isError ? <div className="p-12 text-center"><AlertTriangle className="h-8 w-8 text-red-400 mx-auto mb-2" /><p className="text-sm text-muted-foreground">Failed to load data</p></div>
        : payments.length === 0 ? <div className="p-12 text-center"><AlertCircle className="h-8 w-8 text-muted-foreground mx-auto mb-2 opacity-40" /><p className="text-sm text-muted-foreground">No failed payments found</p></div>
        : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-secondary/40 border-b border-border">
                <tr className="text-muted-foreground uppercase tracking-wider text-[10px] font-semibold">
                  <th className="px-4 py-3">Order ID</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Method</th>
                  <th className="px-4 py-3">Error Code</th>
                  <th className="px-4 py-3">Failure Reason</th>
                  <th className="px-4 py-3">Retries</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {payments.map((p: any) => (
                  <tr key={p.id} className="hover:bg-red-500/5 transition-all">
                    <td className="px-4 py-3"><code className="text-[10px] font-mono text-muted-foreground">{p.razorpayOrderId?.slice(0, 18) ?? '—'}</code></td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-foreground">{p.customerName ?? '—'}</div>
                      <div className="text-[10px] text-muted-foreground">{p.customerEmail}</div>
                    </td>
                    <td className="px-4 py-3 font-bold text-red-400">{formatCurrency(Number(p.amount))}</td>
                    <td className="px-4 py-3 text-muted-foreground">{p.paymentMethod ?? '—'}</td>
                    <td className="px-4 py-3"><code className="text-[10px] font-mono text-red-400">{p.razorpayErrorCode ?? '—'}</code></td>
                    <td className="px-4 py-3 max-w-[200px]"><p className="text-muted-foreground truncate">{p.failureReason ?? '—'}</p></td>
                    <td className="px-4 py-3 text-center font-bold">{p.retryCount}</td>
                    <td className="px-4 py-3"><span className={cn('text-[10px] font-bold px-2 py-0.5 rounded border', p.status === 'RECOVERED' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' : 'bg-red-500/10 text-red-400 border-red-500/30')}>{p.status}</span></td>
                    <td className="px-4 py-3 text-muted-foreground">{new Date(p.attemptDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
                  </tr>
                ))}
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
