'use client';
import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, RefreshCw, ChevronLeft, ChevronRight, AlertTriangle, Webhook, CheckCircle, XCircle, Clock, RotateCcw, ChevronDown } from 'lucide-react';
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

const EVENT_COLORS: Record<string, string> = {
  'payment.captured': 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
  'payment.authorized': 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
  'payment.failed': 'bg-red-500/10 text-red-400 border-red-500/30',
  'order.paid': 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
  'refund.created': 'bg-blue-500/10 text-blue-400 border-blue-500/30',
  'refund.processed': 'bg-blue-500/10 text-blue-400 border-blue-500/30',
};

export default function RazorpayWebhooksPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [event, setEvent] = useState('');
  const [processingStatus, setProcessingStatus] = useState('');
  const [expanded, setExpanded] = useState<string | null>(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['webhooks', page, search, event, processingStatus],
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (search) params.set('search', search);
      if (event) params.set('event', event);
      if (processingStatus) params.set('processingStatus', processingStatus);
      return fetchBilling(`/webhooks?${params}`).then(r => r.data);
    },
    placeholderData: (prev) => prev,
    refetchInterval: 15000, // Auto-refresh every 15s
  });

  const webhooks = data?.data ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.ceil(total / 20);

  async function reprocess(id: string) {
    await fetchBilling(`/webhooks/${id}/reprocess`, { method: 'POST' });
    qc.invalidateQueries({ queryKey: ['webhooks'] });
  }

  return (
    <div className="space-y-6 text-left">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-foreground tracking-tight">Razorpay Webhooks</h1>
          <p className="text-xs text-muted-foreground mt-1">Incoming webhook events from Razorpay. Signature-verified & idempotent. Auto-refreshes every 15s.</p>
        </div>
        <button onClick={() => refetch()} className="p-2 rounded-lg border border-border bg-card hover:bg-secondary transition-all"><RefreshCw className="h-3.5 w-3.5 text-muted-foreground" /></button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total', value: total, icon: Webhook, color: 'text-foreground' },
          { label: 'Processed', value: webhooks.filter((w: any) => w.processingStatus === 'PROCESSED').length, icon: CheckCircle, color: 'text-emerald-500' },
          { label: 'Failed', value: webhooks.filter((w: any) => w.processingStatus === 'FAILED').length, icon: XCircle, color: 'text-red-400' },
          { label: 'Pending', value: webhooks.filter((w: any) => w.processingStatus === 'PENDING').length, icon: Clock, color: 'text-amber-400' },
        ].map(s => (
          <div key={s.label} className="p-4 rounded-xl border border-border bg-card shadow-sm flex items-center gap-3">
            <s.icon className={cn('h-5 w-5 shrink-0', s.color)} />
            <div>
              <p className="text-[10px] text-muted-foreground uppercase font-semibold tracking-wide">{s.label}</p>
              <p className={cn('text-xl font-black', s.color)}>{s.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} placeholder="Search event ID, payment ID..."
            className="w-full pl-9 pr-4 py-2 text-xs border border-border rounded-lg bg-card text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary/50" />
        </div>
        <select value={event} onChange={e => { setEvent(e.target.value); setPage(1); }} className="px-3 py-2 text-xs border border-border rounded-lg bg-card text-foreground focus:outline-none focus:ring-1 focus:ring-primary/50">
          <option value="">All Events</option>
          {Object.keys(EVENT_COLORS).map(e => <option key={e} value={e}>{e}</option>)}
        </select>
        <select value={processingStatus} onChange={e => { setProcessingStatus(e.target.value); setPage(1); }} className="px-3 py-2 text-xs border border-border rounded-lg bg-card text-foreground focus:outline-none focus:ring-1 focus:ring-primary/50">
          <option value="">All Statuses</option>
          <option value="PENDING">Pending</option>
          <option value="PROCESSED">Processed</option>
          <option value="FAILED">Failed</option>
          <option value="SKIPPED">Skipped</option>
        </select>
      </div>

      {/* Webhook List */}
      <div className="space-y-2">
        {isLoading ? (
          <div className="space-y-2">{[...Array(5)].map((_, i) => <div key={i} className="h-14 bg-secondary/30 rounded-xl animate-pulse" />)}</div>
        ) : isError ? (
          <div className="p-12 text-center border border-border rounded-xl bg-card"><AlertTriangle className="h-8 w-8 text-red-400 mx-auto mb-2" /><p className="text-sm text-muted-foreground">Failed to load webhooks</p></div>
        ) : webhooks.length === 0 ? (
          <div className="p-12 text-center border border-border rounded-xl bg-card"><Webhook className="h-8 w-8 text-muted-foreground mx-auto mb-2 opacity-40" /><p className="text-sm text-muted-foreground">No webhooks received</p></div>
        ) : webhooks.map((wh: any) => {
          const statusMap: Record<string, { icon: any; color: string }> = {
            PROCESSED: { icon: CheckCircle, color: 'text-emerald-500' },
            FAILED: { icon: XCircle, color: 'text-red-400' },
            PENDING: { icon: Clock, color: 'text-amber-400' },
            SKIPPED: { icon: RotateCcw, color: 'text-muted-foreground' },
          };
          const s = statusMap[wh.processingStatus] ?? statusMap.SKIPPED;
          const isOpen = expanded === wh.id;

          return (
            <div key={wh.id} className={cn('border border-border rounded-xl bg-card overflow-hidden transition-all', wh.processingStatus === 'FAILED' ? 'border-red-500/30' : '')}>
              <div className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-secondary/10" onClick={() => setExpanded(isOpen ? null : wh.id)}>
                <s.icon className={cn('h-4 w-4 shrink-0', s.color)} />
                <span className={cn('text-[10px] font-bold px-2 py-0.5 rounded border', EVENT_COLORS[wh.event] ?? 'bg-secondary text-muted-foreground border-border')}>{wh.event}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap text-[10px]">
                    {wh.paymentId && <code className="text-muted-foreground font-mono">{wh.paymentId}</code>}
                    {wh.orderId && <code className="text-muted-foreground font-mono">{wh.orderId}</code>}
                    <span className={cn('font-bold shrink-0', wh.signatureValid ? 'text-emerald-500' : 'text-red-400')}>
                      {wh.signatureValid ? '✓ Valid Signature' : '✗ Invalid Signature'}
                    </span>
                    <span className="text-muted-foreground ml-auto shrink-0">{new Date(wh.receivedAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false })}</span>
                  </div>
                  {wh.processingError && <p className="text-[10px] text-red-400 mt-0.5 truncate">{wh.processingError}</p>}
                </div>
                {wh.processingStatus === 'FAILED' && (
                  <button onClick={e => { e.stopPropagation(); reprocess(wh.id); }}
                    className="flex items-center gap-1 px-2.5 py-1.5 text-[10px] font-bold rounded-lg border border-amber-500/30 text-amber-400 bg-amber-500/5 hover:bg-amber-500/10 transition-all shrink-0">
                    <RotateCcw className="h-3 w-3" /><span>Reprocess</span>
                  </button>
                )}
                <ChevronDown className={cn('h-3.5 w-3.5 text-muted-foreground transition-transform shrink-0', isOpen ? 'rotate-180' : '')} />
              </div>
              {isOpen && (
                <div className="border-t border-border px-4 py-3 bg-secondary/10">
                  <div className="grid grid-cols-2 gap-3 mb-3 text-[10px]">
                    <div><span className="text-muted-foreground">Razorpay Event ID: </span><code className="text-foreground font-mono">{wh.razorpayEventId}</code></div>
                    <div><span className="text-muted-foreground">Retry Count: </span><strong className="text-foreground">{wh.retryCount}</strong></div>
                    {wh.processedAt && <div><span className="text-muted-foreground">Processed At: </span><span className="text-foreground">{new Date(wh.processedAt).toLocaleString('en-IN')}</span></div>}
                    {wh.tenantId && <div><span className="text-muted-foreground">Tenant ID: </span><code className="text-foreground font-mono">{wh.tenantId}</code></div>}
                  </div>
                  <div className="max-h-64 overflow-auto rounded-lg bg-background border border-border p-3">
                    <pre className="text-[10px] font-mono text-muted-foreground whitespace-pre-wrap">{JSON.stringify(wh.payload, null, 2)}</pre>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between px-4 py-3 border border-border rounded-xl bg-card">
          <span className="text-[11px] text-muted-foreground">Showing {(page-1)*20+1}–{Math.min(page*20,total)} of {total}</span>
          <div className="flex items-center gap-2">
            <button onClick={() => setPage(p => Math.max(1,p-1))} disabled={page===1} className="p-1.5 rounded-lg border border-border hover:bg-secondary disabled:opacity-40 transition-all"><ChevronLeft className="h-3.5 w-3.5" /></button>
            <span className="text-xs font-semibold">{page}/{totalPages}</span>
            <button onClick={() => setPage(p => Math.min(totalPages,p+1))} disabled={page===totalPages} className="p-1.5 rounded-lg border border-border hover:bg-secondary disabled:opacity-40 transition-all"><ChevronRight className="h-3.5 w-3.5" /></button>
          </div>
        </div>
      )}
    </div>
  );
}
