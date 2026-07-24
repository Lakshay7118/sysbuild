'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSaaS, usePermission } from '@/lib/rbac/permissions';
import { Topbar } from '@/components/layout/topbar';
import {
  Layers,
  LayoutDashboard,
  Inbox,
  Building2,
  Lock,
  ArrowLeft,
  UserPlus,
  Calendar
} from 'lucide-react';
import { cn } from '@/lib/utils';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { role } = useSaaS();
  const { isSuperAdmin } = usePermission();

  const navigation = [
    { name: 'SaaS Platform Stats', href: '/admin', icon: LayoutDashboard },
    { name: 'Enquiries (BillBook)', href: '/admin/enquiries', icon: Inbox },
    { name: 'Tenant Companies', href: '/admin/companies', icon: Building2 },
    { name: 'New User Data', href: '/admin/signups', icon: UserPlus },
    { name: 'Demo Schedules', href: '/admin/demos', icon: Calendar },
  ];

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
            <p className="font-semibold text-foreground">To bypass this lock:</p>
            <p className="text-muted-foreground leading-relaxed">
              Use the <strong className="text-amber-500">Simulate Role Switcher</strong> dropdown at the top right of the screen (or visit the public landing page to switch) and select <strong className="text-primary">"SaaS Super Admin"</strong>.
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
      {/* Admin Sidebar */}
      <aside className="w-64 flex flex-col h-full bg-card border-r border-border select-none shrink-0">
        <div className="flex items-center gap-2 h-16 px-6 border-b border-border text-left">
          <Layers className="h-6 w-6 text-primary" />
          <span className="font-black text-lg text-foreground tracking-wider">BuildFlow <span className="text-[9px] text-primary px-1.5 py-0.5 rounded bg-primary/10 border border-primary/20">Admin</span></span>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto">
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
              >
                <Icon className={cn("h-4 w-4 shrink-0", isActive ? "text-primary-foreground" : "group-hover:text-primary")} />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>

        {/* Back Link */}
        <div className="p-4 border-t border-border">
          <Link
            href="/buildco"
            className="flex items-center justify-center gap-2 w-full py-2 text-xs font-medium rounded-md border border-border bg-background hover:bg-secondary text-muted-foreground hover:text-foreground transition-all"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Go to App Workspace</span>
          </Link>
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
    </div>
  );
}
