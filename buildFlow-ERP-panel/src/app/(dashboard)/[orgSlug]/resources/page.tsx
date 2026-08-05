'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { AlertCircle, ArrowRight, CalendarClock, CircleDollarSign, ClipboardCheck, Fuel, Package, Truck, Wrench } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';

interface OverviewData {
  assets: any[];
  fleet: any[];
  machinery: any[];
  allocations: any[];
  fuelLogs: any[];
  workOrders: any[];
}

const emptyData: OverviewData = { assets: [], fleet: [], machinery: [], allocations: [], fuelLogs: [], workOrders: [] };

async function readList(path: string) {
  const response = await fetch(path);
  const payload = await response.json().catch(() => null);
  if (!response.ok) throw new Error(payload?.error?.message || `Failed to load ${path}`);
  const data = Array.isArray(payload) ? payload : payload?.data || [];
  return Array.isArray(data) ? data : [];
}

export default function ResourcesOverviewPage() {
  const params = useParams();
  const slug = params.orgSlug as string;
  const [data, setData] = useState<OverviewData>(emptyData);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      readList('/api/resources/assets'), readList('/api/resources/fleet'), readList('/api/resources/machinery'),
      readList('/api/resources/allocations'), readList('/api/resources/fuel-logs'), readList('/api/resources/work-orders'),
    ]).then(([assets, fleet, machinery, allocations, fuelLogs, workOrders]) => {
      setData({ assets, fleet, machinery, allocations, fuelLogs, workOrders });
      setError('');
    }).catch((err) => {
      setError(err instanceof Error ? err.message : 'Failed to load resources overview');
    }).finally(() => setLoading(false));
  }, []);

  const activeAllocations = data.allocations.filter((item) => item.status === 'ACTIVE' || item.status === 'SCHEDULED').length;
  const maintenanceDue = [
    ...data.fleet.filter((item) => Number(item.nextServiceKm || 0) > 0 && Number(item.nextServiceKm) - Number(item.odometerKm || 0) <= 3000),
    ...data.machinery.filter((item) => item.nextServiceDate && new Date(item.nextServiceDate).getTime() <= Date.now() + 30 * 86400000),
  ].length;
  const insuranceExpiring = data.fleet.filter((item) => item.insuranceExpiry && new Date(item.insuranceExpiry).getTime() <= Date.now() + 30 * 86400000).length;
  const operatingCost = data.fuelLogs.reduce((sum, item) => sum + Number(item.totalCost || 0), 0) + data.workOrders.reduce((sum, item) => sum + Number(item.cost || 0), 0);

  const links = [
    { href: `/${slug}/resources/assets`, label: 'Assets', count: data.assets.length, icon: Package },
    { href: `/${slug}/resources/machinery`, label: 'Machinery', count: data.machinery.length, icon: Wrench },
    { href: `/${slug}/resources/fleet`, label: 'Fleet', count: data.fleet.length, icon: Truck },
    { href: `/${slug}/resources/allocations`, label: 'Allocations', count: activeAllocations, icon: CalendarClock },
    { href: `/${slug}/resources/fuel-logs`, label: 'Fuel Logs', count: data.fuelLogs.length, icon: Fuel },
    { href: `/${slug}/resources/work-orders`, label: 'Work Orders', count: data.workOrders.filter((item) => item.status !== 'COMPLETED' && item.status !== 'CANCELLED').length, icon: ClipboardCheck },
  ];

  return (
    <div className="space-y-6 text-left">
      <PageHeader title="Resources Overview" description="Monitor company assets, equipment availability, maintenance, allocations, and operating costs from one workspace." />
      {error && <div className="flex items-center gap-2 border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-600"><AlertCircle className="h-4 w-4" />{error}</div>}
      {loading ? <div className="rounded-xl border border-border bg-card p-10 text-center text-xs text-muted-foreground">Loading resource metrics...</div> : <>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-xl border border-border bg-card p-5"><span className="text-[10px] font-bold uppercase text-muted-foreground">Tracked resources</span><p className="mt-2 text-2xl font-black">{data.assets.length}</p><span className="text-xs text-muted-foreground">Assets, fleet, and machinery</span></div>
          <div className="rounded-xl border border-border bg-card p-5"><span className="text-[10px] font-bold uppercase text-muted-foreground">Active / scheduled allocations</span><p className="mt-2 text-2xl font-black">{activeAllocations}</p><span className="text-xs text-muted-foreground">Current project deployments</span></div>
          <div className="rounded-xl border border-border bg-card p-5"><span className="text-[10px] font-bold uppercase text-muted-foreground">Maintenance attention</span><p className="mt-2 text-2xl font-black">{maintenanceDue}</p><span className="text-xs text-muted-foreground">Due within 3,000 km or 30 days</span></div>
          <div className="rounded-xl border border-border bg-card p-5"><span className="text-[10px] font-bold uppercase text-muted-foreground">Recorded operating cost</span><p className="mt-2 text-2xl font-black">{formatCurrency(operatingCost)}</p><span className="text-xs text-muted-foreground">Fuel and work-order costs</span></div>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{links.map(({ href, label, count, icon: Icon }) => <Link key={href} href={href} className="flex items-center justify-between rounded-xl border border-border bg-card p-5 hover:border-primary/50"><span className="flex items-center gap-3"><Icon className="h-5 w-5 text-primary" /><span><span className="block text-xs font-extrabold uppercase">{label}</span><span className="text-xs text-muted-foreground">{count} records</span></span></span><ArrowRight className="h-4 w-4 text-muted-foreground" /></Link>)}</div>
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-border bg-card p-5"><div className="flex items-center gap-2"><AlertCircle className="h-4 w-4 text-amber-500" /><h3 className="text-sm font-extrabold uppercase">Attention needed</h3></div><div className="mt-4 space-y-3 text-xs">{maintenanceDue === 0 && insuranceExpiring === 0 ? <p className="text-muted-foreground">No maintenance or insurance alerts from current records.</p> : <>{maintenanceDue > 0 && <Link href={`/${slug}/resources/work-orders`} className="flex justify-between border-b border-border pb-3"><span>Resources approaching service due</span><strong>{maintenanceDue}</strong></Link>}{insuranceExpiring > 0 && <Link href={`/${slug}/resources/fleet`} className="flex justify-between"><span>Insurance policies expiring within 30 days</span><strong>{insuranceExpiring}</strong></Link>}</>}</div></div>
          <div className="rounded-xl border border-border bg-card p-5"><div className="flex items-center gap-2"><CircleDollarSign className="h-4 w-4 text-primary" /><h3 className="text-sm font-extrabold uppercase">Operational summary</h3></div><div className="mt-4 grid grid-cols-2 gap-4 text-xs"><div><span className="block text-muted-foreground">Open work orders</span><strong className="text-lg">{data.workOrders.filter((item) => item.status !== 'COMPLETED' && item.status !== 'CANCELLED').length}</strong></div><div><span className="block text-muted-foreground">Fuel cost recorded</span><strong className="text-lg">{formatCurrency(data.fuelLogs.reduce((sum, item) => sum + Number(item.totalCost || 0), 0))}</strong></div><div><span className="block text-muted-foreground">Available assets</span><strong className="text-lg">{data.assets.filter((item) => item.status === 'AVAILABLE').length}</strong></div><div><span className="block text-muted-foreground">Insurance alerts</span><strong className="text-lg">{insuranceExpiring}</strong></div></div></div>
        </div>
      </>}
    </div>
  );
}
