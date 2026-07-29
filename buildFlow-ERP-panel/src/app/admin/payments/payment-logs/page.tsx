'use client';
import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, Download, RefreshCw, ChevronLeft, ChevronRight, Scroll, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';

async function fetchBilling(path: string) {
  const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
  const res = await fetch(`/api/super-admin/billing${path}`, { headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) } });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message ?? 'Request failed');
  return data;
}

const EVENT_COLORS: Record<string, string> = {
  PAYMENT_SUCCESS: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
  SUBSCRIPTION_ACTIVATED: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
  INVOICE_GENERATED: 'bg-blue-500/10 text-blue-400 border-blue-500/30',
  PAYMENT_FAILED: 'bg-red-500/10 text-red-400 border-red-500/30',
  PAYMENT_CREATED: 'bg-secondary text-muted-foreground border-border',
  SIGNATURE_VERIFIED: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
  SIGNATURE_VERIFICATION_FAILED: 'bg-red-500/10 text-red-400 border-red-500/30',
  WEBHOOK_RECEIVED: 'bg-violet-500/10 text-violet-400 border-violet-500/30',
  TRIAL_EXTENDED: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
  TRIAL_CONVERTED: 'bg-primary/10 text-primary border-primary/30',
  SUBSCRIPTION_CANCELLED: 'bg-red-500/10 text-red-400 border-red-500/30',
  SUBSCRIPTION_PAUSED: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
  REFUND_PROCESSED: 'bg-blue-500/10 text-blue-400 border-blue-500/30',
  BILLING_SETTINGS_UPDATED: 'bg-secondary text-muted-foreground border-border',
};

const PAYMENT_EVENTS = Object.keys(EVENT_COLORS);

export default function PaymentLogsPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [event, setEvent] = useState('');
  const [result, setResult] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['payment-logs', page, search, event, result, startDate, endDate],
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page), limit: '30' });
      if (search) params.set('search', search);
      if (event) params.set('event', event);
      if (result) params.set('result', result);
      if (startDate) params.set('startDate', startDate);
      if (endDate) params.set('endDate', endDate);
      return fetchBilling(`/payment-logs?${params}`).then(r => r.data);
    },
    placeholderData: (prev) => prev,
  });

  const logs = data?.data ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.ceil(total / 30);

  function exportCSV() {
    const headers = ['Event', 'Payment ID', 'Tenant', 'Result', 'IP', 'Created At'];
    const rows = logs.map((l: any) => [l.event, l.paymentId ?? '', l.tenant?.name ?? '', l.result, l.ipAddress ?? '', new Date(l.createdAt).toLocaleString('en-IN')]);
    const csv = [headers, ...rows].map((r: any[]) => r.map(v => `"${v}"`).join(',')).join('\n');
    const a = document.createElement('a'); a.href = `data:text/csv;charset=utf-8,${encodeURIComponent(csv)}`; a.download = `payment-logs-${Date.now()}.csv`; a.click();
  }

  return (
    <div className="space-y-6 text-left">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-foreground tracking-tight">Payment Logs</h1>
          <p className="text-xs text-muted-foreground mt-1">Immutable audit trail of every billing event across the platform.</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => refetch()} className="p-2 rounded-lg border border-border bg-card hover:bg-secondary transition-all"><RefreshCw className="h-3.5 w-3.5 text-muted-foreground" /></button>
          <button onClick={exportCSV} className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-border bg-card hover:bg-secondary text-muted-foreground transition-all"><Download className="h-3.5 w-3.5" /><span>Export CSV</span></button>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} placeholder="Search payment ID, event..."
            className="w-full pl-9 pr-4 py-2 text-xs border border-border rounded-lg bg-card text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary/50" />
        </div>
        <select value={event} onChange={e => { setEvent(e.target.value); setPage(1); }} className="px-3 py-2 text-xs border border-border rounded-lg bg-card text-foreground focus:outline-none focus:ring-1 focus:ring-primary/50">
          <option value="">All Events</option>
          {PAYMENT_EVENTS.map(e => <option key={e} value={e}>{e.replace(/_/g, ' ')}</option>)}
        </select>
        <select value={result} onChange={e => { setResult(e.target.value); setPage(1); }} className="px-3 py-2 text-xs border border-border rounded-lg bg-card text-foreground focus:outline-none focus:ring-1 focus:ring-primary/50">
          <option value="">All Results</option>
          <option value="SUCCESS">Success</option>
          <option value="FAILURE">Failure</option>
          <option value="WARNING">Warning</option>
        </select>
        <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="px-3 py-2 text-xs border border-border rounded-lg bg-card text-foreground focus:outline-none" />
        <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="px-3 py-2 text-xs border border-border rounded-lg bg-card text-foreground focus:outline-none" />
      </div>

      <div className="overflow-hidden border border-border rounded-xl bg-card shadow-md">
        {isLoading ? <div className="p-12 space-y-3 animate-pulse">{[...Array(8)].map((_, i) => <div key={i} className="h-8 bg-secondary/30 rounded" />)}</div>
        : isError ? <div className="p-12 text-center"><AlertTriangle className="h-8 w-8 text-red-400 mx-auto mb-2" /><p className="text-sm text-muted-foreground">Failed to load logs</p></div>
        : logs.length === 0 ? <div className="p-12 text-center"><Scroll className="h-8 w-8 text-muted-foreground mx-auto mb-2 opacity-40" /><p className="text-sm text-muted-foreground">No payment logs found</p></div>
        : (
          <div className="font-mono text-xs divide-y divide-border/50">
            {logs.map((log: any) => (
              <div key={log.id} className={cn('px-4 py-2.5 hover:bg-secondary/10 transition-all cursor-pointer', log.result === 'FAILURE' ? 'border-l-2 border-l-red-500/50' : log.result === 'WARNING' ? 'border-l-2 border-l-amber-500/50' : 'border-l-2 border-l-emerald-500/30')} onClick={() => setExpandedId(expandedId === log.id ? null : log.id)}>
                <div className="flex items-center gap-3 flex-wrap">
                  <span className="text-[10px] text-muted-foreground shrink-0">{new Date(log.createdAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })}</span>
                  <span className={cn('text-[10px] font-bold px-2 py-0.5 rounded border shrink-0', EVENT_COLORS[log.event] ?? 'bg-secondary text-muted-foreground border-border')}>{log.event}</span>
                  {log.tenant && <span className="text-[10px] text-primary font-semibold">{log.tenant.name}</span>}
                  {log.paymentId && <span className="text-[10px] text-muted-foreground">{log.paymentId}</span>}
                  <span className={cn('ml-auto text-[10px] font-bold shrink-0', log.result === 'SUCCESS' ? 'text-emerald-500' : log.result === 'FAILURE' ? 'text-red-400' : 'text-amber-400')}>{log.result}</span>
                </div>
                {expandedId === log.id && (
                  <div className="mt-2 p-3 rounded-lg bg-secondary/30 overflow-x-auto">
                    <pre className="text-[10px] text-muted-foreground whitespace-pre-wrap">{JSON.stringify(log.details, null, 2)}</pre>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-border bg-secondary/10">
            <span className="text-[11px] text-muted-foreground">Showing {(page-1)*30+1}–{Math.min(page*30,total)} of {total}</span>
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
