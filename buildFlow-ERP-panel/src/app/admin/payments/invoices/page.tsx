'use client';
import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, Download, RefreshCw, ChevronLeft, ChevronRight, FileText, AlertTriangle, Eye, Printer, Mail } from 'lucide-react';
import { cn } from '@/lib/utils';

async function fetchBilling(path: string) {
  const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
  const res = await fetch(`/api/super-admin/billing${path}`, { headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) } });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message ?? 'Request failed');
  return data;
}

function formatCurrency(amount: number) { return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount); }

export default function InvoicesPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['invoices', page, search, status, startDate, endDate],
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (search) params.set('search', search);
      if (status) params.set('status', status);
      if (startDate) params.set('startDate', startDate);
      if (endDate) params.set('endDate', endDate);
      return fetchBilling(`/invoices?${params}`).then(r => r.data);
    },
    placeholderData: (prev) => prev,
  });

  const invoices = data?.data ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.ceil(total / 20);

  function exportCSV() {
    const headers = ['Invoice #', 'Customer', 'Email', 'Plan', 'Cycle', 'Subtotal', 'GST', 'Discount', 'Total', 'Status', 'Issued At'];
    const rows = invoices.map((inv: any) => [inv.invoiceNumber, inv.customerName, inv.customerEmail, inv.planName, inv.billingCycle, inv.subtotal, inv.gstAmount, inv.discountAmount, inv.totalAmount, inv.status, new Date(inv.issuedAt).toLocaleDateString('en-IN')]);
    const csv = [headers, ...rows].map((r: any[]) => r.map(v => `"${v}"`).join(',')).join('\n');
    const a = document.createElement('a'); a.href = `data:text/csv;charset=utf-8,${encodeURIComponent(csv)}`; a.download = `invoices-${Date.now()}.csv`; a.click();
  }

  return (
    <div className="space-y-6 text-left">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-foreground tracking-tight">Invoices</h1>
          <p className="text-xs text-muted-foreground mt-1">Auto-generated invoices for every successful subscription payment.</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => refetch()} className="p-2 rounded-lg border border-border bg-card hover:bg-secondary transition-all"><RefreshCw className="h-3.5 w-3.5 text-muted-foreground" /></button>
          <button onClick={exportCSV} className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-border bg-card hover:bg-secondary text-muted-foreground transition-all"><Download className="h-3.5 w-3.5" /><span>Export CSV</span></button>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} placeholder="Search invoice #, email, plan..."
            className="w-full pl-9 pr-4 py-2 text-xs border border-border rounded-lg bg-card text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary/50" />
        </div>
        <select value={status} onChange={e => { setStatus(e.target.value); setPage(1); }} className="px-3 py-2 text-xs border border-border rounded-lg bg-card text-foreground focus:outline-none focus:ring-1 focus:ring-primary/50">
          <option value="">All Statuses</option>
          <option value="ISSUED">Issued</option>
          <option value="SENT">Sent</option>
          <option value="PAID">Paid</option>
          <option value="VOIDED">Voided</option>
        </select>
        <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="px-3 py-2 text-xs border border-border rounded-lg bg-card text-foreground focus:outline-none" />
        <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="px-3 py-2 text-xs border border-border rounded-lg bg-card text-foreground focus:outline-none" />
      </div>

      <div className="overflow-hidden border border-border rounded-xl bg-card shadow-md">
        {isLoading ? <div className="p-12 space-y-3 animate-pulse">{[...Array(5)].map((_, i) => <div key={i} className="h-10 bg-secondary/30 rounded-lg" />)}</div>
        : isError ? <div className="p-12 text-center"><AlertTriangle className="h-8 w-8 text-red-400 mx-auto mb-2" /><p className="text-sm text-muted-foreground">Failed to load invoices</p></div>
        : invoices.length === 0 ? <div className="p-12 text-center"><FileText className="h-8 w-8 text-muted-foreground mx-auto mb-2 opacity-40" /><p className="text-sm text-muted-foreground">No invoices found</p></div>
        : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-secondary/40 border-b border-border">
                <tr className="text-muted-foreground uppercase tracking-wider text-[10px] font-semibold">
                  <th className="px-4 py-3">Invoice #</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Plan</th>
                  <th className="px-4 py-3">Cycle</th>
                  <th className="px-4 py-3">Subtotal</th>
                  <th className="px-4 py-3">GST (18%)</th>
                  <th className="px-4 py-3">Discount</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Issued</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {invoices.map((inv: any) => {
                  const statusMap: Record<string, string> = { ISSUED: 'bg-blue-500/10 text-blue-400 border-blue-500/30', SENT: 'bg-amber-500/10 text-amber-400 border-amber-500/30', PAID: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30', VOIDED: 'bg-slate-500/10 text-slate-400 border-slate-500/30' };
                  return (
                    <tr key={inv.id} className="hover:bg-secondary/10 transition-all">
                      <td className="px-4 py-3"><code className="font-mono text-primary text-[11px] font-bold">{inv.invoiceNumber}</code></td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-foreground">{inv.customerName}</div>
                        <div className="text-[10px] text-muted-foreground">{inv.customerEmail}</div>
                      </td>
                      <td className="px-4 py-3 text-primary font-semibold">{inv.planName}</td>
                      <td className="px-4 py-3"><span className={cn('text-[10px] font-bold px-2 py-0.5 rounded border', inv.billingCycle === 'YEARLY' ? 'bg-violet-500/10 text-violet-400 border-violet-500/30' : 'bg-blue-500/10 text-blue-400 border-blue-500/30')}>{inv.billingCycle}</span></td>
                      <td className="px-4 py-3 text-foreground">{formatCurrency(Number(inv.subtotal))}</td>
                      <td className="px-4 py-3 text-muted-foreground">{formatCurrency(Number(inv.gstAmount))}</td>
                      <td className="px-4 py-3 text-emerald-500">{Number(inv.discountAmount) > 0 ? `-${formatCurrency(Number(inv.discountAmount))}` : '—'}</td>
                      <td className="px-4 py-3 font-bold text-foreground">{formatCurrency(Number(inv.totalAmount))}</td>
                      <td className="px-4 py-3"><span className={cn('text-[10px] font-bold px-2.5 py-0.5 rounded-full border', statusMap[inv.status] ?? 'bg-secondary text-muted-foreground border-border')}>{inv.status}</span></td>
                      <td className="px-4 py-3 text-muted-foreground">{new Date(inv.issuedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <button className="p-1.5 rounded border border-border hover:bg-secondary transition-all text-muted-foreground hover:text-primary" title="View"><Eye className="h-3 w-3" /></button>
                          <button className="p-1.5 rounded border border-border hover:bg-secondary transition-all text-muted-foreground hover:text-primary" title="Print"><Printer className="h-3 w-3" /></button>
                          <button className="p-1.5 rounded border border-border hover:bg-secondary transition-all text-muted-foreground hover:text-primary" title="Email"><Mail className="h-3 w-3" /></button>
                        </div>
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
