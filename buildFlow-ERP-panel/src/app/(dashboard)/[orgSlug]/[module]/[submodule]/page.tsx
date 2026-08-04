'use client';

import React, { useState } from 'react';
import { useParams } from 'next/navigation';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';

// Import our functional modules to render inside the dynamic route
import ProjectsPage from '../../projects/page';
import ProjectCreationPage from '../../projects/creation/page';
import EstimationPage from '../../projects/estimation/page';
import TenderPage from '../../projects/tender/page';
import MilestonesPage from '../../projects/milestones/page';
import TimelinePage from '../../projects/timeline/page';
import BoqPage from '../../boq/page';
import PlanningPage from '../../planning/page';
import ProcurementPage from '../../procurement/page';
import SiteOperationsPage from '../../site-operations/page';
import CrmPage from '../../crm/page';
import SalesPipelinePage from '../../crm/sales-pipeline/page';
import ClientsPage from '../../clients/page';
import FinancePage from '../../finance/page';
import HrPage from '../../hr/page';
import UsersPage from '../../users/page';
import DocumentsPage from '../../documents/page';
import ReportsPage from '../../reports/page';
import SettingsPage from '../../settings/page';

import {
  FileText,
  Plus,
  Layers,
  Wrench,
  CheckCircle,
  Truck,
  TrendingUp,
  Inbox,
  X,
  Package,
  Calendar
} from 'lucide-react';
import { cn } from '@/lib/utils';

const genericItemSchema = z.object({
  name: z.string().min(1, 'Item name is required'),
  category: z.string().min(1, 'Category is required'),
  cost: z.number().min(0),
  status: z.string().min(1, 'Status is required'),
});

type GenericItemFormValues = z.infer<typeof genericItemSchema>;

export default function SubmoduleRouterPage() {
  const params = useParams();
  const moduleSlug = params.module as string;
  const submoduleSlug = params.submodule as string;

  // State to simulate CRUD on generic pages
  const [genericItems, setGenericItems] = useState<Array<{ id: string; name: string; category: string; cost: number; status: string; date: string }>>([
    { id: 'item-1', name: 'Standard Concrete Anchor Grids', category: 'Hardware', cost: 1200, status: 'IN_USE', date: '2026-07-16' },
    { id: 'item-2', name: 'Excavator Shutter Plate Scaffolds', category: 'Support', cost: 850, status: 'AVAILABLE', date: '2026-07-15' },
    { id: 'item-3', name: 'High-Vis Safety vests XL size', category: 'Safety Gear', cost: 450, status: 'ORDERED', date: '2026-07-10' }
  ]);
  const [modalOpen, setModalOpen] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm<GenericItemFormValues>({
    resolver: zodResolver(genericItemSchema),
    defaultValues: { name: '', category: 'Material', cost: 1000, status: 'ACTIVE' }
  });

  const onAddGeneric = (data: GenericItemFormValues) => {
    setGenericItems(prev => [
      ...prev,
      {
        id: `item-${Date.now()}`,
        ...data,
        date: new Date().toISOString().split('T')[0]
      }
    ]);
    setModalOpen(false);
    reset();
  };

  // Humanize slugs for title formatting
  const humanize = (slug: string) => {
    return slug
      .split('-')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  // Route resolver based on submodule slug
  switch (submoduleSlug) {
    // 1. Business & Sales
    case 'leads':
    case 'crm':
      return <CrmPage />;
    case 'sales':
    case 'sales-pipeline':
      return <SalesPipelinePage />;
    case 'clients':
      return <ClientsPage />;
    
    // 2. Project Planning
    case 'creation':
      return <ProjectCreationPage />;
    case 'project-dashboard':
    case 'planning':
    case 'management':
      return <ProjectsPage />;
    case 'boq':
      return <BoqPage />;
    case 'estimation':
      return <EstimationPage />;
    case 'tender':
      return <TenderPage />;
    case 'milestones':
      return <MilestonesPage />;
    case 'timeline':
      return <TimelinePage />;

    // 3. Procurement
    case 'procurement-mgmt':
    case 'vendors':
    case 'purchase-orders':
    case 'inventory-mgmt':
    case 'warehouse-mgmt':
    case 'material-tracking':
      return <ProcurementPage />;

    // 4. Asset Management
    case 'equipment':
    case 'machinery':
    case 'vehicles':
      return (
        <div className="space-y-6 text-left">
          <PageHeader
            title={`${humanize(submoduleSlug)} Module`}
            description={`Configure machinery, evaluate asset lifecycle logs, and review usage depreciation for this site.`}
            actions={
              <button
                onClick={() => setModalOpen(true)}
                className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-primary text-primary-foreground hover:bg-primary/95 transition-all shadow-md shadow-primary/10"
              >
                <Plus className="h-4 w-4" />
                <span>Register Asset</span>
              </button>
            }
          />
          {/* KPI metrics */}
          <div className="grid gap-6 sm:grid-cols-3">
            <div className="p-6 rounded-xl border border-border bg-card shadow-sm">
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Total Active Fleet</span>
              <h3 className="text-xl font-bold mt-2 text-primary">{genericItems.length} heavy assets</h3>
            </div>
            <div className="p-6 rounded-xl border border-border bg-card shadow-sm">
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Assigned Value</span>
              <h3 className="text-xl font-bold mt-2 text-foreground">
                {formatCurrency(genericItems.reduce((acc, i) => acc + i.cost, 0))}
              </h3>
            </div>
            <div className="p-6 rounded-xl border border-border bg-card shadow-sm">
              <span className="text-[10px] font-bold text-emerald-500 uppercase tracking-wider">Maintenance Checklist</span>
              <h3 className="text-xl font-bold mt-2 text-emerald-500">Passed</h3>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-hidden border border-border rounded-xl bg-card shadow-md">
            <table className="w-full border-collapse text-left text-xs text-foreground">
              <thead>
                <tr className="bg-secondary/40 border-b border-border font-semibold uppercase tracking-wider text-muted-foreground">
                  <th className="p-4">Asset Label / ID</th>
                  <th className="p-4">Category</th>
                  <th className="p-4">Purchase Date</th>
                  <th className="p-4 text-right">Depreciated Cost</th>
                  <th className="p-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {genericItems.map((item) => (
                  <tr key={item.id} className="hover:bg-secondary/15 transition-all">
                    <td className="p-4 font-bold text-foreground">{item.name}</td>
                    <td className="p-4 text-muted-foreground">{item.category}</td>
                    <td className="p-4 text-muted-foreground">{item.date}</td>
                    <td className="p-4 text-right font-semibold text-foreground">{formatCurrency(item.cost)}</td>
                    <td className="p-4">
                      <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 uppercase">
                        {item.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Asset Register Modal */}
          {modalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
              <div className="w-full max-w-md bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200">
                <div className="flex items-center justify-between p-5 border-b border-border bg-card">
                  <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider">Register Heavy Asset</h3>
                  <button onClick={() => setModalOpen(false)} className="p-1 rounded-md hover:bg-secondary text-muted-foreground">
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <form onSubmit={handleSubmit(onAddGeneric)} className="p-5 space-y-4">
                  <div className="text-left">
                    <label className="text-xs font-semibold text-muted-foreground">Asset Name / Tag</label>
                    <input type="text" {...register('name')} className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none" />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="text-left">
                      <label className="text-xs font-semibold text-muted-foreground">Category</label>
                      <input type="text" {...register('category')} className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none" />
                    </div>
                    <div className="text-left">
                      <label className="text-xs font-semibold text-muted-foreground">Value Cost ($)</label>
                      <input type="number" {...register('cost', { valueAsNumber: true })} className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none" />
                    </div>
                  </div>
                  <div className="text-left">
                    <label className="text-xs font-semibold text-muted-foreground">Operational Status</label>
                    <input type="text" {...register('status')} className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none" />
                  </div>
                  <div className="flex justify-end gap-3 pt-2">
                    <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-xs font-semibold rounded-lg border border-border bg-background hover:bg-secondary">Cancel</button>
                    <button type="submit" className="px-4 py-2 text-xs font-semibold rounded-lg bg-primary text-primary-foreground">Register</button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      );

    // 5. Workforce & Users
    case 'users':
    case 'roles':
    case 'users-roles':
    case 'roles-permissions':
      return <UsersPage />;
    case 'labour-mgmt':
    case 'employee-mgmt':
    case 'attendance':
    case 'leaves':
    case 'payroll':
    case 'contractors':
      return <HrPage />;

    // 6. Site Operations
    case 'dpr':
    case 'diary':
    case 'work-orders':
    case 'quality-control':
    case 'safety-mgmt':
    case 'incidents':
      return <SiteOperationsPage />;

    // 7. Finance
    case 'budget-mgmt':
    case 'cost-control':
    case 'billing':
    case 'contractor-billing':
    case 'expenses':
    case 'payments':
    case 'reports':
      return <FinancePage />;

    // Default Fallback generic spreadsheet
    default:
      return (
        <div className="space-y-6 text-left">
          <PageHeader
            title={humanize(submoduleSlug || 'Operational Page')}
            description={`Verify audit balances and log changes dynamically for the ${humanize(moduleSlug || 'ERP')} division.`}
            actions={
              <button
                onClick={() => setModalOpen(true)}
                className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-primary text-primary-foreground hover:bg-primary/95 transition-all shadow-md shadow-primary/10"
              >
                <Plus className="h-4 w-4" />
                <span>Add Record</span>
              </button>
            }
          />

          {/* KPI metrics */}
          <div className="grid gap-6 sm:grid-cols-3">
            <div className="p-6 rounded-xl border border-border bg-card shadow-sm">
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Total Records</span>
              <h3 className="text-xl font-bold mt-2 text-primary">{genericItems.length} lines</h3>
            </div>
            <div className="p-6 rounded-xl border border-border bg-card shadow-sm">
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Aggregate Valuation</span>
              <h3 className="text-xl font-bold mt-2 text-foreground">
                {formatCurrency(genericItems.reduce((acc, i) => acc + i.cost, 0))}
              </h3>
            </div>
            <div className="p-6 rounded-xl border border-border bg-card shadow-sm">
              <span className="text-[10px] font-bold text-emerald-500 uppercase tracking-wider">Compliance Clearance</span>
              <h3 className="text-xl font-bold mt-2 text-emerald-500">Authorized</h3>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-hidden border border-border rounded-xl bg-card shadow-md">
            <table className="w-full border-collapse text-left text-xs text-foreground">
              <thead>
                <tr className="bg-secondary/40 border-b border-border font-semibold uppercase tracking-wider text-muted-foreground">
                  <th className="p-4">Record Name</th>
                  <th className="p-4">Category</th>
                  <th className="p-4">Timestamp</th>
                  <th className="p-4 text-right">Value Cost</th>
                  <th className="p-4">Log Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {genericItems.map((item) => (
                  <tr key={item.id} className="hover:bg-secondary/15 transition-all">
                    <td className="p-4 font-bold text-foreground">{item.name}</td>
                    <td className="p-4 text-muted-foreground">{item.category}</td>
                    <td className="p-4 text-muted-foreground">{item.date}</td>
                    <td className="p-4 text-right font-semibold text-foreground">{formatCurrency(item.cost)}</td>
                    <td className="p-4">
                      <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 uppercase">
                        {item.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Generic Modal */}
          {modalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
              <div className="w-full max-w-md bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200">
                <div className="flex items-center justify-between p-5 border-b border-border bg-card">
                  <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider">Add Record Log</h3>
                  <button onClick={() => setModalOpen(false)} className="p-1 rounded-md hover:bg-secondary text-muted-foreground">
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <form onSubmit={handleSubmit(onAddGeneric)} className="p-5 space-y-4">
                  <div className="text-left">
                    <label className="text-xs font-semibold text-muted-foreground">Description Name</label>
                    <input type="text" {...register('name')} className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none" />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="text-left">
                      <label className="text-xs font-semibold text-muted-foreground">Category</label>
                      <input type="text" {...register('category')} className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none" />
                    </div>
                    <div className="text-left">
                      <label className="text-xs font-semibold text-muted-foreground">Total Budget ($)</label>
                      <input type="number" {...register('cost', { valueAsNumber: true })} className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none" />
                    </div>
                  </div>
                  <div className="text-left">
                    <label className="text-xs font-semibold text-muted-foreground">Status</label>
                    <input type="text" {...register('status')} className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none" />
                  </div>
                  <div className="flex justify-end gap-3 pt-2">
                    <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-xs font-semibold rounded-lg border border-border bg-background hover:bg-secondary">Cancel</button>
                    <button type="submit" className="px-4 py-2 text-xs font-semibold rounded-lg bg-primary text-primary-foreground">Save Log</button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      );
  }
}
