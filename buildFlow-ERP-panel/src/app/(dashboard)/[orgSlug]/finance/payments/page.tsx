'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { 
  Building, User, Calendar, CreditCard, Search, HelpCircle, DollarSign
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface PaymentItem {
  id: string;
  refCode: string;
  party: string;
  amount: number;
  dueDate: string;
  status: 'PAID' | 'PENDING' | 'PARTIAL' | 'OVERDUE';
}

export default function PaymentsPage() {
  const [payments, setPayments] = useState<PaymentItem[]>([
    { id: '1', refCode: 'PAY-00412', party: 'NSW Concrete Supplies', amount: 45000, dueDate: '2026-07-10', status: 'PAID' },
    { id: '2', refCode: 'PAY-00413', party: 'Ironwood Timber Ltd', amount: 22000, dueDate: '2026-07-25', status: 'PENDING' },
    { id: '3', refCode: 'PAY-00414', party: 'NSW Metalworks Pty', amount: 15000, dueDate: '2026-07-12', status: 'PARTIAL' },
    { id: '4', refCode: 'PAY-00415', party: 'Express Logistics Services', amount: 8500, dueDate: '2026-07-02', status: 'OVERDUE' }
  ]);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PAID' | 'PENDING' | 'PARTIAL' | 'OVERDUE'>('ALL');

  const filteredPayments = payments.filter(p => {
    const matchSearch = p.party.toLowerCase().includes(search.toLowerCase()) || p.refCode.toLowerCase().includes(search.toLowerCase());
    const matchFilter = statusFilter === 'ALL' || p.status === statusFilter;
    return matchSearch && matchFilter;
  });

  const getStatusColor = (status: PaymentItem['status']) => {
    switch(status) {
      case 'PAID': return 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20';
      case 'PENDING': return 'bg-blue-500/10 text-blue-600 border-blue-500/20';
      case 'PARTIAL': return 'bg-amber-500/10 text-amber-600 border-amber-500/20';
      case 'OVERDUE': return 'bg-red-500/10 text-red-600 border-red-500/20 animate-pulse';
    }
  };

  const totals = payments.reduce((acc, curr) => {
    acc[curr.status] += curr.amount;
    return acc;
  }, { PAID: 0, PENDING: 0, PARTIAL: 0, OVERDUE: 0 });

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Payments Board"
        description="Verify payments dispatch queues partitioned by Paid, Pending, Partial, and Overdue statuses."
      />

      {/* Metrics Board */}
      <div className="grid gap-4 grid-cols-2 md:grid-cols-4">
        {['PAID', 'PENDING', 'PARTIAL', 'OVERDUE'].map((stat) => (
          <div key={stat} className="p-4 rounded-xl border border-border bg-card shadow-sm text-left">
            <span className="text-[9px] font-black text-muted-foreground uppercase tracking-wider block">{stat} Total</span>
            <span className="text-sm font-black text-foreground block mt-1">{formatCurrency(totals[stat as keyof typeof totals])}</span>
          </div>
        ))}
      </div>

      {/* Search & Filters */}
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
          {['ALL', 'PAID', 'PENDING', 'PARTIAL', 'OVERDUE'].map((filterVal) => (
            <button 
              key={filterVal}
              onClick={() => setStatusFilter(filterVal as any)}
              className={cn(
                "px-3 py-1.5 rounded-lg border font-bold transition-all",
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

      {/* Payments Grid table */}
      <div className="overflow-hidden border border-border rounded-xl bg-card shadow-md">
        <table className="w-full border-collapse text-left text-xs text-foreground">
          <thead>
            <tr className="bg-secondary/40 border-b border-border font-semibold uppercase tracking-wider text-muted-foreground">
              <th className="p-4">Payment Reference</th>
              <th className="p-4">Remittance Payee</th>
              <th className="p-4 text-right">Payment Value</th>
              <th className="p-4">Due Date</th>
              <th className="p-4 text-center">Receipt status</th>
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
                <td className="p-4 text-right font-bold text-foreground">{formatCurrency(p.amount)}</td>
                <td className="p-4">{p.dueDate}</td>
                <td className="p-4 text-center">
                  <span className={cn("text-[9px] font-black px-2 py-0.5 rounded border uppercase", getStatusColor(p.status))}>{p.status}</span>
                </td>
                <td className="p-4 text-right">
                  {p.status !== 'PAID' && (
                    <button 
                      onClick={() => alert(`Remittance transaction dispatch initiated for payment: ${p.refCode}`)}
                      className="px-3 py-1 rounded bg-[#0F4C81] hover:bg-[#0C3B65] text-[10px] font-black text-white shadow-sm transition-all"
                    >
                      Remit Pay
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
