'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import { PageHeader } from '@/components/layout/page-header';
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
import AssetsPage from '../../resources/assets/page';
import MachineryPage from '../../resources/machinery/page';
import FleetPage from '../../resources/fleet/page';
import AllocationsPage from '../../resources/allocations/page';
import FuelLogsPage from '../../resources/fuel-logs/page';
import ResourceWorkOrdersPage from '../../resources/work-orders/page';
import ResourcesOverviewPage from '../../resources/page';

function humanize(slug: string) {
  return slug.split('-').map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
}

export default function SubmoduleRouterPage() {
  const params = useParams();
  const moduleSlug = params.module as string;
  const submoduleSlug = params.submodule as string;

  if (moduleSlug === 'resources' && submoduleSlug === 'overview') return <ResourcesOverviewPage />;

  switch (submoduleSlug) {
    case 'leads':
    case 'crm': return <CrmPage />;
    case 'sales':
    case 'sales-pipeline': return <SalesPipelinePage />;
    case 'clients': return <ClientsPage />;
    case 'creation': return <ProjectCreationPage />;
    case 'project-dashboard':
    case 'planning':
    case 'management': return <ProjectsPage />;
    case 'boq': return <BoqPage />;
    case 'estimation': return <EstimationPage />;
    case 'tender': return <TenderPage />;
    case 'milestones': return <MilestonesPage />;
    case 'timeline': return <TimelinePage />;
    case 'procurement-mgmt':
    case 'vendors':
    case 'purchase-orders':
    case 'inventory-mgmt':
    case 'warehouse-mgmt':
    case 'material-tracking': return <ProcurementPage />;
    case 'assets':
    case 'equipment': return <AssetsPage />;
    case 'machinery': return <MachineryPage />;
    case 'vehicles': return <FleetPage />;
    case 'allocations': return <AllocationsPage />;
    case 'fuel-logs': return <FuelLogsPage />;
    case 'resource-work-orders': return <ResourceWorkOrdersPage />;
    case 'users':
    case 'roles':
    case 'users-roles':
    case 'roles-permissions': return <UsersPage />;
    case 'labour-mgmt':
    case 'employee-mgmt':
    case 'attendance':
    case 'leaves':
    case 'payroll':
    case 'contractors': return <HrPage />;
    case 'dpr':
    case 'diary':
    case 'work-orders':
    case 'quality-control':
    case 'safety-mgmt':
    case 'incidents': return <SiteOperationsPage />;
    case 'budget-mgmt':
    case 'cost-control':
    case 'billing':
    case 'contractor-billing':
    case 'expenses':
    case 'payments':
    case 'reports': return <FinancePage />;
    case 'documents': return <DocumentsPage />;
    case 'settings': return <SettingsPage />;
    default:
      return <div className="space-y-4"><PageHeader title={humanize(submoduleSlug || 'Operational Page')} description="This screen has no backend entity mapping yet." /><div className="p-10 text-center border border-dashed border-border bg-card text-xs text-muted-foreground">No records are displayed because this route is not connected to a backend API.</div></div>;
  }
}
