'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { 
  Building, User, DollarSign, Download, Save, RefreshCw
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface PayrollRecord {
  id: string;
  name: string;
  department: string;
  baseSalary: number;
  bonus: number;
  deductions: number;
}

export default function PayrollPage() {
  const [payroll, setPayroll] = useState<PayrollRecord[]>([
    { id: '1', name: 'Sarah Connor', department: 'Operations', baseSalary: 12000, bonus: 1500, deductions: 450 },
    { id: '2', name: 'Dave Miller', department: 'Logistics', baseSalary: 9500, bonus: 500, deductions: 250 }
  ]);

  const handleBonusChange = (id: string, val: number) => {
    setPayroll(prev => prev.map(rec => rec.id === id ? { ...rec, bonus: val } : rec));
  };

  const handleDeductionsChange = (id: string, val: number) => {
    setPayroll(prev => prev.map(rec => rec.id === id ? { ...rec, deductions: val } : rec));
  };

  const handleExportPayslip = (rec: PayrollRecord) => {
    alert(`Payslip PDF compilation triggered for employee: ${rec.name}! Net Pay: ${formatCurrency(rec.baseSalary + rec.bonus - rec.deductions)}`);
  };

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Workforce Payroll Ledger"
        description="Verify monthly base salary breakouts, edit bonus parameters, record tax deductions, and download payslips."
      />

      {/* Ledger Table */}
      <div className="overflow-hidden border border-border rounded-xl bg-card shadow-md">
        <table className="w-full border-collapse text-left text-xs text-foreground">
          <thead>
            <tr className="bg-secondary/40 border-b border-border font-semibold uppercase tracking-wider text-muted-foreground">
              <th className="p-4">Employee</th>
              <th className="p-4">Department</th>
              <th className="p-4 text-right">Base Salary</th>
              <th className="p-4 text-right">Bonus ($)</th>
              <th className="p-4 text-right">Deductions ($)</th>
              <th className="p-4 text-right">Net Yield Pay</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {payroll.map((rec) => {
              const netPay = rec.baseSalary + rec.bonus - rec.deductions;

              return (
                <tr key={rec.id} className="hover:bg-secondary/15 transition-all">
                  <td className="p-4 font-bold text-foreground">
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4 text-primary shrink-0" />
                      <span>{rec.name}</span>
                    </div>
                  </td>
                  <td className="p-4 text-muted-foreground uppercase text-[10px] font-bold">{rec.department}</td>
                  <td className="p-4 text-right font-semibold">{formatCurrency(rec.baseSalary)}</td>
                  <td className="p-4 text-right">
                    <input 
                      type="number" 
                      value={rec.bonus} 
                      onChange={e => handleBonusChange(rec.id, Number(e.target.value))}
                      className="w-20 px-2 py-1 text-xs text-right rounded border border-border bg-background focus:outline-none focus:border-primary/50 text-foreground"
                    />
                  </td>
                  <td className="p-4 text-right">
                    <input 
                      type="number" 
                      value={rec.deductions} 
                      onChange={e => handleDeductionsChange(rec.id, Number(e.target.value))}
                      className="w-20 px-2 py-1 text-xs text-right rounded border border-border bg-background focus:outline-none focus:border-primary/50 text-foreground"
                    />
                  </td>
                  <td className="p-4 text-right font-black text-foreground">{formatCurrency(netPay)}</td>
                  <td className="p-4 text-right">
                    <button 
                      onClick={() => handleExportPayslip(rec)}
                      className="px-3 py-1.5 rounded border border-border bg-background hover:bg-secondary text-[10px] font-bold inline-flex items-center gap-1 shadow-sm transition-all"
                    >
                      <Download className="h-3.5 w-3.5 text-primary" /> Payslip
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
