'use client';

import React, { useEffect, useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { Activity, AlertCircle, BarChart3, Briefcase, Receipt, ShoppingCart } from 'lucide-react';

function listFrom(payload: any): any[] { return Array.isArray(payload?.data) ? payload.data : Array.isArray(payload) ? payload : Array.isArray(payload?.data?.data) ? payload.data.data : []; }

export default function DashboardsPage() {
  const [projects, setProjects] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [finance, setFinance] = useState<any>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([fetch('/api/projects?limit=1000'), fetch('/api/procurement/orders?limit=1000'), fetch('/api/finance/dashboard')])
      .then(async (responses) => {
        const payloads = await Promise.all(responses.map((response) => response.json().catch(() => null)));
        if (responses.some((response) => !response.ok) || payloads.some((payload) => payload?.success === false)) throw new Error('Analytics backend data could not be loaded');
        setProjects(listFrom(payloads[0])); setOrders(listFrom(payloads[1])); setFinance(payloads[2]?.data || payloads[2]);
      }).catch((err: any) => setError(err.message));
  }, []);

  const invoiceTotal = Number(finance?.totalRevenue || finance?.revenue || finance?.totalInvoiced || 0);
  const projectProgress = projects.length ? Math.round(projects.reduce((sum, project) => sum + Number(project.progress || 0), 0) / projects.length) : 0;
  const orderTotal = orders.reduce((sum, order) => sum + Number(order.totalAmount || order.total || order.amount || 0), 0);

  return <div className="space-y-6 text-left"><PageHeader title="Operational Analytics Dashboards" description="Live indicators calculated from the active organization backend." />
    {error && <div className="flex items-center gap-2 border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-600"><AlertCircle className="h-4 w-4" />{error}</div>}
    <div className="grid gap-4 md:grid-cols-3">
      {[['Projects', projects.length, Briefcase], ['Purchase Orders', orders.length, ShoppingCart], ['Invoice Total', invoiceTotal, Receipt]].map(([label, value, Icon]: any) => <div key={label} className="rounded-xl border border-border bg-card p-5"><Icon className="h-5 w-5 text-primary" /><div className="mt-4 text-xs text-muted-foreground">{label}</div><div className="mt-1 text-2xl font-black">{typeof value === 'number' && label === 'Invoice Total' ? value.toLocaleString() : value}</div></div>)}
    </div>
    <div className="grid gap-6 md:grid-cols-2"><div className="rounded-xl border border-border bg-card p-5 space-y-3"><div className="flex items-center gap-2 font-bold"><Activity className="h-4 w-4 text-primary" />Average project progress</div><div className="h-3 overflow-hidden rounded bg-secondary"><div className="h-full bg-primary" style={{ width: `${projectProgress}%` }} /></div><div className="text-xs text-muted-foreground">{projectProgress}% across {projects.length} backend projects.</div></div><div className="rounded-xl border border-border bg-card p-5 space-y-3"><div className="flex items-center gap-2 font-bold"><BarChart3 className="h-4 w-4 text-primary" />Purchase order value</div><div className="text-2xl font-black">{orderTotal.toLocaleString()}</div><div className="text-xs text-muted-foreground">Calculated from {orders.length} backend purchase orders.</div></div></div>
  </div>;
}
