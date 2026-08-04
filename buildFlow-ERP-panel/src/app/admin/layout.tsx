'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSaaS, usePermission } from '@/lib/rbac/permissions';
import { useLayoutStore } from '@/store/layout.store';
import { Topbar } from '@/components/layout/topbar';
import {
  Layers,
  LayoutDashboard,
  Inbox,
  Building2,
  Lock,
  ArrowLeft,
  UserPlus,
  Calendar,
  PencilRuler,
  ChevronLeft,
  ChevronRight,
  Sun,
  Moon,
  CreditCard,
  ChevronDown,
  Activity,
  FlaskConical,
  Receipt,
  AlertCircle,
  Clock,
  FileText,
  Package,
  RotateCcw,
  Scroll,
  Webhook,
  Settings2,
  Sparkles
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { SuperAdminAiDrawer } from '@/components/admin/super-admin-ai-drawer';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { role } = useSaaS();
  const { isSuperAdmin } = usePermission();
  const [isHovered, setIsHovered] = useState(false);
  const isExpanded = isHovered;

  const [darkMode, setDarkMode] = useState(false);
  const [paymentsOpen, setPaymentsOpen] = useState(false);
  const [isAiDrawerOpen, setIsAiDrawerOpen] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setDarkMode(document.documentElement.classList.contains('dark'));
    }
  }, []);

  const toggleDarkMode = () => {
    if (darkMode) {
      document.documentElement.classList.remove('dark');
      setDarkMode(false);
    } else {
      document.documentElement.classList.add('dark');
      setDarkMode(true);
    }
  };

  const navigation = [
    { name: 'SaaS Platform Stats', href: '/admin', icon: LayoutDashboard },
    { name: 'Website Builder', href: '/admin/cms', icon: PencilRuler },
    { name: 'Enquiries (BillBook)', href: '/admin/enquiries', icon: Inbox },
    { name: 'Tenant Companies', href: '/admin/companies', icon: Building2 },
    { name: 'New User Data', href: '/admin/signups', icon: UserPlus },
    { name: 'Demo Schedules', href: '/admin/demos', icon: Calendar },
  ];

  const paymentSubNav = [
    { name: 'Active Subscriptions', href: '/admin/payments/active-subscriptions', icon: Activity },
    { name: 'Trial Companies', href: '/admin/payments/trial-companies', icon: FlaskConical },
    { name: 'Transactions', href: '/admin/payments/transactions', icon: Receipt },
    { name: 'Failed Payments', href: '/admin/payments/failed-payments', icon: AlertCircle },
    { name: 'Pending Payments', href: '/admin/payments/pending-payments', icon: Clock },
    { name: 'Invoices', href: '/admin/payments/invoices', icon: FileText },
    { name: 'Plans', href: '/admin/payments/plans', icon: Package },
    { name: 'Refunds', href: '/admin/payments/refunds', icon: RotateCcw },
    { name: 'Payment Logs', href: '/admin/payments/payment-logs', icon: Scroll },
    { name: 'Razorpay Webhooks', href: '/admin/payments/razorpay-webhooks', icon: Webhook },
    { name: 'Billing Settings', href: '/admin/payments/billing-settings', icon: Settings2 },
  ];

  const isPaymentsActive = pathname.startsWith('/admin/payments');

  // RBAC Access lock for the Admin workspace
  if (!isSuperAdmin) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-center select-none">
        <div className="max-w-md bg-card border border-border rounded-xl shadow-xl p-8 space-y-6">
          <div className="h-12 w-12 rounded-full bg-red-500/10 text-red-500 flex items-center justify-center mx-auto border border-red-500/20">
            <Lock className="h-6 w-6" />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-bold text-foreground">SaaS Admin Clearance Required</h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Your simulated role <span className="font-semibold text-amber-500">"{role}"</span> does not have authorization to view platform control pages.
            </p>
          </div>
          
          <div className="border border-dashed border-border rounded-lg p-4 bg-secondary/20 text-xs text-left space-y-2">
            <p className="font-semibold text-foreground">SaaS Super Admin Clearance:</p>
            <p className="text-muted-foreground leading-relaxed">
              Sign in with a <strong className="text-primary">SaaS Super Admin</strong> account to access platform controls and Website Builder.
            </p>
          </div>

          <div className="flex gap-4 pt-2">
            <Link
              href="/buildco"
              className="flex-1 flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-primary text-primary-foreground hover:bg-primary/95 transition-all shadow-md shadow-primary/10"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>BuildCo Workspace</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Admin Sidebar - Hover to open, leave to close */}
      <aside
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className={cn(
          "flex flex-col h-full bg-card border-r border-border select-none shrink-0 transition-all duration-300 ease-in-out z-30 shadow-lg",
          isExpanded ? "w-64" : "w-16"
        )}
      >
        <div className="flex items-center gap-2 h-16 px-4 border-b border-border text-left shrink-0">
          <Layers className="h-6 w-6 text-primary shrink-0" />
          {isExpanded && (
            <span className="font-black text-lg text-foreground tracking-wider truncate">
              BuildFlow <span className="text-[9px] text-primary px-1.5 py-0.5 rounded bg-primary/10 border border-primary/20">Admin</span>
            </span>
          )}
        </div>

        <nav className="flex-1 px-3 py-6 space-y-1 overflow-y-auto min-h-0">
          {navigation.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;

            return (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  "group flex items-center gap-3 px-3 py-2.5 rounded-md text-xs font-semibold transition-all duration-200 text-left",
                  isActive
                    ? "bg-primary text-primary-foreground shadow-md shadow-primary/15"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                )}
                title={!isExpanded ? item.name : undefined}
              >
                <Icon className={cn("h-4 w-4 shrink-0", isActive ? "text-primary-foreground" : "group-hover:text-primary")} />
                {isExpanded && <span className="truncate">{item.name}</span>}
              </Link>
            );
          })}

          {/* Payments & Subscription Section */}
          <div className="space-y-0.5 pt-1">
            <button
              onClick={() => { if (isExpanded) setPaymentsOpen(p => !p); }}
              className={cn(
                "group flex items-center justify-between w-full px-3 py-2.5 rounded-md text-xs font-semibold transition-all duration-200 text-left",
                isPaymentsActive
                  ? "bg-primary/10 text-primary border border-primary/20"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              )}
              title={!isExpanded ? 'Payments & Subscription' : undefined}
            >
              <div className="flex items-center gap-3">
                <CreditCard className={cn("h-4 w-4 shrink-0", isPaymentsActive ? "text-primary" : "group-hover:text-primary")} />
                {isExpanded && <span className="truncate">Payments & Subscription</span>}
              </div>
              {isExpanded && (
                <ChevronDown className={cn("h-3.5 w-3.5 shrink-0 transition-transform duration-200", (paymentsOpen || isPaymentsActive) ? "rotate-180" : "")} />
              )}
            </button>

            {/* Sub-links */}
            {isExpanded && (paymentsOpen || isPaymentsActive) && (
              <div className="pl-3 ml-4 border-l border-border/70 space-y-0.5 py-1">
                {paymentSubNav.map((item) => {
                  const isActive = pathname === item.href || pathname.startsWith(item.href);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "flex items-center gap-2 px-2.5 py-1.5 rounded text-[11px] font-medium transition-all truncate",
                        isActive
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                      )}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{item.name}</span>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </nav>

        {/* Footer Back Link & Theme Switcher */}
        <div className="p-3 border-t border-border shrink-0 space-y-1.5">
          <Link
            href="/buildco"
            className={cn(
              "flex items-center justify-center gap-2 w-full py-2 text-xs font-medium rounded-md border border-border bg-background hover:bg-secondary text-muted-foreground hover:text-foreground transition-all truncate",
              !isExpanded && "px-0"
            )}
            title={!isExpanded ? "Go to App Workspace" : undefined}
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />
            {isExpanded && <span className="truncate">Go to App Workspace</span>}
          </Link>

          <button
            onClick={toggleDarkMode}
            className={cn(
              "flex items-center gap-2.5 w-full px-3 py-1.5 text-xs font-semibold rounded-md border border-border bg-background hover:bg-secondary text-muted-foreground hover:text-foreground transition-all cursor-pointer text-left truncate",
              !isExpanded && "justify-center px-0"
            )}
            title={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
          >
            {darkMode ? (
              <>
                <Sun className="h-4 w-4 text-amber-500 shrink-0" />
                {isExpanded && <span className="truncate">Light Mode</span>}
              </>
            ) : (
              <>
                <Moon className="h-4 w-4 text-muted-foreground shrink-0" />
                {isExpanded && <span className="truncate">Dark Mode</span>}
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Main content wrapper */}
      <div className="relative flex flex-col flex-1 overflow-y-auto">
        <Topbar />
        <main className="flex-1 p-6 md:p-8 overflow-y-auto">
          <div className="max-w-7xl mx-auto w-full">
            {children}
          </div>
        </main>
      </div>

      {/* Floating Super Admin AI Trigger Button */}
      <button
        onClick={() => setIsAiDrawerOpen(true)}
        className="fixed bottom-6 right-6 z-45 px-4 py-3 rounded-full bg-[#0F4C81] text-white hover:bg-[#0C3B65] shadow-2xl hover:scale-105 active:scale-95 transition-all flex items-center gap-2 cursor-pointer font-bold text-xs uppercase tracking-wider border border-white/10"
        title="Open Super Admin AI Assistant"
      >
        <Sparkles className="h-4 w-4 animate-pulse text-amber-300" />
        <span>Super Admin AI</span>
      </button>

      {/* Super Admin AI Drawer */}
      <SuperAdminAiDrawer isOpen={isAiDrawerOpen} onClose={() => setIsAiDrawerOpen(false)} />
    </div>
  );
}
