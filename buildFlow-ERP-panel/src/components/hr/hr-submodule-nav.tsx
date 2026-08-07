'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useParams } from 'next/navigation';
import { LayoutDashboard, Users, Building2, Landmark, ShieldCheck, Calendar } from 'lucide-react';
import { cn } from '@/lib/utils';

export function HrSubmoduleNav() {
  const pathname = usePathname();
  const params = useParams();
  const slug = (params.orgSlug as string) || 'buildco';

  const tabs = [
    { name: 'Overview', href: `/${slug}/hr/overview`, icon: LayoutDashboard },
    { name: 'Staff & Payroll', href: `/${slug}/hr/staff-payroll`, icon: Users },
    { name: 'Departments', href: `/${slug}/hr/departments`, icon: Building2 },
    { name: 'Leave & Holidays', href: `/${slug}/hr/leave`, icon: Calendar },
    { name: 'Banks & Advances', href: `/${slug}/hr/banks-advances`, icon: Landmark },
    { name: 'Roles', href: `/${slug}/hr/users-roles`, icon: ShieldCheck },
  ];

  return (
    <div className="flex items-center gap-2 bg-muted/60 p-1.5 rounded-xl border border-border w-fit mb-6 flex-wrap">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = pathname.startsWith(tab.href);
        return (
          <Link
            key={tab.name}
            href={tab.href}
            className={cn(
              'flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg transition-all',
              isActive
                ? 'bg-teal-700 text-white shadow-md font-extrabold'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted'
            )}
          >
            <Icon className="w-4 h-4" />
            {tab.name}
          </Link>
        );
      })}
    </div>
  );
}
