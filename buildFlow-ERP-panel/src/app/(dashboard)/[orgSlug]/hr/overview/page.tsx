'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { HrSubmoduleNav } from '@/components/hr/hr-submodule-nav';
import { 
  Users, UserCheck, DollarSign, Landmark, TrendingUp, ShieldCheck, Clock, ArrowRight, UserPlus
} from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';

export default function OverviewSubmodulePage() {
  const params = useParams();
  const slug = (params.orgSlug as string) || 'buildco';

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      {/* TOP HR NAVIGATION TABS (Overview, Users & Roles, Staff & Payroll, Departments, Banks & Advances) */}
      <HrSubmoduleNav />

      <PageHeader
        title="HR Management Overview"
        description="High-level dashboard overview of company workforce numbers, active shift attendance, monthly payroll commitments, and bank liquidity."
      />

      {/* KPI METRICS CARDS */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="p-5 rounded-2xl border border-border bg-card shadow-sm space-y-1 hover:border-primary/40 transition-all">
          <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Total Staff Workforce</span>
          <div className="text-3xl font-black text-foreground">5 Members</div>
          <p className="text-[11px] text-muted-foreground">Active in database</p>
        </div>
        
        <div className="p-5 rounded-2xl border border-border bg-card shadow-sm space-y-1 hover:border-emerald-500/40 transition-all">
          <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Present Today</span>
          <div className="text-3xl font-black text-emerald-600">4 Staff</div>
          <p className="text-[11px] text-emerald-600/80 font-medium">80% attendance rate</p>
        </div>
        
        <div className="p-5 rounded-2xl border border-border bg-card shadow-sm space-y-1 hover:border-primary/40 transition-all">
          <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Total Monthly Salary Roll</span>
          <div className="text-3xl font-black text-primary">₹ 2,68,000</div>
          <p className="text-[11px] text-muted-foreground">Base commitments</p>
        </div>
        
        <div className="p-5 rounded-2xl border border-border bg-card shadow-sm space-y-1 hover:border-teal-500/40 transition-all">
          <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Bank Account Liquidity</span>
          <div className="text-3xl font-black text-teal-600">₹ 49,86,027.31</div>
          <p className="text-[11px] text-teal-600/80 font-medium">Virtual cash balance</p>
        </div>
      </div>

      {/* QUICK ACCESS CARDS */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="p-6 rounded-2xl border border-border bg-card shadow-sm space-y-3 hover:border-primary/40 transition-all">
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold">
            <UserPlus className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-foreground">Users & Roles</h3>
            <p className="text-xs text-muted-foreground">Add new staff members, set salary terms, country-state-city address, bank details, and dynamic custom roles.</p>
          </div>
          <Link
            href={`/${slug}/hr/users-roles`}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline pt-2"
          >
            Manage Users & Roles <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="p-6 rounded-2xl border border-border bg-card shadow-sm space-y-3 hover:border-emerald-500/40 transition-all">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center font-bold">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-foreground">Staff & Attendance</h3>
            <p className="text-xs text-muted-foreground">Mark daily attendance, overtime/fine, review monthly attendance logs, and disburse payroll.</p>
          </div>
          <Link
            href={`/${slug}/hr/staff-payroll`}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 hover:underline pt-2"
          >
            Open Staff & Payroll <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="p-6 rounded-2xl border border-border bg-card shadow-sm space-y-3 hover:border-teal-500/40 transition-all">
          <div className="w-10 h-10 rounded-xl bg-teal-500/10 text-teal-600 flex items-center justify-center font-bold">
            <Landmark className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-foreground">Banks & Advances</h3>
            <p className="text-xs text-muted-foreground">Virtual bank account balances, deposit cash, issue employee advances, and inspect IN/OUT transaction logs.</p>
          </div>
          <Link
            href={`/${slug}/hr/banks-advances`}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-600 hover:underline pt-2"
          >
            Open Banks & Advances <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
