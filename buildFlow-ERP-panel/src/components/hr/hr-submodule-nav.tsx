'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useParams } from 'next/navigation';
import { LayoutDashboard, UserPlus, Users, Building2, Landmark, CalendarCheck } from 'lucide-react';
import { cn } from '@/lib/utils';

export function HrSubmoduleNav() {
  const pathname = usePathname();
  const params = useParams();
  const slug = (params.orgSlug as string) || 'buildco';

  const tabs = [
    { name: 'Overview', href: `/${slug}/hr/overview`, icon: LayoutDashboard },
    { name: 'Attendance', href: `/${slug}/hr/attendance`, icon: CalendarCheck },
    { name: 'Users & Roles', href: `/${slug}/hr/users-roles`, icon: UserPlus },
    { name: 'Payroll', href: `/${slug}/hr/staff-payroll`, icon: Users },
    { name: 'Departments', href: `/${slug}/hr/departments`, icon: Building2 },
    { name: 'Banks & Advances', href: `/${slug}/hr/banks-advances`, icon: Landmark },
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
              "flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg transition-all",
              isActive
                ? "bg-teal-700 text-white shadow-md font-extrabold"
                : "text-muted-foreground hover:text-foreground hover:bg-muted"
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
