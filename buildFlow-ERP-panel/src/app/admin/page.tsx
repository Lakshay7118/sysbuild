'use client';

import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import {
  TrendingUp,
  DollarSign,
  Building,
  Mail,
  CheckCircle,
  Inbox,
  ArrowUpRight,
  ShieldCheck,
  UserCheck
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
  Cell
} from 'recharts';

export default function AdminDashboard() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Fetch enquiries
  const { data: enquiries = [] } = useQuery<any[]>({
    queryKey: ['enquiries'],
    queryFn: async () => {
      const res = await fetch('/api/enquiries');
      if (!res.ok) throw new Error('Failed to load enquiries');
      const data = await res.json();
      return data.data;
    }
  });

  // Fetch companies
  const { data: companies = [] } = useQuery<any[]>({
    queryKey: ['companies'],
    queryFn: async () => {
      const res = await fetch('/api/companies');
      if (!res.ok) throw new Error('Failed to load companies');
      const data = await res.json();
      return data.data;
    }
  });

  // Calculations
  const activeCompanies = companies.filter((c) => c.status === 'ACTIVE');
  
  // Calculate MRR based on active tenant tiers
  const mrr = activeCompanies.reduce((sum, c) => {
    if (c.plan === 'ENTERPRISE') return sum + 2999;
    if (c.plan === 'PRO') return sum + 1499;
    return sum + 499; // Basic
  }, 0);

  const pendingEnquiriesCount = enquiries.filter((e) => e.status === 'PENDING' || e.status === 'PAID').length;
  const approvedConversions = enquiries.filter((e) => e.status === 'APPROVED').length;
  const conversionRate = enquiries.length > 0 ? Math.round((approvedConversions / enquiries.length) * 100) : 0;

  // Chart Data
  const planData = [
    { name: 'Enterprise', value: companies.filter(c => c.plan === 'ENTERPRISE' && c.status === 'ACTIVE').length, color: '#5B6CFF' },
    { name: 'Pro', value: companies.filter(c => c.plan === 'PRO' && c.status === 'ACTIVE').length, color: '#2FBF71' },
    { name: 'Basic', value: companies.filter(c => c.plan === 'BASIC' && c.status === 'ACTIVE').length, color: '#E5A93E' },
  ];

  const mrrTrends = [
    { month: 'Jan', MRR: 1500 },
    { month: 'Feb', MRR: 2000 },
    { month: 'Mar', MRR: 3500 },
    { month: 'Apr', MRR: 3900 },
    { month: 'May', MRR: 4400 },
    { month: 'Jun', MRR: mrr || 4498 },
  ];

  return (
    <div className="space-y-8 text-left">
      <PageHeader
        title="SaaS Platform Executive Panel"
        description="Unified analytics, tenant conversion pipelines, and Monthly Recurring Revenue (MRR) summaries."
      />

      {/* Stats Widgets */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {/* MRR */}
        <div className="relative group overflow-hidden rounded-xl border border-border bg-card p-6 shadow-md transition-all hover:-translate-y-1 hover:border-primary/20">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Monthly Rec. Revenue</span>
            <div className="h-8 w-8 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
              <DollarSign className="h-4.5 w-4.5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold tracking-tight">{formatCurrency(mrr)}</h3>
            <p className="text-[11px] text-muted-foreground mt-1">
              Active ARR: <span className="font-semibold text-emerald-500">{formatCurrency(mrr * 12)}</span>
            </p>
          </div>
        </div>

        {/* Active Tenants */}
        <div className="relative group overflow-hidden rounded-xl border border-border bg-card p-6 shadow-md transition-all hover:-translate-y-1 hover:border-primary/20">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Active Companies</span>
            <div className="h-8 w-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <Building className="h-4.5 w-4.5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold tracking-tight">{activeCompanies.length} <span className="text-xs font-normal text-muted-foreground">/ {companies.length}</span></h3>
            <p className="text-[11px] text-muted-foreground mt-1">
              Suspended accounts: <span className="font-semibold text-red-500">{companies.filter(c => c.status === 'SUSPENDED').length}</span>
            </p>
          </div>
        </div>

        {/* Pending Enquiries */}
        <div className="relative group overflow-hidden rounded-xl border border-border bg-card p-6 shadow-md transition-all hover:-translate-y-1 hover:border-primary/20">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Pending Enquiries</span>
            <div className="h-8 w-8 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center">
              <Inbox className="h-4.5 w-4.5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold tracking-tight">{pendingEnquiriesCount}</h3>
            <p className="text-[11px] text-muted-foreground mt-1">
              Requires payment & workspace activation
            </p>
          </div>
        </div>

        {/* Conversion Rate */}
        <div className="relative group overflow-hidden rounded-xl border border-border bg-card p-6 shadow-md transition-all hover:-translate-y-1 hover:border-primary/20">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Conversion Rate</span>
            <div className="h-8 w-8 rounded-lg bg-violet-500/10 text-violet-400 flex items-center justify-center">
              <TrendingUp className="h-4.5 w-4.5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold tracking-tight">{conversionRate}%</h3>
            <p className="text-[11px] text-muted-foreground mt-1">
              Approved registrations: <span className="font-semibold text-primary">{approvedConversions}</span>
            </p>
          </div>
        </div>
      </div>

      {/* Chart Layout */}
      <div className="grid gap-6 md:grid-cols-3">
        {/* MRR Trend */}
        <div className="p-6 rounded-xl border border-border bg-card shadow-md flex flex-col h-96 md:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-foreground">Monthly Recurring Revenue (MRR) Trends</h3>
              <p className="text-xs text-muted-foreground">Platform income growth tracking</p>
            </div>
          </div>
          <div className="flex-1 w-full text-xs">
            {mounted ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={mrrTrends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#23262F" />
                  <XAxis dataKey="month" stroke="#64748B" />
                  <YAxis stroke="#64748B" tickFormatter={(val) => `$${val}`} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#14161C', borderColor: '#23262F' }}
                    labelStyle={{ color: '#fff' }}
                    formatter={(val: any) => [formatCurrency(Number(val) || 0), 'MRR']}
                  />
                  <Bar dataKey="MRR" fill="#5B6CFF" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full bg-secondary/20 animate-pulse rounded-md" />
            )}
          </div>
        </div>

        {/* License Distribution */}
        <div className="p-6 rounded-xl border border-border bg-card shadow-md flex flex-col h-96 md:col-span-1">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-foreground">Active Subscriptions</h3>
            <p className="text-xs text-muted-foreground">Distribution by tenant tier plan</p>
          </div>
          <div className="flex-1 w-full text-xs flex items-center justify-center relative">
            {mounted ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={planData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {planData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: '#14161C', borderColor: '#23262F' }}
                    labelStyle={{ color: '#fff' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full bg-secondary/20 animate-pulse rounded-md w-full" />
            )}

            {/* Absolute Label list */}
            <div className="absolute bottom-2 flex justify-center gap-4 w-full">
              {planData.map((p) => (
                <div key={p.name} className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: p.color }} />
                  <span className="text-[10px] text-muted-foreground font-semibold">{p.name} ({p.value})</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Pending conversions launcher panel */}
      <div className="p-6 rounded-xl border border-border bg-card shadow-md flex flex-col sm:flex-row justify-between items-center gap-4">
        <div className="flex items-center gap-4 text-left">
          <div className="h-10 w-10 rounded-lg bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0">
            <Inbox className="h-5 w-5" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-foreground">Pending Customer Demo Requests ({pendingEnquiriesCount})</h4>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Review submitted contractor details, register payments, and launch new tenant workspaces.
            </p>
          </div>
        </div>
        <Link
          href="/admin/enquiries"
          className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-primary text-primary-foreground hover:bg-primary/95 transition-all shadow-md shadow-primary/10 shrink-0"
        >
          <span>Open Enquiry Console</span>
          <ArrowUpRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}
