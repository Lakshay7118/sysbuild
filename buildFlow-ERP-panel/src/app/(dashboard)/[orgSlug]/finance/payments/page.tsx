'use client';

import React, { useEffect, useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { CreditCard, Search, RefreshCw, ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import { cn } from '@/lib/utils';

interface PaymentItem {
  id: string;
  sourceId: string;
  refCode: string;
  party: string;
  amount: number;
  dueDate: string;
  status: 'PAID' | 'PENDING' | 'PARTIAL' | 'OVERDUE' | 'APPROVED';
  direction: 'IN' | 'OUT';
  source: 'CLIENT_INVOICE' | 'VENDOR_BILL';
}

const unwrapList = (json: any) => Array.isArray(json) ? json : (json?.data || []);

export default function PaymentsPage() {
  const [payments, setPayments] = useState<PaymentItem[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | PaymentItem['status']>('ALL');
  const [isLoading, setIsLoading] = useState(false);

  const fetchPayments = async () => {
    try {
      setIsLoading(true);
      const [invoiceRes, billRes] = await Promise.all([
        fetch('/api/finance/invoices'),
        fetch('/api/procurement/bills'),
      ]);

      const invoiceJson = invoiceRes.ok ? await invoiceRes.json() : [];
      const billJson = billRes.ok ? await billRes.json() : [];
      const now = new Date();

      const invoicePayments: PaymentItem[] = unwrapList(invoiceJson).map((invoice: any) => {
        const total = Number(invoice.totalAmount) || 0;
        const paid = Number(invoice.paidAmount) || 0;
        const remaining = Math.max(0, total - paid);
        const dueDate = invoice.dueDate ? new Date(invoice.dueDate) : null;
        const status = invoice.status === 'PAID'
          ? 'PAID'
          : paid > 0
            ? 'PARTIAL'
            : dueDate && dueDate < now
              ? 'OVERDUE'
              : 'PENDING';
        return {
          id: `invoice_${invoice.id}`,
          sourceId: invoice.id,
          refCode: invoice.invoiceNumber || '',
          party: invoice.customer?.name || invoice.project?.clientName || invoice.title || '',
          amount: status === 'PAID' ? paid : remaining,
          dueDate: invoice.dueDate ? new Date(invoice.dueDate).toISOString().slice(0, 10) : '',
          status,
          direction: 'IN',
          source: 'CLIENT_INVOICE',
        };
      });

      const vendorPayments: PaymentItem[] = unwrapList(billJson).map((bill: any) => {
        const dueDate = bill.dueDate ? new Date(bill.dueDate) : null;
        const baseStatus = bill.status || 'PENDING';
        const status = baseStatus === 'PAID'
          ? 'PAID'
          : baseStatus === 'APPROVED'
            ? 'APPROVED'
            : dueDate && dueDate < now
              ? 'OVERDUE'
              : 'PENDING';
        return {
          id: `bill_${bill.id}`,
          sourceId: bill.id,
          refCode: bill.billNumber || '',
          party: bill.vendor?.name || bill.vendorName || '',
          amount: Number(bill.totalAmount || bill.amount) || 0,
          dueDate: bill.dueDate ? new Date(bill.dueDate).toISOString().slice(0, 10) : '',
          status,
          direction: 'OUT',
          source: 'VENDOR_BILL',
        };
      });

      setPayments([...invoicePayments, ...vendorPayments].sort((a, b) => a.dueDate.localeCompare(b.dueDate)));
    } catch (err) {
      console.error('Failed to load payments:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPayments();
  }, []);

  const filteredPayments = payments.filter(p => {
    const matchSearch = p.party.toLowerCase().includes(search.toLowerCase()) || p.refCode.toLowerCase().includes(search.toLowerCase());
    const matchFilter = statusFilter === 'ALL' || p.status === statusFilter;
    return matchSearch && matchFilter;
  });

  const getStatusColor = (status: PaymentItem['status']) => {
    switch(status) {
      case 'PAID': return 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20';
      case 'PENDING': return 'bg-blue-500/10 text-blue-600 border-blue-500/20';
      case 'PARTIAL':
      case 'APPROVED': return 'bg-amber-500/10 text-amber-600 border-amber-500/20';
      case 'OVERDUE': return 'bg-red-500/10 text-red-600 border-red-500/20';
    }
  };

  const receivePayment = async (payment: PaymentItem) => {
    await fetch(`/api/finance/invoices/${payment.sourceId}/payments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        amount: payment.amount,
        paymentDate: new Date().toISOString(),
        method: 'BANK_TRANSFER',
        reference: `RCPT-${payment.refCode}`,
      }),
    });
    fetchPayments();
  };

  const releaseVendorPayment = async (payment: PaymentItem) => {
    if (payment.status === 'PENDING' || payment.status === 'OVERDUE') {
      await fetch(`/api/procurement/bills/${payment.sourceId}/approve`, { method: 'PATCH' });
    } else if (payment.status === 'APPROVED') {
      await fetch(`/api/procurement/bills/${payment.sourceId}/pay`, { method: 'PATCH' });
    }
    fetchPayments();
  };

  const totals = payments.reduce((acc, curr) => {
    if (curr.direction === 'IN') acc.inbound += curr.status === 'PAID' ? 0 : curr.amount;
    if (curr.direction === 'OUT') acc.outbound += curr.status === 'PAID' ? 0 : curr.amount;
    if (curr.status === 'OVERDUE') acc.overdue += curr.amount;
    if (curr.status === 'PAID') acc.paid += curr.amount;
    return acc;
  }, { inbound: 0, outbound: 0, overdue: 0, paid: 0 });

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Payments Board"
        description="Track incoming client collections and outgoing vendor bill payments from live finance/procurement records."
        actions={
          <button onClick={fetchPayments} className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg border border-border bg-card hover:bg-secondary text-muted-foreground hover:text-foreground transition-all shadow-xs">
            <RefreshCw className={cn('h-3.5 w-3.5', isLoading && 'animate-spin')} />
            <span>Sync</span>
          </button>
        }
      />

      <div className="grid gap-4 grid-cols-2 md:grid-cols-4">
        {[
          ['Receivable Queue', totals.inbound, 'text-emerald-600'],
          ['Payable Queue', totals.outbound, 'text-red-600'],
          ['Overdue Exposure', totals.overdue, 'text-amber-600'],
          ['Closed Payments', totals.paid, 'text-blue-600'],
        ].map(([label, amount, color]) => (
          <div key={String(label)} className="p-4 rounded-xl border border-border bg-card shadow-sm text-left">
            <span className="text-[9px] font-black text-muted-foreground uppercase tracking-wider block">{label}</span>
            <span className={cn('text-sm font-black block mt-1', color)}>{formatCurrency(Number(amount))}</span>
          </div>
        ))}
      </div>

      <div className="flex flex-col md:flex-row items-center justify-between gap-4 p-4 rounded-xl border border-border bg-card/65 text-xs">
        <div className="relative w-full md:max-w-xs">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search payments..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-border rounded-lg bg-background focus:outline-none"
          />
        </div>

        <div className="flex gap-2 w-full md:w-auto overflow-x-auto">
          {['ALL', 'PAID', 'PENDING', 'PARTIAL', 'APPROVED', 'OVERDUE'].map((filterVal) => (
            <button
              key={filterVal}
              onClick={() => setStatusFilter(filterVal as any)}
              className={cn(
                'px-3 py-1.5 rounded-lg border font-bold transition-all',
                statusFilter === filterVal
                  ? 'bg-primary text-white border-primary shadow-sm'
                  : 'bg-background hover:bg-secondary text-muted-foreground'
              )}
            >
              {filterVal}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden border border-border rounded-xl bg-card shadow-md">
        <table className="w-full border-collapse text-left text-xs text-foreground">
          <thead>
            <tr className="bg-secondary/40 border-b border-border font-semibold uppercase tracking-wider text-muted-foreground">
              <th className="p-4">Reference</th>
              <th className="p-4">Party</th>
              <th className="p-4">Direction</th>
              <th className="p-4 text-right">Value</th>
              <th className="p-4">Due Date</th>
              <th className="p-4 text-center">Status</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filteredPayments.map((p) => (
              <tr key={p.id} className="hover:bg-secondary/15 transition-all">
                <td className="p-4 font-bold text-foreground">
                  <div className="flex items-center gap-2">
                    <CreditCard className="h-4 w-4 text-primary shrink-0" />
                    <span>{p.refCode}</span>
                  </div>
                </td>
                <td className="p-4 font-semibold text-foreground">{p.party}</td>
                <td className="p-4">
                  <span className={cn('inline-flex items-center gap-1 text-[9px] font-black px-2 py-0.5 rounded border uppercase',
                    p.direction === 'IN' ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' : 'bg-red-500/10 text-red-600 border-red-500/20'
                  )}>
                    {p.direction === 'IN' ? <ArrowDownLeft className="h-3 w-3" /> : <ArrowUpRight className="h-3 w-3" />}
                    {p.direction === 'IN' ? 'Incoming' : 'Outgoing'}
                  </span>
                </td>
                <td className="p-4 text-right font-bold text-foreground">{formatCurrency(p.amount)}</td>
                <td className="p-4">{p.dueDate}</td>
                <td className="p-4 text-center">
                  <span className={cn('text-[9px] font-black px-2 py-0.5 rounded border uppercase', getStatusColor(p.status))}>{p.status}</span>
                </td>
                <td className="p-4 text-right">
                  {p.status !== 'PAID' && p.source === 'CLIENT_INVOICE' && (
                    <button onClick={() => receivePayment(p)} className="px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-[10px] font-black text-white shadow-sm transition-all">
                      Receive
                    </button>
                  )}
                  {p.status !== 'PAID' && p.source === 'VENDOR_BILL' && (
                    <button onClick={() => releaseVendorPayment(p)} className="px-3 py-1 rounded bg-[#0F4C81] hover:bg-[#0C3B65] text-[10px] font-black text-white shadow-sm transition-all">
                      {p.status === 'APPROVED' ? 'Pay' : 'Approve'}
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {filteredPayments.length === 0 && (
              <tr>
                <td colSpan={7} className="p-8 text-center text-muted-foreground font-semibold">
                  No payment records found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
