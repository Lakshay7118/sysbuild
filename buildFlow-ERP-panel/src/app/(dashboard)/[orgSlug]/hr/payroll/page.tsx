'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { 
  DollarSign, Download, TrendingUp, Clock, Users, Calendar
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface PayrollRecord {
  id: string;
  name: string;
  department: string;
  baseSalary: number;
  allowances: number;
  deductions: number;
  netPay: number;
  payDate: string;
  status: 'Paid' | 'Pending';
}

const DEMO_PAYROLL: PayrollRecord[] = [
  { id: '1', name: 'Sarah Connor', department: 'Operations', baseSalary: 12000, allowances: 1500, deductions: 450, netPay: 13050, payDate: '2026-07-25', status: 'Paid' },
  { id: '2', name: 'Dave Miller', department: 'Logistics', baseSalary: 9500, allowances: 500, deductions: 250, netPay: 9750, payDate: '2026-07-25', status: 'Paid' },
  { id: '3', name: 'Marcus Vance', department: 'Finance', baseSalary: 10500, allowances: 800, deductions: 350, netPay: 10950, payDate: '2026-07-25', status: 'Pending' },
  { id: '4', name: 'Elena Rostova', department: 'Human Resources', baseSalary: 11000, allowances: 1000, deductions: 400, netPay: 11600, payDate: '2026-07-25', status: 'Paid' },
  { id: '5', name: 'James Wu', department: 'Engineering', baseSalary: 8500, allowances: 600, deductions: 280, netPay: 8820, payDate: '2026-07-25', status: 'Pending' },
  { id: '6', name: 'Tom Richards', department: 'Operations', baseSalary: 7500, allowances: 400, deductions: 200, netPay: 7700, payDate: '2026-07-25', status: 'Paid' },
];

const MONTHS = [
  'January 2026', 'February 2026', 'March 2026', 'April 2026', 'May 2026', 'June 2026', 'July 2026',
];

export default function PayrollPage() {
  const [payroll, setPayroll] = useState<PayrollRecord[]>(DEMO_PAYROLL);
  const [selectedMonth, setSelectedMonth] = useState('July 2026');

  const handleAllowanceChange = (id: string, val: number) => {
    setPayroll(prev => prev.map(rec => {
      if (rec.id !== id) return rec;
      const updated = { ...rec, allowances: val };
      updated.netPay = updated.baseSalary + updated.allowances - updated.deductions;
      return updated;
    }));
  };

  const handleDeductionChange = (id: string, val: number) => {
    setPayroll(prev => prev.map(rec => {
      if (rec.id !== id) return rec;
      const updated = { ...rec, deductions: val };
      updated.netPay = updated.baseSalary + updated.allowances - updated.deductions;
      return updated;
    }));
  };

  const handleExportPayslip = (rec: PayrollRecord) => {
    alert(`Payslip PDF generated for ${rec.name}!\nNet Pay: ${formatCurrency(rec.netPay)}`);
  };

  const totalPayroll = payroll.reduce((acc, r) => acc + r.netPay, 0);
  const paidTotal = payroll.filter(r => r.status === 'Paid').reduce((acc, r) => acc + r.netPay, 0);
  const pendingTotal = payroll.filter(r => r.status === 'Pending').reduce((acc, r) => acc + r.netPay, 0);
  const avgSalary = payroll.length > 0 ? totalPayroll / payroll.length : 0;

  const summaryCards = [
    { label: 'Total Payroll', value: formatCurrency(totalPayroll), icon: DollarSign, color: 'text-primary' },
    { label: 'Paid', value: formatCurrency(paidTotal), icon: TrendingUp, color: 'text-emerald-500' },
    { label: 'Pending', value: formatCurrency(pendingTotal), icon: Clock, color: 'text-amber-500' },
    { label: 'Avg. Salary', value: formatCurrency(Math.round(avgSalary)), icon: Users, color: 'text-teal-500' },
  ];

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Payroll"
        description="Manage monthly salary breakdowns, allowances, deductions, and download payslips."
      />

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

      {/* Month Selector */}
      <div className="flex items-center justify-between gap-4 p-4 rounded-xl border border-border bg-card shadow-sm">
        <div className="flex items-center gap-3">
          <Calendar className="h-4 w-4 text-muted-foreground" />
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="px-3 py-2 text-xs rounded-lg border border-border bg-background text-foreground focus:outline-none"
          >
            {MONTHS.map(m => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
          <span className="text-xs font-semibold text-muted-foreground">
            Payroll period: <strong className="text-foreground">{selectedMonth}</strong>
          </span>
        </div>
        <span className="text-xs font-semibold text-muted-foreground">
          <strong>{payroll.length}</strong> employees
        </span>
      </div>

      {/* Payroll Table */}
      <div className="overflow-hidden border border-border rounded-xl bg-card shadow-md">
        <table className="w-full border-collapse text-left text-xs text-foreground">
          <thead>
            <tr className="bg-secondary/40 border-b border-border font-semibold uppercase tracking-wider text-muted-foreground">
              <th className="p-4">Employee</th>
              <th className="p-4">Department</th>
              <th className="p-4 text-right">Base Salary</th>
              <th className="p-4 text-right">Allowances ($)</th>
              <th className="p-4 text-right">Deductions ($)</th>
              <th className="p-4 text-right">Net Pay</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {payroll.map((rec) => (
              <tr key={rec.id} className="hover:bg-secondary/15 transition-all">
                <td className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-[#0F4C81]/15 text-primary flex items-center justify-center font-bold text-xs uppercase shrink-0">
                      {rec.name.split(' ').map(n => n[0]).join('')}
                    </div>
                    <span className="font-extrabold text-foreground">{rec.name}</span>
                  </div>
                </td>
                <td className="p-4 text-muted-foreground uppercase text-[10px] font-bold">{rec.department}</td>
                <td className="p-4 text-right font-semibold">{formatCurrency(rec.baseSalary)}</td>
                <td className="p-4 text-right">
                  <input
                    type="number"
                    value={rec.allowances}
                    onChange={e => handleAllowanceChange(rec.id, Number(e.target.value))}
                    className="w-20 px-2 py-1 text-xs text-right rounded border border-border bg-background focus:outline-none focus:border-primary/50 text-foreground"
                  />
                </td>
                <td className="p-4 text-right">
                  <input
                    type="number"
                    value={rec.deductions}
                    onChange={e => handleDeductionChange(rec.id, Number(e.target.value))}
                    className="w-20 px-2 py-1 text-xs text-right rounded border border-border bg-background focus:outline-none focus:border-primary/50 text-foreground"
                  />
                </td>
                <td className="p-4 text-right font-black text-foreground">{formatCurrency(rec.netPay)}</td>
                <td className="p-4">
                  <span className={cn(
                    "text-[9px] font-black px-2 py-0.5 rounded border uppercase",
                    rec.status === 'Paid' ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' : 'bg-amber-500/10 text-amber-600 border-amber-500/20'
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
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
