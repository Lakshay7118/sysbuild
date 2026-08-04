'use client';

import React, { useEffect, useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { authFetch } from '@/lib/auth-fetch';
import {
  ClipboardList, ShoppingCart, PackageCheck, Receipt, TrendingUp,
  Building, Truck, BarChart3, RefreshCw
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface ProcurementStats {
  pendingRequests: number;
  activePOs: number;
  pendingGrns: number;
  pendingBills: number;
  totalSpendThisMonth: number;
  vendorCount: number;
}

interface RecentPR {
  id: string;
  item: string;
  qty: string;
  project: string;
  requestedBy: string;
  status: string;
}

interface RecentPO {
  poNumber: string;
  vendor: string;
  material: string;
  amount: number;
  deliveryDate: string;
  status: string;
}

interface TopVendor {
  name: string;
  spend: number;
  pos: number;
  rank: 'L1' | 'L2' | 'L3';
}

export default function ProcurementDashboardPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [stats, setStats] = useState<ProcurementStats>({
    pendingRequests: 0,
    activePOs: 0,
    pendingGrns: 0,
    pendingBills: 0,
    totalSpendThisMonth: 0,
    vendorCount: 0,
  });
  const [recentPRs, setRecentPRs] = useState<RecentPR[]>([]);
  const [recentPOs, setRecentPOs] = useState<RecentPO[]>([]);
  const [topVendors, setTopVendors] = useState<TopVendor[]>([]);

  const fetchDashboardData = async () => {
    try {
      setIsLoading(true);
      const [dashboardRes, requestsRes, ordersRes, receiptsRes, billsRes, vendorsRes] = await Promise.all([
        authFetch('/api/procurement/dashboard'),
        authFetch('/api/procurement'),
        authFetch('/api/procurement/orders'),
        authFetch('/api/procurement/receipts'),
        authFetch('/api/procurement/bills'),
        authFetch('/api/procurement/vendors'),
      ]);

      const dashboardJson = dashboardRes.ok ? await dashboardRes.json() : {};
      const requestsJson = requestsRes.ok ? await requestsRes.json() : [];
      const ordersJson = ordersRes.ok ? await ordersRes.json() : [];
      const receiptsJson = receiptsRes.ok ? await receiptsRes.json() : [];
      const billsJson = billsRes.ok ? await billsRes.json() : [];
      const vendorsJson = vendorsRes.ok ? await vendorsRes.json() : [];

      const dashboardData = dashboardJson?.data || dashboardJson || {};
      const requests = Array.isArray(requestsJson) ? requestsJson : (requestsJson?.data || []);
      const orders = Array.isArray(ordersJson) ? ordersJson : (ordersJson?.data || []);
      const receipts = Array.isArray(receiptsJson) ? receiptsJson : (receiptsJson?.data || []);
      const bills = Array.isArray(billsJson) ? billsJson : (billsJson?.data || []);
      const vendors = Array.isArray(vendorsJson) ? vendorsJson : (vendorsJson?.data || []);

      const now = new Date();
      const currentMonth = now.getMonth();
      const currentYear = now.getFullYear();
      const paidThisMonth = bills.filter((bill: any) => {
        if (bill.status !== 'PAID') return false;
        const paidAt = bill.paidAt ? new Date(bill.paidAt) : null;
        return paidAt && paidAt.getMonth() === currentMonth && paidAt.getFullYear() === currentYear;
      });

      setStats({
        pendingRequests: Number(dashboardData.pendingRequests) || requests.filter((r: any) => ['PENDING', 'PENDING_APPROVAL'].includes(r.status)).length,
        activePOs: Number(dashboardData.activePOs) || orders.filter((po: any) => ['SENT', 'SHIPPED', 'CONFIRMED', 'PARTIALLY_RECEIVED'].includes(po.status)).length,
        pendingGrns: receipts.filter((receipt: any) => ['PENDING', 'INSPECTED'].includes(receipt.status)).length,
        pendingBills: Number(dashboardData.pendingBills) || bills.filter((bill: any) => bill.status === 'PENDING').length,
        totalSpendThisMonth: paidThisMonth.reduce((sum: number, bill: any) => sum + Number(bill.totalAmount || bill.amount || 0), 0),
        vendorCount: Number(dashboardData.vendorCount) || vendors.length,
      });

      setRecentPRs(requests.slice(0, 5).map((request: any) => ({
        id: request.id,
        item: request.itemName || request.item?.name || '',
        qty: `${Number(request.quantity) || 0} ${request.unit || ''}`.trim(),
        project: request.project?.name || '',
        requestedBy: request.requestedBy?.name || request.requestedBy?.email || '',
        status: request.status || 'PENDING',
      })));

      setRecentPOs(orders.slice(0, 5).map((po: any) => {
        const firstItem = Array.isArray(po.items) ? po.items[0] : null;
        return {
          poNumber: po.poNumber || '',
          vendor: po.vendor?.name || '',
          material: firstItem?.material || firstItem?.description || po.notes || '',
          amount: Number(po.totalAmount) || 0,
          deliveryDate: po.issueDate ? new Date(po.issueDate).toISOString().slice(0, 10) : '',
          status: po.status || 'SENT',
        };
      }));

      const vendorSpend = new Map<string, { spend: number; pos: number }>();
      orders.forEach((po: any) => {
        const vendorName = po.vendor?.name;
        if (!vendorName) return;
        const current = vendorSpend.get(vendorName) || { spend: 0, pos: 0 };
        vendorSpend.set(vendorName, {
          spend: current.spend + Number(po.totalAmount || 0),
          pos: current.pos + 1,
        });
      });

      const ranks: TopVendor['rank'][] = ['L1', 'L2', 'L3'];
      setTopVendors(Array.from(vendorSpend.entries())
        .sort((a, b) => b[1].spend - a[1].spend)
        .slice(0, 3)
        .map(([name, value], index) => ({ name, spend: value.spend, pos: value.pos, rank: ranks[index] })));
    } catch (err) {
      console.error('Failed to fetch procurement dashboard:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const kpis = [
    { label: 'Pending PR Approvals', value: stats.pendingRequests, icon: ClipboardList, color: 'text-amber-500', bg: 'bg-amber-500/10', border: 'border-amber-500/20', isText: false },
    { label: 'Active Purchase Orders', value: stats.activePOs, icon: ShoppingCart, color: 'text-blue-500', bg: 'bg-blue-500/10', border: 'border-blue-500/20', isText: false },
    { label: 'GRNs Pending Inspection', value: stats.pendingGrns, icon: PackageCheck, color: 'text-purple-500', bg: 'bg-purple-500/10', border: 'border-purple-500/20', isText: false },
    { label: 'Vendor Bills Pending', value: stats.pendingBills, icon: Receipt, color: 'text-red-500', bg: 'bg-red-500/10', border: 'border-red-500/20', isText: false },
    { label: 'Total Spend This Month', value: formatCurrency(stats.totalSpendThisMonth), icon: TrendingUp, color: 'text-emerald-500', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', isText: true },
    { label: 'Registered Vendors', value: stats.vendorCount, icon: Building, color: 'text-indigo-500', bg: 'bg-indigo-500/10', border: 'border-indigo-500/20', isText: false },
  ];

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Procurement Dashboard"
        description="Real-time overview of purchase requests, orders, goods receipts, vendor bills, and spend across all projects."
        actions={
          <button
            onClick={fetchDashboardData}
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
            {recentPRs.length === 0 && (
              <div className="py-8 text-center text-xs font-semibold text-muted-foreground">
                No purchase requests found.
              </div>
            )}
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
            {recentPOs.length === 0 && (
              <div className="py-8 text-center text-xs font-semibold text-muted-foreground">
                No purchase orders found.
              </div>
            )}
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
            const pct = maxSpend > 0 ? Math.round((v.spend / maxSpend) * 100) : 0;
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
          {topVendors.length === 0 && (
            <div className="py-6 text-center text-xs font-semibold text-muted-foreground">
              No vendor spend yet.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
