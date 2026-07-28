'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import {
  ClipboardList, ShoppingCart, PackageCheck, Receipt, TrendingUp,
  Building, Truck, BarChart3, RefreshCw
} from 'lucide-react';
import { cn } from '@/lib/utils';

const kpis = [
  { label: 'Pending PR Approvals', value: 4, icon: ClipboardList, color: 'text-amber-500', bg: 'bg-amber-500/10', border: 'border-amber-500/20', isText: false },
  { label: 'Active Purchase Orders', value: 7, icon: ShoppingCart, color: 'text-blue-500', bg: 'bg-blue-500/10', border: 'border-blue-500/20', isText: false },
  { label: 'GRNs Pending Inspection', value: 2, icon: PackageCheck, color: 'text-purple-500', bg: 'bg-purple-500/10', border: 'border-purple-500/20', isText: false },
  { label: 'Vendor Bills Pending', value: 3, icon: Receipt, color: 'text-red-500', bg: 'bg-red-500/10', border: 'border-red-500/20', isText: false },
  { label: 'Total Spend This Month', value: formatCurrency(144000), icon: TrendingUp, color: 'text-emerald-500', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', isText: true },
  { label: 'Registered Vendors', value: 12, icon: Building, color: 'text-indigo-500', bg: 'bg-indigo-500/10', border: 'border-indigo-500/20', isText: false },
];

const recentPRs = [
  { id: 'PR-2026-041', item: 'Deformed Rebar 16mm', qty: '85 Tons', project: 'Metro Tower', requestedBy: 'Sarah Connor', status: 'PENDING' },
  { id: 'PR-2026-040', item: 'Portland Cement 50kg', qty: '2000 Bags', project: 'Metro Tower', requestedBy: 'Dave Miller', status: 'APPROVED' },
  { id: 'PR-2026-039', item: 'Structural Steel Columns', qty: '24 Pcs', project: 'Vanguard Office', requestedBy: 'John Oakridge', status: 'PENDING' },
];

const recentPOs = [
  { poNumber: 'PO-20260728-001', vendor: 'Apex Concrete Ltd', material: 'Ready-mix Concrete G40', amount: 27000, deliveryDate: '2026-07-30', status: 'SHIPPED' },
  { poNumber: 'PO-20260728-002', vendor: 'Sydney Steel Supplies', material: 'Rebar 16mm', amount: 102000, deliveryDate: '2026-08-04', status: 'SENT' },
  { poNumber: 'PO-20260722-003', vendor: 'Vanguard Timber Mills', material: 'Formwork Plywood 18mm', amount: 18500, deliveryDate: '2026-07-25', status: 'DELIVERED' },
];

const topVendors = [
  { name: 'Sydney Steel Supplies', spend: 102000, pos: 2, rank: 'L1' },
  { name: 'Apex Concrete Ltd', spend: 85000, pos: 4, rank: 'L2' },
  { name: 'Vanguard Timber Mills', spend: 41500, pos: 3, rank: 'L3' },
];

export default function ProcurementDashboardPage() {
  const [isLoading, setIsLoading] = useState(false);

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Procurement Dashboard"
        description="Real-time overview of purchase requests, orders, goods receipts, vendor bills, and spend across all projects."
        actions={
          <button
            onClick={() => setIsLoading(true)}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg border border-border bg-card hover:bg-secondary text-muted-foreground hover:text-foreground transition-all shadow-xs cursor-pointer"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', isLoading && 'animate-spin')} />
            <span>Refresh</span>
          </button>
        }
      />

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className={cn('p-4 rounded-xl border bg-card shadow-sm flex items-center gap-4 hover:shadow-md transition-all', kpi.border)}
            >
              <div className={cn('h-10 w-10 rounded-lg flex items-center justify-center shrink-0', kpi.bg)}>
                <Icon className={cn('h-5 w-5', kpi.color)} />
              </div>
              <div>
                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">{kpi.label}</p>
                <p className={cn('text-xl font-black mt-0.5', kpi.color)}>
                  {kpi.isText ? kpi.value : typeof kpi.value === 'number' ? kpi.value.toLocaleString() : kpi.value}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Pending PRs Table */}
        <div className="p-5 rounded-xl border border-border bg-card shadow-sm space-y-3">
          <div className="flex items-center justify-between border-b border-border pb-2.5">
            <h4 className="text-xs font-black text-foreground uppercase tracking-wide flex items-center gap-1.5">
              <ClipboardList className="h-4 w-4 text-amber-500" /> PRs Awaiting Approval
            </h4>
            <span className="text-[10px] font-bold text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
              {recentPRs.filter(r => r.status === 'PENDING').length} Pending
            </span>
          </div>
          <div className="divide-y divide-border text-xs">
            {recentPRs.map((pr) => (
              <div key={pr.id} className="py-3 flex items-center justify-between hover:bg-secondary/10 px-1 rounded transition-all">
                <div className="space-y-0.5">
                  <span className="font-bold text-foreground block">{pr.item}</span>
                  <span className="text-[10px] text-muted-foreground">{pr.id} · {pr.qty} · {pr.project}</span>
                  <span className="text-[10px] text-muted-foreground">By: {pr.requestedBy}</span>
                </div>
                <span className={cn(
                  'text-[9px] font-black px-2 py-0.5 rounded border uppercase shrink-0',
                  pr.status === 'APPROVED'
                    ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
                    : 'bg-amber-500/10 text-amber-600 border-amber-500/20'
                )}>{pr.status}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Recent POs Table */}
        <div className="p-5 rounded-xl border border-border bg-card shadow-sm space-y-3">
          <div className="flex items-center justify-between border-b border-border pb-2.5">
            <h4 className="text-xs font-black text-foreground uppercase tracking-wide flex items-center gap-1.5">
              <ShoppingCart className="h-4 w-4 text-blue-500" /> Recent Purchase Orders
            </h4>
          </div>
          <div className="divide-y divide-border text-xs">
            {recentPOs.map((po) => (
              <div key={po.poNumber} className="py-3 flex items-center justify-between hover:bg-secondary/10 px-1 rounded transition-all">
                <div className="space-y-0.5">
                  <span className="font-bold text-foreground block">{po.material}</span>
                  <span className="text-[10px] text-muted-foreground">{po.poNumber} · {po.vendor}</span>
                  <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                    <Truck className="h-3 w-3" /> Due: {po.deliveryDate}
                  </span>
                </div>
                <div className="text-right shrink-0 space-y-1">
                  <span className="font-black text-foreground block">{formatCurrency(po.amount)}</span>
                  <span className={cn(
                    'text-[9px] font-black px-2 py-0.5 rounded border uppercase',
                    po.status === 'DELIVERED' ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' :
                    po.status === 'SHIPPED' ? 'bg-amber-500/10 text-amber-600 border-amber-500/20' :
                    'bg-blue-500/10 text-blue-600 border-blue-500/20'
                  )}>{po.status}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Top Vendors by Spend */}
      <div className="p-5 rounded-xl border border-border bg-card shadow-sm space-y-4">
        <h4 className="text-xs font-black text-foreground uppercase tracking-wide flex items-center gap-1.5 border-b border-border pb-2.5">
          <BarChart3 className="h-4 w-4 text-indigo-500" /> Top Vendors by Spend (This Month)
        </h4>
        <div className="space-y-4">
          {topVendors.map((v, i) => {
            const maxSpend = Math.max(...topVendors.map(x => x.spend));
            const pct = Math.round((v.spend / maxSpend) * 100);
            const rankColors = ['bg-amber-400/20 text-amber-600', 'bg-slate-300/30 text-slate-500', 'bg-orange-300/20 text-orange-600'];
            return (
              <div key={v.name} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-foreground flex items-center gap-2">
                    <span className={cn('text-[10px] font-black px-1.5 py-0.5 rounded border border-current/20', rankColors[i])}>
                      {v.rank}
                    </span>
                    {v.name}
                  </span>
                  <div className="flex items-center gap-3 text-right">
                    <span className="text-[10px] text-muted-foreground">{v.pos} POs</span>
                    <span className="font-black text-foreground">{formatCurrency(v.spend)}</span>
                  </div>
                </div>
                <div className="h-2 w-full rounded-full bg-secondary/40 overflow-hidden">
                  <div
                    className="h-2 rounded-full bg-[#0F4C81] transition-all duration-700"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
