'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, Download, RefreshCw, ChevronLeft, ChevronRight, Receipt, AlertTriangle, Copy, Eye, CheckCircle, X } from 'lucide-react';
import { cn } from '@/lib/utils';

async function fetchBilling(path: string) {
  const res = await fetch(`/api/super-admin/billing${path}`, {
    headers: { 'Content-Type': 'application/json',  },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message ?? 'Request failed');
  return data;
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    SUCCESS: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
    PENDING: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
    FAILED: 'bg-red-500/10 text-red-400 border-red-500/30',
    REFUNDED: 'bg-blue-500/10 text-blue-400 border-blue-500/30',
  };
  return <span className={cn('text-[10px] font-bold px-2.5 py-0.5 rounded-full border', map[status] ?? 'bg-secondary text-muted-foreground border-border')}>{status}</span>;
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
}

function formatDateTime(value?: string) {
  return value ? new Date(value).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-';
}

function TransactionDrawer({ txn, onClose }: { txn: any; onClose: () => void }) {
  const line = 'flex items-center justify-between gap-4 border-b border-border py-2 text-xs';
  return (
    <div className="fixed inset-0 z-50 flex">
      <div className="flex-1 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="w-[560px] max-w-full overflow-y-auto border-l border-border bg-card shadow-2xl">
        <div className="sticky top-0 flex items-center justify-between border-b border-border bg-card px-5 py-4">
          <div>
            <h2 className="text-sm font-black text-foreground">Transaction Details</h2>
            <p className="text-[11px] text-muted-foreground">{txn.razorpayPaymentId || txn.razorpayOrderId || txn.id}</p>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="space-y-5 p-5">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-border bg-secondary/20 p-4">
              <p className="text-[10px] font-bold uppercase text-muted-foreground">Amount</p>
              <p className="mt-1 text-lg font-black text-foreground">{formatCurrency(Number(txn.amount))}</p>
            </div>
            <div className="rounded-xl border border-border bg-secondary/20 p-4">
              <p className="text-[10px] font-bold uppercase text-muted-foreground">Status</p>
              <div className="mt-1"><StatusBadge status={txn.status} /></div>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-secondary/10 p-4">
            {[
              ['Company', txn.tenant?.name || '-'],
              ['Customer', txn.customerName],
              ['Email', txn.customerEmail],
              ['Phone', txn.customerPhone || '-'],
              ['Plan', txn.plan?.name || '-'],
              ['Billing Cycle', txn.billingCycle],
              ['Razorpay Order ID', txn.razorpayOrderId],
              ['Razorpay Payment ID', txn.razorpayPaymentId || '-'],
              ['Payment Method', txn.paymentMethod || '-'],
              ['Invoice', txn.invoice?.invoiceNumber || '-'],
              ['GST', formatCurrency(Number(txn.gstAmount || 0))],
              ['Transaction Date', formatDateTime(txn.transactionDate)],
            ].map(([label, value]) => (
              <div key={label} className={line}>
                <span className="text-muted-foreground">{label}</span>
                <span className="text-right font-bold text-foreground">{value}</span>
              </div>
            ))}
          </div>

          {txn.refunds?.length > 0 && (
            <div className="rounded-xl border border-border bg-secondary/10 p-4">
              <p className="mb-2 text-[10px] font-bold uppercase text-muted-foreground">Refunds</p>
              {txn.refunds.map((refund: any) => (
                <div key={refund.id} className={line}>
                  <span className="text-muted-foreground">{refund.refundId}</span>
                  <span className="font-bold text-foreground">{formatCurrency(Number(refund.refundAmount))}</span>
                </div>
              ))}
            </div>
          )}

          {txn.logs?.length > 0 && (
            <div className="rounded-xl border border-border bg-secondary/10 p-4">
              <p className="mb-2 text-[10px] font-bold uppercase text-muted-foreground">Payment Logs</p>
              <div className="space-y-2">
                {txn.logs.map((log: any) => (
                  <div key={log.id} className="rounded-lg border border-border bg-background p-2 text-[11px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-foreground">{log.event}</span>
                      <span className="text-muted-foreground">{formatDateTime(log.createdAt)}</span>
                    </div>
                    <p className="mt-1 text-muted-foreground">{log.result}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function TransactionsPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [selectedTxn, setSelectedTxn] = useState<any | null>(null);
  const [actionError, setActionError] = useState('');

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['transactions', page, search, status, startDate, endDate],
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (search) params.set('search', search);
      if (status) params.set('status', status);
      if (startDate) params.set('startDate', startDate);
      if (endDate) params.set('endDate', endDate);
      return fetchBilling(`/transactions?${params}`).then(r => r.data);
    },
    placeholderData: (prev) => prev,
  });

  const transactions = data?.data ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.ceil(total / 20);

  function copyId(id: string) {
    navigator.clipboard.writeText(id);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  function exportCSV() {
    const headers = ['Payment ID', 'Razorpay Payment ID', 'Company', 'Customer', 'Plan', 'Billing Cycle', 'Amount', 'GST', 'Method', 'Status', 'Date'];
    const rows = transactions.map((t: any) => [
      t.id, t.razorpayPaymentId ?? '', t.tenant?.name ?? '', t.customerName,
      t.plan?.name ?? '', t.billingCycle, t.amount, t.gstAmount,
      t.paymentMethod ?? '', t.status, new Date(t.transactionDate).toLocaleDateString('en-IN')
    ]);
    const csv = [headers, ...rows].map((r: any[]) => r.join(',')).join('\n');
    const a = document.createElement('a');
    a.href = `data:text/csv;charset=utf-8,${encodeURIComponent(csv)}`;
    a.download = `transactions-${Date.now()}.csv`; a.click();
  }

  async function handleView(txn: any) {
    try {
      setActionError('');
      const response = await fetchBilling(`/transactions/${txn.id}`);
      setSelectedTxn(response.data);
    } catch (error: any) {
      setActionError(error.message || 'Failed to load transaction details');
    }
  }

  return (
    <div className="space-y-6 text-left">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-foreground tracking-tight">Payment Transactions</h1>
          <p className="text-xs text-muted-foreground mt-1">All Razorpay payment records across the platform.</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => refetch()} className="p-2 rounded-lg border border-border bg-card hover:bg-secondary transition-all"><RefreshCw className="h-3.5 w-3.5 text-muted-foreground" /></button>
          <button onClick={exportCSV} className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-border bg-card hover:bg-secondary text-muted-foreground transition-all"><Download className="h-3.5 w-3.5" /><span>Export CSV</span></button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} placeholder="Search payment ID, email, company..."
            className="w-full pl-9 pr-4 py-2 text-xs border border-border rounded-lg bg-card text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary/50" />
        </div>
        <select value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}
          className="px-3 py-2 text-xs border border-border rounded-lg bg-card text-foreground focus:outline-none focus:ring-1 focus:ring-primary/50">
          <option value="">All Statuses</option>
          <option value="SUCCESS">Success</option>
          <option value="PENDING">Pending</option>
          <option value="FAILED">Failed</option>
          <option value="REFUNDED">Refunded</option>
        </select>
        <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="px-3 py-2 text-xs border border-border rounded-lg bg-card text-foreground focus:outline-none focus:ring-1 focus:ring-primary/50" />
        <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="px-3 py-2 text-xs border border-border rounded-lg bg-card text-foreground focus:outline-none focus:ring-1 focus:ring-primary/50" />
      </div>

      {actionError && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/5 p-3 text-xs font-semibold text-red-500">
          {actionError}
        </div>
      )}

      {/* Table */}
      <div className="overflow-hidden border border-border rounded-xl bg-card shadow-md">
        {isLoading ? (
          <div className="p-12 space-y-3 animate-pulse">{[...Array(6)].map((_, i) => <div key={i} className="h-10 bg-secondary/30 rounded-lg" />)}</div>
        ) : isError ? (
          <div className="p-12 text-center"><AlertTriangle className="h-8 w-8 text-red-400 mx-auto mb-2" /><p className="text-sm text-muted-foreground">Failed to load transactions</p></div>
        ) : transactions.length === 0 ? (
          <div className="p-12 text-center"><Receipt className="h-8 w-8 text-muted-foreground mx-auto mb-2 opacity-40" /><p className="text-sm text-muted-foreground">No transactions found</p></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-secondary/40 border-b border-border">
                <tr className="text-muted-foreground uppercase tracking-wider text-[10px] font-semibold">
                  <th className="px-4 py-3">Payment ID</th>
                  <th className="px-4 py-3">Company</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Plan</th>
                  <th className="px-4 py-3">Cycle</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">GST</th>
                  <th className="px-4 py-3">Method</th>
                  <th className="px-4 py-3">Invoice</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {transactions.map((txn: any) => (
                  <tr key={txn.id} className="hover:bg-secondary/10 transition-all">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <code className="text-[10px] text-muted-foreground font-mono truncate max-w-[100px]">{txn.razorpayPaymentId ?? txn.id.slice(0, 12) + '...'}</code>
                        <button onClick={() => copyId(txn.razorpayPaymentId ?? txn.id)} className="text-muted-foreground hover:text-primary transition-colors">
                          {copiedId === (txn.razorpayPaymentId ?? txn.id) ? <CheckCircle className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-medium text-foreground truncate max-w-[120px]">{txn.tenant?.name ?? '—'}</td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-foreground">{txn.customerName}</div>
                      <div className="text-[10px] text-muted-foreground truncate max-w-[140px]">{txn.customerEmail}</div>
                    </td>
                    <td className="px-4 py-3 text-primary font-semibold">{txn.plan?.name ?? '—'}</td>
                    <td className="px-4 py-3"><span className={cn('text-[10px] font-bold px-2 py-0.5 rounded border', txn.billingCycle === 'YEARLY' ? 'bg-violet-500/10 text-violet-400 border-violet-500/30' : 'bg-blue-500/10 text-blue-400 border-blue-500/30')}>{txn.billingCycle}</span></td>
                    <td className="px-4 py-3 font-bold text-foreground">{formatCurrency(Number(txn.amount))}</td>
                    <td className="px-4 py-3 text-muted-foreground">{formatCurrency(Number(txn.gstAmount))}</td>
                    <td className="px-4 py-3 text-muted-foreground">{txn.paymentMethod ?? '—'}</td>
                    <td className="px-4 py-3">
                      {txn.invoice ? <span className="text-[10px] font-mono text-primary">{txn.invoice.invoiceNumber}</span> : <span className="text-muted-foreground">—</span>}
                    </td>
                    <td className="px-4 py-3"><StatusBadge status={txn.status} /></td>
                    <td className="px-4 py-3 text-muted-foreground">{new Date(txn.transactionDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
                    <td className="px-4 py-3">
                      <button onClick={() => handleView(txn)} className="flex items-center gap-1 px-2 py-1.5 text-[10px] font-semibold rounded border border-border bg-background hover:bg-secondary transition-all">
                        <Eye className="h-3 w-3" /><span>View</span>
                      </button>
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
              <span className="text-xs font-semibold">{page} / {totalPages}</span>
              <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="p-1.5 rounded-lg border border-border hover:bg-secondary disabled:opacity-40 transition-all"><ChevronRight className="h-3.5 w-3.5" /></button>
            </div>
          </div>
        )}
      </div>
      {selectedTxn && <TransactionDrawer txn={selectedTxn} onClose={() => setSelectedTxn(null)} />}
    </div>
  );
}
