'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import {
  TrendingUp,
  DollarSign,
  Building,
  Inbox,
  ArrowUpRight,
  CreditCard,
  AlertTriangle,
  FileText,
  RefreshCw,
  type LucideIcon,
} from 'lucide-react';
import Link from 'next/link';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

const PLAN_COLORS = ['#2563eb', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444', '#14b8a6'];

type RevenueTrend = {
  month: string;
  revenue: number;
};

type SubscriptionDistribution = {
  name: string;
  slug: string;
  value: number;
};

type BillingDashboardStats = {
  activeCompanies: number;
  suspendedCompanies: number;
  totalCompanies: number;
  trialCompanies: number;
  expiredTrials: number;
  totalRevenue: number;
  monthlyRevenue: number;
  mrr: number;
  arr: number;
  failedPayments: number;
  pendingPayments: number;
  paidInvoices: number;
  subscriptionPaymentsTotal: number;
  subscriptionPaymentsProvisioned: number;
  checkoutConversionRate: number;
  revenueTrends: RevenueTrend[];
  subscriptionDistribution: SubscriptionDistribution[];
};

type StatCardProps = {
  label: string;
  value: React.ReactNode;
  subtext: React.ReactNode;
  icon: LucideIcon;
  tone?: 'primary' | 'emerald' | 'amber' | 'red' | 'violet';
  href?: string;
};

async function fetchBilling(path: string) {
  const res = await fetch(`/api/super-admin/billing${path}`, { headers: { 'Content-Type': 'application/json' } });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message || 'Failed to load billing dashboard');
  return data.data as BillingDashboardStats;
}

function StatCard({ label, value, subtext, icon: Icon, tone = 'primary', href }: StatCardProps) {
  const tones: Record<string, string> = {
    primary: 'bg-primary/10 text-primary',
    emerald: 'bg-emerald-500/10 text-emerald-500',
    amber: 'bg-amber-500/10 text-amber-500',
    red: 'bg-red-500/10 text-red-500',
    violet: 'bg-violet-500/10 text-violet-500',
  };

  const body = (
    <div className="relative overflow-hidden rounded-xl border border-border bg-card p-6 shadow-md transition-all hover:-translate-y-1 hover:border-primary/20">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-semibold uppercase text-muted-foreground">{label}</span>
        <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${tones[tone] || tones.primary}`}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <div className="mt-4">
        <h3 className="text-2xl font-black tracking-tight text-foreground">{value}</h3>
        <p className="mt-1 text-[11px] text-muted-foreground">{subtext}</p>
      </div>
    </div>
  );

  return href ? <Link href={href}>{body}</Link> : body;
}

export default function AdminDashboard() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const { data: stats, isLoading, isError, refetch } = useQuery({
    queryKey: ['billing-dashboard-stats'],
    queryFn: () => fetchBilling('/stats'),
    refetchInterval: 30000,
  });

  const revenueTrends: RevenueTrend[] = stats?.revenueTrends ?? [];
  const distribution = useMemo(
    () => (stats?.subscriptionDistribution ?? []).map((item, index) => ({
      ...item,
      color: PLAN_COLORS[index % PLAN_COLORS.length],
    })),
    [stats?.subscriptionDistribution]
  );
  const hasRevenueData = revenueTrends.some((item) => Number(item.revenue) > 0);
  const hasDistributionData = distribution.some((item) => Number(item.value) > 0);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <PageHeader title="SaaS Platform Executive Panel" description="Loading live billing analytics..." />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, index) => <div key={index} className="h-44 animate-pulse rounded-xl bg-secondary/40" />)}
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          <div className="h-96 animate-pulse rounded-xl bg-secondary/40 md:col-span-2" />
          <div className="h-96 animate-pulse rounded-xl bg-secondary/40" />
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="space-y-6">
        <PageHeader title="SaaS Platform Executive Panel" description="Live billing analytics could not be loaded." />
        <div className="rounded-xl border border-red-500/30 bg-red-500/5 p-6 text-sm text-red-500">
          <div className="flex items-center gap-2 font-bold">
            <AlertTriangle className="h-4 w-4" />
            Dashboard data failed to load.
          </div>
          <button onClick={() => refetch()} className="mt-3 rounded-lg border border-red-500/30 px-3 py-2 text-xs font-bold">
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 text-left">
      <div className="flex items-start justify-between gap-4">
        <PageHeader
          title="SaaS Platform Executive Panel"
          description="Live billing, tenant conversion, and subscription health from real payment records."
        />
        <button onClick={() => refetch()} className="mt-2 rounded-lg border border-border bg-card p-2 hover:bg-secondary">
          <RefreshCw className="h-4 w-4 text-muted-foreground" />
        </button>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Monthly Rec. Revenue"
          value={formatCurrency(Number(stats?.mrr || 0))}
          subtext={`Active ARR: ${formatCurrency(Number(stats?.arr || 0))}`}
          icon={DollarSign}
          tone="emerald"
          href="/admin/payments/active-subscriptions"
        />
        <StatCard
          label="Active Companies"
          value={`${stats?.activeCompanies ?? 0} / ${stats?.totalCompanies ?? 0}`}
          subtext={`Suspended accounts: ${stats?.suspendedCompanies ?? 0}`}
          icon={Building}
          tone="primary"
          href="/admin/companies"
        />
        <StatCard
          label="Pending Payments"
          value={stats?.pendingPayments ?? 0}
          subtext="Checkout orders not completed yet"
          icon={Inbox}
          tone="amber"
          href="/admin/payments/pending-payments"
        />
        <StatCard
          label="Checkout Conversion"
          value={`${stats?.checkoutConversionRate ?? 0}%`}
          subtext={`${stats?.subscriptionPaymentsProvisioned ?? 0} paid of ${stats?.subscriptionPaymentsTotal ?? 0} checkout orders`}
          icon={TrendingUp}
          tone="violet"
          href="/admin/payments/transactions"
        />
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="This Month Revenue"
          value={formatCurrency(Number(stats?.monthlyRevenue || 0))}
          subtext={`Lifetime revenue: ${formatCurrency(Number(stats?.totalRevenue || 0))}`}
          icon={CreditCard}
          tone="emerald"
          href="/admin/payments/transactions"
        />
        <StatCard
          label="Paid Invoices"
          value={stats?.paidInvoices ?? 0}
          subtext="Generated from successful subscriptions"
          icon={FileText}
          tone="primary"
          href="/admin/payments/invoices"
        />
        <StatCard
          label="Failed Payments"
          value={stats?.failedPayments ?? 0}
          subtext="Requires payment follow-up"
          icon={AlertTriangle}
          tone="red"
          href="/admin/payments/failed-payments"
        />
        <StatCard
          label="Trial Companies"
          value={stats?.trialCompanies ?? 0}
          subtext={`${stats?.expiredTrials ?? 0} expired trials`}
          icon={Building}
          tone="amber"
          href="/admin/payments/trial-companies"
        />
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <div className="flex h-96 flex-col rounded-xl border border-border bg-card p-6 shadow-md md:col-span-2">
          <div className="mb-4 flex items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-foreground">Revenue Trend</h3>
              <p className="text-xs text-muted-foreground">Successful payment revenue over the last 6 months</p>
            </div>
            <Link href="/admin/payments/transactions" className="flex items-center gap-1 text-[11px] font-bold text-primary">
              View transactions <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="min-h-0 flex-1 text-xs">
            {mounted && hasRevenueData ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={revenueTrends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="month" stroke="#64748B" />
                  <YAxis stroke="#64748B" tickFormatter={(val) => formatCurrency(Number(val)).replace('.00', '')} width={90} />
                  <Tooltip
                    contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: 8 }}
                    formatter={(val: any) => [formatCurrency(Number(val) || 0), 'Revenue']}
                  />
                  <Bar dataKey="revenue" fill="#2563eb" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center rounded-lg border border-dashed border-border text-xs font-semibold text-muted-foreground">
                No successful payment revenue yet.
              </div>
            )}
          </div>
        </div>

        <div className="flex h-96 flex-col rounded-xl border border-border bg-card p-6 shadow-md">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-foreground">Active Subscriptions</h3>
            <p className="text-xs text-muted-foreground">Distribution by live tenant plan</p>
          </div>
          <div className="relative min-h-0 flex-1 text-xs">
            {mounted && hasDistributionData ? (
              <>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={distribution} cx="50%" cy="45%" innerRadius={58} outerRadius={82} paddingAngle={4} dataKey="value">
                      {distribution.map((entry) => <Cell key={entry.slug} fill={entry.color} />)}
                    </Pie>
                    <Tooltip
                      contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: 8 }}
                      formatter={(val: any) => [val, 'Subscriptions']}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute bottom-0 grid w-full grid-cols-1 gap-1">
                  {distribution.map((plan) => (
                    <div key={plan.slug} className="flex items-center justify-between gap-2 text-[10px]">
                      <span className="flex items-center gap-1 font-semibold text-muted-foreground">
                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: plan.color }} />
                        {plan.name}
                      </span>
                      <span className="font-bold text-foreground">{plan.value}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="flex h-full items-center justify-center rounded-lg border border-dashed border-border text-center text-xs font-semibold text-muted-foreground">
                No active paid subscriptions yet.
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-6 shadow-md sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <CreditCard className="h-5 w-5" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-foreground">Payment Operations Console</h4>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              Review pending payments, paid invoices, failed attempts, webhook status, refunds, and plan catalog from one place.
            </p>
          </div>
        </div>
        <Link
          href="/admin/payments/active-subscriptions"
          className="flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-bold text-primary-foreground shadow-md shadow-primary/10 transition-all hover:bg-primary/95"
        >
          <span>Open Payments</span>
          <ArrowUpRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}
