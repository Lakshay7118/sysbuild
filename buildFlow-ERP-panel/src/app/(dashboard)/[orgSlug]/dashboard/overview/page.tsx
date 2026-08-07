'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Activity, AlertCircle, Briefcase, CheckCircle2, CircleDollarSign, FolderPlus, PackageCheck, RefreshCw, Target, TrendingUp } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { authFetch } from '@/lib/auth-fetch';
import { hasModuleAccess } from '@/lib/module-access';
import { useSaaS } from '@/lib/rbac/permissions';
import { cn, formatCurrency } from '@/lib/utils';

type Project = {
  id: string;
  name?: string;
  code?: string;
  status?: string;
  budget?: number;
  progress?: number;
  startDate?: string;
  createdAt?: string;
};

function listFrom(payload: any): any[] {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.data?.data)) return payload.data.data;
  return [];
}

function numericValue(item: any, keys: string[]) {
  for (const key of keys) {
    const value = Number(item?.[key]);
    if (Number.isFinite(value)) return value;
  }
  return 0;
}

function monthKey(date: string | undefined) {
  if (!date) return '';
  const parsed = new Date(date);
  return Number.isNaN(parsed.getTime()) ? '' : `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, '0')}`;
}

export default function DashboardOverviewPage() {
  const params = useParams();
  const slug = params.orgSlug as string;
  const { user, isLoading: isSessionLoading } = useSaaS();
  const [projects, setProjects] = useState<Project[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [opportunities, setOpportunities] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const activeMembership = useMemo(() => user?.memberships?.find((membership) => (
    membership.status === 'active' && membership.tenant?.slug === slug
  )), [slug, user?.memberships]);
  const enabledModules = useMemo(() => activeMembership?.tenant?.enabledModules || [], [activeMembership?.tenant?.enabledModules]);
  const canUseModule = useCallback((moduleSlug: string) => (
    Boolean(user?.isSuperAdmin) || enabledModules.length === 0 || hasModuleAccess(enabledModules, moduleSlug)
  ), [enabledModules, user?.isSuperAdmin]);

  const loadOptionalList = useCallback(async (url: string) => {
    const response = await authFetch(url, { cache: 'no-store' });
    const payload = await response.json().catch(() => null);
    if (response.status === 403 || payload?.error?.code === 'FORBIDDEN') return [];
    if (!response.ok || payload?.success === false) {
      throw new Error(payload?.error?.message || 'Dashboard data could not be loaded from the backend');
    }
    return listFrom(payload);
  }, []);

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const [nextProjects, nextOrders, nextOpportunities, nextInvoices] = await Promise.all([
        canUseModule('projects') ? loadOptionalList('/api/projects?limit=1000') : Promise.resolve([]),
        canUseModule('procurement') ? loadOptionalList('/api/procurement/orders?limit=1000') : Promise.resolve([]),
        canUseModule('crm') ? loadOptionalList('/api/crm/opportunities?limit=1000') : Promise.resolve([]),
        canUseModule('finance') ? loadOptionalList('/api/finance/invoices?limit=1000') : Promise.resolve([]),
      ]);
      setProjects(nextProjects);
      setOrders(nextOrders);
      setOpportunities(nextOpportunities);
      setInvoices(nextInvoices);
    } catch (err: any) {
      setError(err.message || 'Dashboard data could not be loaded');
      setProjects([]);
      setOrders([]);
      setOpportunities([]);
      setInvoices([]);
    } finally {
      setIsLoading(false);
    }
  }, [canUseModule, loadOptionalList]);

  useEffect(() => {
    if (!isSessionLoading) loadDashboard();
  }, [isSessionLoading, loadDashboard]);

  const activeProjects = projects.filter((project) => !['COMPLETED', 'CANCELLED', 'ARCHIVED'].includes(String(project.status || '').toUpperCase()));
  const projectBudget = projects.reduce((sum, project) => sum + numericValue(project, ['budget', 'contractValue', 'totalAmount']), 0);
  const pipelineValue = opportunities.reduce((sum, opportunity) => sum + numericValue(opportunity, ['expectedRevenue', 'value', 'amount']), 0);
  const invoiceValue = invoices.reduce((sum, invoice) => sum + numericValue(invoice, ['totalAmount', 'total', 'amount']), 0);
  const orderValue = orders.reduce((sum, order) => sum + numericValue(order, ['totalAmount', 'total', 'amount']), 0);
  const projectProgress = projects.length ? Math.round(projects.reduce((sum, project) => sum + numericValue(project, ['progress']), 0) / projects.length) : 0;

  const monthlyData = useMemo(() => {
    const months = Array.from({ length: 6 }, (_, index) => {
      const date = new Date();
      date.setMonth(date.getMonth() - (5 - index), 1);
      return { key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`, month: date.toLocaleString('en', { month: 'short' }), projects: 0, revenue: 0, orders: 0 };
    });
    const byKey = new Map(months.map((month) => [month.key, month]));
    projects.forEach((project) => { const row = byKey.get(monthKey(project.createdAt || project.startDate)); if (row) row.projects += 1; });
    invoices.forEach((invoice) => { const row = byKey.get(monthKey(invoice.createdAt || invoice.issueDate)); if (row) row.revenue += numericValue(invoice, ['totalAmount', 'total', 'amount']); });
    orders.forEach((order) => { const row = byKey.get(monthKey(order.createdAt || order.orderDate)); if (row) row.orders += 1; });
    return months;
  }, [invoices, orders, projects]);

  const metrics = [
    canUseModule('projects') && { label: 'Total Projects', value: projects.length, note: `${activeProjects.length} active`, icon: Briefcase, tone: 'blue' },
    canUseModule('projects') && { label: 'Project Budget', value: formatCurrency(projectBudget), note: `${projects.length} backend records`, icon: CircleDollarSign, tone: 'violet' },
    canUseModule('crm') && { label: 'Active Pipeline', value: formatCurrency(pipelineValue), note: `${opportunities.length} opportunities`, icon: Target, tone: 'emerald' },
    canUseModule('procurement') && { label: 'Purchase Orders', value: orders.length, note: formatCurrency(orderValue), icon: PackageCheck, tone: 'amber' },
  ].filter(Boolean) as Array<{ label: string; value: React.ReactNode; note: string; icon: typeof Briefcase; tone: string }>;

  return (
    <div className="space-y-6 text-left">
      <PageHeader
        title="Enterprise Operations Dashboard"
        description={`Live project, commercial, procurement, and finance overview for ${slug}.`}
        actions={
          <div className="flex items-center gap-2">
            <button onClick={loadDashboard} className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-xs font-bold text-foreground hover:bg-secondary" title="Refresh dashboard">
              <RefreshCw className={cn('h-3.5 w-3.5', isLoading && 'animate-spin')} /> Sync Data
            </button>
            {canUseModule('projects') && (
              <Link href={`/${slug}/projects/creation`} className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-bold text-primary-foreground hover:bg-primary/90">
                <FolderPlus className="h-3.5 w-3.5" /> Create Project
              </Link>
            )}
          </div>
        }
      />

      {error && <div className="flex items-center gap-2 border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-600"><AlertCircle className="h-4 w-4" />{error}</div>}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map(({ label, value, note, icon: Icon, tone }) => (
          <div key={label} className="rounded-xl border border-border bg-card p-5 shadow-sm">
            <div className="flex items-start justify-between"><div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{label}</div><Icon className={cn('h-5 w-5', tone === 'blue' && 'text-blue-500', tone === 'violet' && 'text-violet-500', tone === 'emerald' && 'text-emerald-500', tone === 'amber' && 'text-amber-500')} /></div>
            <div className="mt-4 text-2xl font-black text-foreground">{value}</div>
            <div className="mt-1 text-[10px] font-semibold text-muted-foreground">{note}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between"><div><h3 className="flex items-center gap-2 text-sm font-extrabold"><TrendingUp className="h-4 w-4 text-primary" /> Project Activity</h3><p className="mt-1 text-[10px] text-muted-foreground">Projects created from live backend records</p></div><span className="rounded border border-primary/20 bg-primary/10 px-2 py-1 text-[9px] font-bold text-primary">6 Months</span></div>
          <div className="h-64"><ResponsiveContainer width="100%" height="100%"><AreaChart data={monthlyData}><CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" /><XAxis dataKey="month" tick={{ fontSize: 10 }} /><YAxis allowDecimals={false} tick={{ fontSize: 10 }} /><Tooltip /><Area type="monotone" dataKey="projects" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.15} /></AreaChart></ResponsiveContainer></div>
        </div>
        <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between"><div><h3 className="flex items-center gap-2 text-sm font-extrabold"><Activity className="h-4 w-4 text-emerald-500" /> Commercial Activity</h3><p className="mt-1 text-[10px] text-muted-foreground">Invoice and purchase order values from backend records</p></div><span className="rounded border border-emerald-500/20 bg-emerald-500/10 px-2 py-1 text-[9px] font-bold text-emerald-500">Live</span></div>
          <div className="h-64"><ResponsiveContainer width="100%" height="100%"><BarChart data={monthlyData}><CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" /><XAxis dataKey="month" tick={{ fontSize: 10 }} /><YAxis tick={{ fontSize: 10 }} /><Tooltip /><Bar dataKey="revenue" fill="#10b981" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-border bg-card p-5 shadow-sm lg:col-span-2"><div className="mb-4 flex items-center justify-between"><div><h3 className="text-sm font-extrabold">Projects Register</h3><p className="mt-1 text-[10px] text-muted-foreground">No local or demo records are used here.</p></div>{canUseModule('projects') && <Link href={`/${slug}/projects/all-projects`} className="text-[10px] font-bold text-primary hover:underline">Open Projects</Link>}</div>{projects.length ? <div className="space-y-2">{projects.slice(0, 5).map((project) => <div key={project.id} className="flex items-center justify-between gap-3 rounded border border-border p-3 text-xs"><div className="min-w-0"><div className="truncate font-bold">{project.name || project.code || project.id}</div><div className="text-[10px] text-muted-foreground">{project.status || 'No status'}</div></div><span className="font-bold text-primary">{numericValue(project, ['progress'])}%</span></div>)}</div> : <div className="flex flex-col items-center justify-center rounded border border-dashed border-border py-10 text-center"><CircleDollarSign className="mb-2 h-7 w-7 text-muted-foreground/50" /><div className="text-xs font-bold">{canUseModule('projects') ? '0 projects' : 'Projects module not enabled'}</div><div className="mt-1 text-[10px] text-muted-foreground">{canUseModule('projects') ? 'Create your first project to populate this dashboard.' : 'Ask Super Admin to add Projects to this company plan.'}</div>{canUseModule('projects') && <Link href={`/${slug}/projects/creation`} className="mt-4 flex items-center gap-1 text-xs font-bold text-primary hover:underline"><FolderPlus className="h-3.5 w-3.5" /> Create Project</Link>}</div>}</div>
        <div className="rounded-xl border border-border bg-card p-5 shadow-sm"><h3 className="flex items-center gap-2 text-sm font-extrabold"><CheckCircle2 className="h-4 w-4 text-primary" /> Delivery Health</h3><div className="mt-5 space-y-4"><div><div className="mb-1 flex justify-between text-[10px] font-bold"><span>Average project progress</span><span>{projectProgress}%</span></div><div className="h-2 rounded bg-secondary"><div className="h-full rounded bg-primary" style={{ width: `${projectProgress}%` }} /></div></div><div className="flex items-center justify-between border-b border-border pb-3 text-xs"><span className="text-muted-foreground">Invoices</span><span className="font-bold">{invoices.length} / {formatCurrency(invoiceValue)}</span></div><div className="flex items-center justify-between border-b border-border pb-3 text-xs"><span className="text-muted-foreground">Orders</span><span className="font-bold">{orders.length}</span></div><div className="flex items-center justify-between text-xs"><span className="text-muted-foreground">Opportunities</span><span className="font-bold">{opportunities.length}</span></div></div></div>
      </div>
    </div>
  );
}
