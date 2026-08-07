'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { HrSubmoduleNav } from '@/components/hr/hr-submodule-nav';
import { formatCurrency } from '@/lib/utils';
import { 
  DollarSign, Download, TrendingUp, Clock, Users, Calendar, Loader2, RefreshCw, PlusCircle
} from 'lucide-react';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { useParams } from 'next/navigation';

interface RealPayrollRecord {
  id: string;
  month: number;
  year: number;
  periodLabel?: string;
  basicSalary: number;
  grossSalary?: number;
  allowances: number;
  deductions: number;
  overtimeAmount?: number;
  fineDeductions?: number;
  advanceDeducted?: number;
  netSalary: number;
  netPay?: number;
  status: string;
  paidAt?: string | null;
  employee?: {
    id: string;
    name: string;
    employeeCode: string;
    department?: { name: string } | null;
  };
}

async function readJson(res: Response) {
  const p = await res.json().catch(() => null);
  if (!res.ok || p?.success === false) throw new Error(p?.error?.message ?? 'Request failed');
  return p?.data ?? p;
}

export default function PayrollPage() {
  const params = useParams();
  const orgSlug = (params?.orgSlug as string) || '';

  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());

  const [payrolls, setPayrolls] = useState<RealPayrollRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [generating, setGenerating] = useState(false);

  const fetchPayroll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetch(`/api/hr/payroll?month=${selectedMonth}&year=${selectedYear}`, { cache: 'no-store' }).then(readJson);
      setPayrolls(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch payroll data');
    } finally {
      setLoading(false);
    }
  }, [selectedMonth, selectedYear]);

  useEffect(() => {
    fetchPayroll();
  }, [fetchPayroll]);

  const handleGenerateAll = async () => {
    setGenerating(true);
    try {
      await fetch('/api/hr/payroll/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ month: selectedMonth, year: selectedYear }),
      }).then(readJson);
      await fetchPayroll();
    } catch (err: any) {
      alert(err.message || 'Failed to generate payrolls');
    } finally {
      setGenerating(false);
    }
  };

  const handleExportPayslip = (rec: RealPayrollRecord) => {
    const empName = rec.employee?.name || 'Employee';
    const amount = formatCurrency(Number(rec.netPay ?? rec.netSalary ?? 0));
    alert(`Payslip Statement for ${empName}\nPeriod: ${rec.periodLabel || `${rec.month}/${rec.year}`}\nNet Pay: ${amount}`);
  };

  const totalPayroll = payrolls.reduce((acc, r) => acc + Number(r.netPay ?? r.netSalary ?? 0), 0);
  const paidTotal = payrolls.filter(r => (r.status || '').toLowerCase() === 'paid').reduce((acc, r) => acc + Number(r.netPay ?? r.netSalary ?? 0), 0);
  const pendingTotal = payrolls.filter(r => (r.status || '').toLowerCase() !== 'paid').reduce((acc, r) => acc + Number(r.netPay ?? r.netSalary ?? 0), 0);
  const avgSalary = payrolls.length > 0 ? totalPayroll / payrolls.length : 0;

  const summaryCards = [
    { label: 'Total Payroll', value: formatCurrency(totalPayroll), icon: DollarSign, color: 'text-primary' },
    { label: 'Paid', value: formatCurrency(paidTotal), icon: TrendingUp, color: 'text-emerald-500' },
    { label: 'Pending', value: formatCurrency(pendingTotal), icon: Clock, color: 'text-amber-500' },
    { label: 'Avg. Salary', value: formatCurrency(Math.round(avgSalary)), icon: Users, color: 'text-teal-500' },
  ];

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Payroll Overview"
        description="View real-time salary breakdowns, overtime, advance deductions, and payslips."
        actions={
          <div className="flex items-center gap-2">
            <button
              onClick={handleGenerateAll}
              disabled={generating}
              className="px-3.5 py-2 text-xs font-bold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 flex items-center gap-2 transition-all cursor-pointer"
            >
              {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <PlusCircle className="h-4 w-4" />}
              Generate All Drafts
            </button>
            <Link
              href={`/${orgSlug}/hr/staff-payroll`}
              className="px-3.5 py-2 text-xs font-bold rounded-lg border border-border bg-card hover:bg-secondary flex items-center gap-2 transition-all"
            >
              Staff Payroll Manager &rarr;
            </Link>
          </div>
        }
      />

      <HrSubmoduleNav />

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="p-5 rounded-xl border border-border bg-card shadow-sm flex items-center gap-4">
              <div className={cn("h-10 w-10 rounded-lg bg-secondary/50 flex items-center justify-center", card.color)}>
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">{card.label}</span>
                <span className="text-lg font-black text-foreground">{card.value}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Controls & Selectors */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl border border-border bg-card shadow-sm">
        <div className="flex items-center gap-3">
          <Calendar className="h-4 w-4 text-muted-foreground" />
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(Number(e.target.value))}
            className="px-3 py-2 text-xs rounded-lg border border-border bg-background text-foreground focus:outline-none"
          >
            {[
              { m: 1, name: 'January' }, { m: 2, name: 'February' }, { m: 3, name: 'March' },
              { m: 4, name: 'April' }, { m: 5, name: 'May' }, { m: 6, name: 'June' },
              { m: 7, name: 'July' }, { m: 8, name: 'August' }, { m: 9, name: 'September' },
              { m: 10, name: 'October' }, { m: 11, name: 'November' }, { m: 12, name: 'December' }
            ].map(x => (
              <option key={x.m} value={x.m}>{x.name}</option>
            ))}
          </select>
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            className="px-3 py-2 text-xs rounded-lg border border-border bg-background text-foreground focus:outline-none"
          >
            {[2024, 2025, 2026, 2027].map(y => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
          <button
            onClick={fetchPayroll}
            className="p-2 rounded-lg border border-border bg-background hover:bg-secondary transition-all cursor-pointer"
            title="Refresh"
          >
            <RefreshCw className={cn("h-4 w-4 text-muted-foreground", loading && "animate-spin")} />
          </button>
        </div>
        <span className="text-xs font-semibold text-muted-foreground">
          <strong>{payrolls.length}</strong> payroll records
        </span>
      </div>

      {error && (
        <div className="p-4 text-xs font-semibold text-rose-600 bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/30 rounded-xl">
          {error}
        </div>
      )}

      {/* Payroll Table */}
      <div className="overflow-hidden border border-border rounded-xl bg-card shadow-md">
        {loading ? (
          <div className="p-12 text-center text-xs text-muted-foreground flex items-center justify-center gap-2">
            <Loader2 className="h-5 w-5 animate-spin text-primary" /> Loading real payroll data...
          </div>
        ) : payrolls.length === 0 ? (
          <div className="p-12 text-center text-xs text-muted-foreground">
            No payroll records found for this period. Click <strong>Generate All Drafts</strong> to run calculations.
          </div>
        ) : (
          <table className="w-full border-collapse text-left text-xs text-foreground">
            <thead>
              <tr className="bg-secondary/40 border-b border-border font-semibold uppercase tracking-wider text-muted-foreground">
                <th className="p-4">Employee</th>
                <th className="p-4">Department</th>
                <th className="p-4 text-right">Base Salary</th>
                <th className="p-4 text-right">Overtime</th>
                <th className="p-4 text-right">Deductions</th>
                <th className="p-4 text-right">Advance Paid</th>
                <th className="p-4 text-right">Net Pay</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {payrolls.map((rec) => {
                const isPaid = (rec.status || '').toLowerCase() === 'paid';
                return (
                  <tr key={rec.id} className="hover:bg-secondary/15 transition-all">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs uppercase shrink-0">
                          {(rec.employee?.name || 'E').split(' ').map(n => n[0]).join('')}
                        </div>
                        <div>
                          <span className="font-extrabold text-foreground block">{rec.employee?.name || 'Employee'}</span>
                          <span className="text-[10px] text-muted-foreground">{rec.employee?.employeeCode}</span>
                        </div>
                      </div>
                    </td>
                    <td className="p-4 text-muted-foreground uppercase text-[10px] font-bold">
                      {rec.employee?.department?.name || 'N/A'}
                    </td>
                    <td className="p-4 text-right font-semibold">{formatCurrency(Number(rec.basicSalary || 0))}</td>
                    <td className="p-4 text-right font-medium text-emerald-600">+{formatCurrency(Number(rec.overtimeAmount || rec.allowances || 0))}</td>
                    <td className="p-4 text-right font-medium text-rose-600">-{formatCurrency(Number(rec.deductions || 0))}</td>
                    <td className="p-4 text-right font-medium text-amber-600">-{formatCurrency(Number(rec.advanceDeducted || 0))}</td>
                    <td className="p-4 text-right font-black text-foreground">{formatCurrency(Number(rec.netPay ?? rec.netSalary ?? 0))}</td>
                    <td className="p-4">
                      <span className={cn(
                        "text-[9px] font-black px-2 py-0.5 rounded border uppercase",
                        isPaid ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' : 'bg-amber-500/10 text-amber-600 border-amber-500/20'
                      )}>
                        {rec.status}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <button
                        onClick={() => handleExportPayslip(rec)}
                        className="px-3 py-1.5 rounded border border-border bg-background hover:bg-secondary text-[10px] font-bold inline-flex items-center gap-1 shadow-sm transition-all cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5 text-primary" /> Payslip
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
