'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useParams, useRouter } from 'next/navigation';
import { useLayoutStore } from '@/store/layout.store';
import { Topbar } from './topbar';
import { useSaaS } from '@/lib/rbac/permissions';
import { hasModuleAccess, hasRolePermissionForModule } from '@/lib/module-access';
import {
  TrendingUp,
  CalendarDays,
  ShoppingCart,
  Wrench,
  Users2,
  HardHat,
  Receipt,
  HelpCircle,
  Moon,
  Sun,
  ChevronDown,
  ChevronRight,
  Layers,
  ChevronLeft,
  Briefcase,
  FileText,
  ShieldCheck,
  Settings,
  LayoutDashboard,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface SubmoduleItem {
  name: string;
  slug: string; // e.g. 'leads', 'boq'
}

interface AccordionModule {
  name: string;
  slug: string; // e.g. 'business-sales'
  icon: React.ComponentType<{ className?: string }>;
  submodules?: SubmoduleItem[];
}

function normalizePermissions(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((item): item is string => typeof item === 'string');
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : [];
    } catch {
      return [];
    }
  }
  return [];
}

const MODULE_SLUGS = [
  'dashboard',
  'crm',
  'projects',
  'procurement',
  'resources',
  'hr',
  'site-operations',
  'finance',
  'documents',
  'administration',
] as const;

export function SidebarShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const params = useParams();
  const slug = params.orgSlug as string;
  const { sidebarCollapsed, toggleSidebar } = useLayoutStore();
  const { user } = useSaaS();

  const [darkMode, setDarkMode] = useState(false);
  const [moduleAvailability, setModuleAvailability] = useState<Record<string, boolean>>({});

  // Set dark mode initial state
  useEffect(() => {
    const isDark = document.documentElement.classList.contains('dark');
    setDarkMode(isDark);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/settings/module-availability')
      .then((response) => response.json())
      .then((payload) => {
        if (!cancelled && payload?.success !== false && payload?.data) {
          setModuleAvailability(payload.data);
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  // Keep the parent module open when a submodule is loaded directly or refreshed.
  useEffect(() => {
    const pathParts = pathname.split('/').filter(Boolean);
    const activeModule = pathParts[0] === slug ? pathParts[1] : undefined;
    if (!activeModule || !MODULE_SLUGS.includes(activeModule as typeof MODULE_SLUGS[number])) return;

    setExpanded((previous) => ({
      ...previous,
      [activeModule]: true,
    }));
  }, [pathname, slug]);

  const toggleDarkMode = () => {
    if (darkMode) {
      document.documentElement.classList.remove('dark');
      setDarkMode(false);
    } else {
      document.documentElement.classList.add('dark');
      setDarkMode(true);
    }
  };

  // Accordion open states for all 11 modules
  const [expanded, setExpanded] = useState<Record<string, boolean>>({
    'dashboard': false,
    'crm': false,
    'projects': false,
    'procurement': false,
    'resources': false,
    'hr': false,
    'site-operations': false,
    'finance': false,
    'documents': false,
    'administration': false
  });

  const toggleAccordion = (modSlug: string) => {
    setExpanded((prev) => {
      const isCurrentlyOpen = prev[modSlug];
      const nextState = Object.keys(prev).reduce((acc, key) => {
        acc[key] = false;
        return acc;
      }, {} as Record<string, boolean>);
      nextState[modSlug] = !isCurrentlyOpen;
      return nextState;
    });
  };

  const handleModuleClick = (mod: AccordionModule) => {
    const isCurrentlyOpen = expanded[mod.slug];
    
    // Toggle accordion state
    setExpanded((prev) => {
      const nextState = Object.keys(prev).reduce((acc, key) => {
        acc[key] = false;
        return acc;
      }, {} as Record<string, boolean>);
      nextState[mod.slug] = !isCurrentlyOpen;
      return nextState;
    });

    // Route to first submodule if present, else route directly to module slug
    if (!isCurrentlyOpen) {
      if (mod.submodules && mod.submodules.length > 0) {
        router.push(`/${slug}/${mod.slug}/${mod.submodules[0].slug}`);
      } else {
        router.push(`/${slug}/${mod.slug}`);
      }
    }
  };

  const activeMembership = user?.memberships?.find((membership) => (
    membership.status === 'active' && membership.tenant?.slug === slug
  ));
  const enabledModules = activeMembership?.tenant?.enabledModules || [];
  const rolePermissions = normalizePermissions(activeMembership?.role?.permissions);
  const canOpenModule = (moduleSlug: string) => (
    Boolean(user?.isSuperAdmin) ||
    (
      (enabledModules.length === 0 || hasModuleAccess(enabledModules, moduleSlug)) &&
      (rolePermissions.length === 0 || hasRolePermissionForModule(rolePermissions, moduleSlug))
    )
  );

  // Re-designed 11 Modules conforming exactly to requested structure
  const modules: AccordionModule[] = [
    {
      name: 'Dashboard',
      slug: 'dashboard',
      icon: LayoutDashboard,
      submodules: [
        { name: 'Overview', slug: 'overview' },
        { name: 'AI Copilot', slug: 'ai-copilot' }
      ]
    },
    {
      name: 'CRM',
      slug: 'crm',
      icon: TrendingUp,
      submodules: [
        { name: 'Dashboard', slug: 'dashboard' },
        { name: 'Leads', slug: 'leads' },
        { name: 'Opportunities', slug: 'opportunities' },
        { name: 'Clients', slug: 'clients' },
        { name: 'Quotations', slug: 'quotations' },
        { name: 'Meetings', slug: 'meetings' },
        { name: 'Follow-ups', slug: 'follow-ups' }
      ]
    },
    {
      name: 'Projects',
      slug: 'projects',
      icon: Briefcase,
      submodules: [
        { name: 'All Projects', slug: 'all-projects' },
        { name: 'Estimation', slug: 'estimation' },
        { name: 'BOQ', slug: 'boq' },
        { name: 'Tender', slug: 'tender' },
        { name: 'Timeline', slug: 'timeline' },
        { name: 'Milestones', slug: 'milestones' }
      ]
    },
    {
      name: 'Procurement',
      slug: 'procurement',
      icon: ShoppingCart,
      submodules: [
        { name: 'Dashboard', slug: 'dashboard' },
        { name: 'Purchase Requests', slug: 'purchase-requests' },
        { name: 'Purchase Orders', slug: 'purchase-orders' },
        { name: 'GRN', slug: 'grn' },
        { name: '3-Way Match', slug: 'three-way-match' },
        { name: 'Quotations', slug: 'quotations' },
        { name: 'Vendor Bills', slug: 'vendor-bills' },
        { name: 'Vendors', slug: 'vendors' },
        { name: 'Returns', slug: 'returns' },
        { name: 'Inventory', slug: 'inventory' },
        { name: 'Warehouse', slug: 'warehouse' }
      ]
    },

    {
      name: 'Resources',
      slug: 'resources',
      icon: Wrench,
      submodules: [
        { name: 'Overview', slug: 'overview' },
        { name: 'Assets', slug: 'assets' },
        { name: 'Machinery', slug: 'machinery' },
        { name: 'Fleet', slug: 'fleet' },
        { name: 'Scheduling', slug: 'allocations' },
        { name: 'Fuel Logs', slug: 'fuel-logs' },
        { name: 'Work Orders', slug: 'work-orders' }
      ]
    },
    {
      name: 'Users & HR',
      slug: 'hr',
      icon: Users2,
      submodules: [
        { name: 'Overview', slug: 'overview' },
        { name: 'Attendance', slug: 'attendance' },
        { name: 'Users & Roles', slug: 'users-roles' },
        { name: 'Payroll', slug: 'staff-payroll' },
        { name: 'Departments', slug: 'departments' },
        { name: 'Banks & Advances', slug: 'banks-advances' }
      ]
    },
    {
      name: 'Site Operations',
      slug: 'site-operations',
      icon: HardHat,
      submodules: [
        { name: 'DPR', slug: 'dpr' },
        { name: 'Site Diary', slug: 'site-diary' },
        { name: 'Work Orders', slug: 'work-orders' },
        { name: 'Safety', slug: 'safety' },
        { name: 'Quality', slug: 'quality' },
        { name: 'Incidents', slug: 'incidents' }
      ]
    },
    {
      name: 'Finance',
      slug: 'finance',
      icon: Receipt,
      submodules: [
        { name: 'Billing', slug: 'billing' },
        { name: 'Expenses', slug: 'expenses' },
        { name: 'Payments', slug: 'payments' },
        { name: 'Budget', slug: 'budget' },
        { name: 'Reports', slug: 'reports' }
      ]
    },
    {
      name: 'Documents',
      slug: 'documents',
      icon: FileText,
      submodules: [
        { name: 'Drawings', slug: 'drawings' },
        { name: 'Contracts', slug: 'contracts' },
        { name: 'BOQ Files', slug: 'boq-files' },
        { name: 'Site Photos', slug: 'site-photos' }
      ]
    },
    {
      name: 'Administration',
      slug: 'administration',
      icon: ShieldCheck,
      submodules: [
        { name: 'Notifications', slug: 'notifications' },
        { name: 'Calendar', slug: 'calendar' },
        { name: 'Audit Logs', slug: 'audit-logs' },
        { name: 'Roles & Permissions', slug: 'roles-permissions' }
      ]
    }
  ].filter((mod) => canOpenModule(mod.slug));

  const visibleModules = modules
    .filter((mod) => moduleAvailability[mod.slug] !== false)
    .map((mod) => {
      if (mod.slug !== 'dashboard' || moduleAvailability['ai-copilot'] !== false) return mod;
      return {
        ...mod,
        submodules: mod.submodules?.filter((sub) => sub.slug !== 'ai-copilot'),
      };
    });

  useEffect(() => {
    const pathParts = pathname.split('/').filter(Boolean);
    const activeModule = pathParts[0] === slug ? pathParts[1] : undefined;
    if (!activeModule || activeModule === 'settings') return;
    if (activeModule === 'dashboard' && pathParts[2] === 'ai-copilot' && moduleAvailability['ai-copilot'] === false) {
      router.replace(`/${slug}/settings?blocked=ai-copilot`);
      return;
    }
    if (moduleAvailability[activeModule] === false) {
      router.replace(`/${slug}/settings?blocked=${activeModule}`);
    }
  }, [moduleAvailability, pathname, router, slug]);

  return (
    <div className="flex h-screen overflow-hidden bg-background text-left">
      {/* Collapsible Sidebar Accordion - Manual Click Toggle for ERP */}
      <aside
        className={cn(
          "relative z-20 flex flex-col h-full bg-[#EDF2F9] dark:bg-card border-r border-border transition-all duration-300 ease-in-out select-none shrink-0",
          sidebarCollapsed ? "w-16" : "w-64"
        )}
      >
        {/* Branding header */}
        <div className="flex items-center gap-2.5 h-16 px-5 border-b border-border shrink-0 bg-[#EDF2F9] dark:bg-card">
          <Layers className="h-6 w-6 text-primary shrink-0 animate-pulse" />
          {!sidebarCollapsed && (
            <div className="flex flex-col text-left">
              <span className="font-black text-sm text-foreground tracking-wider leading-none">BuildIntegrity ERP</span>
              <span className="text-[9px] text-muted-foreground tracking-widest font-bold uppercase mt-1">Sydney Branch</span>
            </div>
          )}
        </div>

        {/* Scrollable Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-2 overflow-y-auto min-h-0">
          {/* Expanded modules lists */}
          {visibleModules.map((mod) => {
            const Icon = mod.icon;
            const isOpen = expanded[mod.slug];
            const isGroupActive = pathname.startsWith(`/${slug}/${mod.slug}`);

            return (
              <div key={mod.slug} className="space-y-1">
                {/* Module title toggle item */}
                <button
                  onClick={() => handleModuleClick(mod)}
                  className={cn(
                    "flex items-center justify-between w-full px-3 py-2.5 text-xs font-bold rounded-lg hover:bg-secondary transition-all",
                    isGroupActive ? "text-primary" : "text-muted-foreground"
                  )}
                  title={sidebarCollapsed ? mod.name : undefined}
                >
                  <div className="flex items-center gap-3 truncate">
                    <Icon className="h-4.5 w-4.5 shrink-0" />
                    {!sidebarCollapsed && <span className="truncate">{mod.name}</span>}
                  </div>
                  {!sidebarCollapsed && mod.submodules && mod.submodules.length > 0 && (
                    isOpen ? <ChevronDown className="h-3.5 w-3.5 text-muted-foreground shrink-0" /> : <ChevronRight className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  )}
                </button>

                {/* Submodules lists accordion */}
                {isOpen && !sidebarCollapsed && mod.submodules && mod.submodules.length > 0 && (
                  <div className="pl-9 space-y-1 animate-submodule-slide text-[11px] font-medium border-l border-border/80 ml-5">
                    {mod.submodules.map((sub) => {
                      const subPath = `/${slug}/${mod.slug}/${sub.slug}`;
                      const isSubActive = pathname === subPath;

                      return (
                        <Link
                          key={sub.slug}
                          href={subPath}
                          className={cn(
                            "block py-1.5 px-3 rounded hover:bg-secondary transition-all truncate",
                            isSubActive ? "text-primary font-bold bg-primary/5" : "text-muted-foreground"
                          )}
                        >
                          {sub.name}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}

          <Link
            href={`/${slug}/my-meetings`}
            className={cn(
              "group flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold transition-all duration-150",
              pathname === `/${slug}/my-meetings`
                ? "bg-primary text-primary-foreground shadow-md shadow-primary/10"
                : "text-muted-foreground hover:bg-secondary hover:text-foreground"
            )}
            title={sidebarCollapsed ? 'My Meetings' : undefined}
          >
            <CalendarDays className="h-4.5 w-4.5 shrink-0" />
            {!sidebarCollapsed && <span>My Meetings</span>}
          </Link>

          {/* STANDALONE SETTINGS PAGE LINK (TOP LEVEL ON SIDEBAR) */}
          <Link
            href={`/${slug}/settings`}
            className={cn(
              "group flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold transition-all duration-150",
              pathname === `/${slug}/settings`
                ? "bg-primary text-primary-foreground shadow-md shadow-primary/10"
                : "text-muted-foreground hover:bg-secondary hover:text-foreground"
            )}
            title={sidebarCollapsed ? 'Settings' : undefined}
          >
            <Settings className="h-4.5 w-4.5 shrink-0" />
            {!sidebarCollapsed && <span>Settings</span>}
          </Link>
        </nav>

        {/* Sidebar Footer Controls */}
        <div className="p-3 border-t border-border shrink-0 bg-[#EDF2F9]/80 dark:bg-card/60 space-y-2 text-xs">
          <div className="space-y-1">
            {/* Support */}
            <button
              onClick={() => alert('Launching direct support ticket window...')}
              className="flex items-center gap-3 w-full px-3 py-1.5 text-muted-foreground hover:text-foreground text-[11px] font-semibold text-left rounded"
            >
              <HelpCircle className="h-4.5 w-4.5 text-muted-foreground shrink-0" />
              {!sidebarCollapsed && <span>Support</span>}
            </button>


          </div>

          {/* Manual Toggle sidebar collapsed state */}
          <button
            onClick={toggleSidebar}
            className="flex items-center justify-center w-full py-1 text-[10px] font-bold rounded-lg border border-border bg-background hover:bg-secondary text-muted-foreground hover:text-foreground transition-all cursor-pointer"
          >
            {sidebarCollapsed ? (
              <ChevronRight className="h-4.5 w-4.5" />
            ) : (
              <div className="flex items-center gap-2">
                <ChevronLeft className="h-4.5 w-4.5" />
                <span>Collapse Navigation</span>
              </div>
            )}
          </button>
        </div>
      </aside>

      {/* Main content viewport */}
      <div className="relative flex flex-col flex-1 overflow-hidden bg-background">
        <Topbar />
        <main className="flex-1 p-6 md:p-8 overflow-y-auto min-h-0 bg-[#EDF2F9] dark:bg-background">
          <div className="max-w-7xl mx-auto w-full space-y-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}

// Layout Dashboard placeholder icon
function LayoutDashboardIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect width="7" height="9" x="3" y="3" rx="1" />
      <rect width="7" height="5" x="14" y="3" rx="1" />
      <rect width="7" height="9" x="14" y="10" rx="1" />
      <rect width="7" height="5" x="3" y="16" rx="1" />
    </svg>
  );
}
