'use client';

import React, { useEffect, useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { HrSubmoduleNav } from '@/components/hr/hr-submodule-nav';
import {
  Users, UserCheck, DollarSign, Landmark, TrendingUp, Clock, ArrowRight, UserPlus, CalendarCheck, AlertCircle, Loader2
} from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { cn } from '@/lib/utils';

interface DashboardStats {
  employeeCount: number;
  pendingLeaves: number;
  activeEmployees: number;
}

interface BankSummary {
  totalBalance: number;
  totalAdvanceOutstanding: number;
}

interface OverviewData {
  stats: DashboardStats;
  bankSummary: BankSummary;
  monthlySalaryRoll: number;
  presentToday: number;
  loading: boolean;
  error: string;
}

function getCompanyDate(timeZone = 'Asia/Kolkata') {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

async function readJson(res: Response) {
  const payload = await res.json().catch(() => null);
  if (!res.ok || payload?.success === false) return null;
  return payload?.data ?? payload;
}

export default function OverviewSubmodulePage() {
  const params = useParams();
  const slug = (params.orgSlug as string) || 'buildco';

  const [data, setData] = useState<OverviewData>({
    stats: { employeeCount: 0, pendingLeaves: 0, activeEmployees: 0 },
    bankSummary: { totalBalance: 0, totalAdvanceOutstanding: 0 },
    monthlySalaryRoll: 0,
    presentToday: 0,
    loading: true,
    error: '',
  });

  useEffect(() => {
    let mounted = true;

    async function fetchAll() {
      try {
        const today = getCompanyDate();
        const now = new Date();
        const month = now.getMonth() + 1;
        const year = now.getFullYear();

        const [dashRes, bankRes, payrollRes, attendanceRes] = await Promise.all([
          fetch('/api/hr/dashboard', { cache: 'no-store' }).then(readJson),
          fetch('/api/hr/banks', { cache: 'no-store' }).then(readJson),
          fetch(`/api/hr/payroll?month=${month}&year=${year}`, { cache: 'no-store' }).then(readJson),
          fetch(`/api/hr/attendance?startDate=${today}&endDate=${today}`, { cache: 'no-store' }).then(readJson),
        ]);

        if (!mounted) return;

        const stats: DashboardStats = {
          employeeCount: dashRes?.employeeCount ?? 0,
          pendingLeaves: dashRes?.pendingLeaves ?? 0,
          activeEmployees: dashRes?.activeEmployees ?? 0,
        };

        const bankSummary: BankSummary = {
          totalBalance: Number(bankRes?.summary?.totalBalance ?? 0),
          totalAdvanceOutstanding: Number(bankRes?.summary?.totalAdvanceOutstanding ?? 0),
        };

        const payrollArr = Array.isArray(payrollRes) ? payrollRes : [];
        const monthlySalaryRoll = payrollArr.reduce(
          (sum: number, p: any) => sum + Number(p.basicSalary ?? 0),
          0
        );

        const attendanceArr = Array.isArray(attendanceRes) ? attendanceRes : [];
        const presentToday = attendanceArr.filter(
          (a: any) => a.status === 'PRESENT'
        ).length;

        setData({ stats, bankSummary, monthlySalaryRoll, presentToday, loading: false, error: '' });
      } catch (err: any) {
        if (mounted) {
          setData((prev) => ({ ...prev, loading: false, error: err.message || 'Failed to load HR data' }));
        }
      }
    }

    fetchAll();
    return () => { mounted = false; };
  }, []);

  const { stats, bankSummary, monthlySalaryRoll, presentToday, loading, error } = data;

  const attendanceRate = stats.employeeCount > 0
    ? Math.round((presentToday / stats.employeeCount) * 100)
    : 0;

  const kpiCards = [
    {
      label: 'Total Staff Workforce',
      value: loading ? '—' : `${stats.employeeCount} Members`,
      sub: loading ? 'Loading...' : `${stats.activeEmployees} active in database`,
      color: 'text-primary',
      borderHover: 'hover:border-primary/40',
    },
    {
      label: 'Present Today',
      value: loading ? '—' : `${presentToday} Staff`,
      sub: loading ? 'Loading...' : `${attendanceRate}% attendance rate`,
      color: 'text-emerald-600',
      borderHover: 'hover:border-emerald-500/40',
    },
    {
      label: 'Total Monthly Salary Roll',
      value: loading ? '—' : `₹ ${monthlySalaryRoll.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`,
      sub: loading ? 'Loading...' : 'Base commitments (current month)',
      color: 'text-primary',
      borderHover: 'hover:border-primary/40',
    },
    {
      label: 'Bank Account Liquidity',
      value: loading ? '—' : `₹ ${bankSummary.totalBalance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`,
      sub: loading ? 'Loading...' : `₹ ${bankSummary.totalAdvanceOutstanding.toLocaleString('en-IN')} advances outstanding`,
      color: 'text-teal-600',
      borderHover: 'hover:border-teal-500/40',
    },
  ];

  const quickLinks = [
    {
      icon: UserPlus,
      title: 'Users & Roles',
      desc: 'Add new staff members, set salary terms, country-state-city address, bank details, and dynamic custom roles.',
      href: `/${slug}/hr/users-roles`,
      linkText: 'Manage Users & Roles',
      color: 'bg-primary/10 text-primary',
      linkColor: 'text-primary',
    },
    {
      icon: Users,
      title: 'Staff & Attendance',
      desc: 'Mark daily attendance, overtime/fine, review monthly attendance logs, and disburse payroll.',
      href: `/${slug}/hr/staff-payroll`,
      linkText: 'Open Staff & Payroll',
      color: 'bg-emerald-500/10 text-emerald-600',
      linkColor: 'text-emerald-600',
    },
    {
      icon: Landmark,
      title: 'Banks & Advances',
      desc: 'Virtual bank account balances, deposit cash, issue employee advances, and inspect IN/OUT transaction logs.',
      href: `/${slug}/hr/banks-advances`,
      linkText: 'Open Banks & Advances',
      color: 'bg-teal-500/10 text-teal-600',
      linkColor: 'text-teal-600',
    },
    {
      icon: CalendarCheck,
      title: 'Daily Attendance',
      desc: 'Mark and review employee attendance. Track check-in, check-out, overtime, fines, and leaves.',
      href: `/${slug}/hr/attendance`,
      linkText: 'Open Attendance',
      color: 'bg-blue-500/10 text-blue-600',
      linkColor: 'text-blue-600',
    },
    {
      icon: TrendingUp,
      title: 'Departments',
      desc: 'Configure departments, assign shifts, set weekly offs, and configure leave policies per department.',
      href: `/${slug}/hr/departments`,
      linkText: 'Manage Departments',
      color: 'bg-violet-500/10 text-violet-600',
      linkColor: 'text-violet-600',
    },
    {
      icon: Clock,
      title: 'Leave Management',
      desc: 'Review and manage employee leave requests, paid leave balances, and approval workflows.',
      href: `/${slug}/hr/leave`,
      linkText: 'View Leaves',
      color: 'bg-amber-500/10 text-amber-600',
      linkColor: 'text-amber-600',
    },
  ];

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      {/* TOP HR NAVIGATION TABS */}
      <HrSubmoduleNav />

      <PageHeader
        title="HR Management Overview"
        description="High-level dashboard overview of company workforce numbers, active shift attendance, monthly payroll commitments, and bank liquidity."
      />

      {/* Error Banner */}
      {error && (
        <div className="flex items-center gap-2 p-3 rounded-xl border border-rose-500/20 bg-rose-500/10 text-rose-600 text-xs font-semibold">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}

      {/* KPI METRICS CARDS */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpiCards.map((card) => (
          <div
            key={card.label}
            className={cn(
              'p-5 rounded-2xl border border-border bg-card shadow-sm space-y-1 transition-all',
              card.borderHover
            )}
          >
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
              {card.label}
            </span>
            <div className={cn('text-2xl font-black', card.color)}>
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
              ) : (
                card.value
              )}
            </div>
            <p className="text-[11px] text-muted-foreground">{card.sub}</p>
          </div>
        ))}
      </div>

      {/* PENDING LEAVES ALERT */}
      {!loading && stats.pendingLeaves > 0 && (
        <div className="flex items-center gap-3 p-4 rounded-xl border border-amber-500/20 bg-amber-500/10">
          <Clock className="w-4 h-4 text-amber-600 shrink-0" />
          <span className="text-xs font-semibold text-amber-700">
            <strong>{stats.pendingLeaves} leave request{stats.pendingLeaves > 1 ? 's' : ''}</strong> pending approval
          </span>
          <Link href={`/${slug}/hr/leave`} className="ml-auto text-xs font-bold text-amber-700 hover:underline flex items-center gap-1">
            Review <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

      {/* QUICK ACCESS CARDS */}
      <div>
        <h3 className="text-sm font-extrabold text-foreground mb-4">Quick Access</h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {quickLinks.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="p-6 rounded-2xl border border-border bg-card shadow-sm space-y-3 hover:border-border/80 hover:shadow-md transition-all"
              >
                <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center font-bold', item.color)}>
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-foreground">{item.title}</h3>
                  <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{item.desc}</p>
                </div>
                <Link
                  href={item.href}
                  className={cn('inline-flex items-center gap-1.5 text-xs font-bold hover:underline pt-2', item.linkColor)}
                >
                  {item.linkText} <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
