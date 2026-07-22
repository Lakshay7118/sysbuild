'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { 
  Building, User, Calendar, FileText, Download, Printer, ShieldCheck
} from 'lucide-react';
import { cn } from '@/lib/utils';

export default function ReportsPage() {
  const [reportingMonth] = useState('July 2026');

  const handleExport = (format: string) => {
    alert(`Financial Statement data successfully packaged and exported as ${format} sheet file!`);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Financial Reports & Statements"
        description="Verify site financial reports, export cash-flow statements to CSV spreadsheets, and trigger printing panels."
        actions={
          <div className="flex gap-2">
            <button 
              onClick={() => handleExport('CSV')}
              className="flex items-center gap-1 px-3 py-2 text-xs font-bold rounded-lg border border-border bg-background hover:bg-secondary text-primary transition-all shadow-sm"
            >
              <Download className="h-4 w-4" />
              <span>Export CSV</span>
            </button>
            <button 
              onClick={handlePrint}
              className="flex items-center gap-1 px-3 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] transition-all shadow-md"
            >
              <Printer className="h-4 w-4" />
              <span>Print Statement</span>
            </button>
          </div>
        }
      />

      <div className="grid gap-6 md:grid-cols-2 text-xs text-foreground">
        {/* Income vs Expenses Visual graph */}
        <div className="p-5 rounded-xl border border-border bg-card shadow-sm space-y-4">
          <h4 className="font-extrabold text-xs text-foreground uppercase tracking-wide border-b border-border pb-2.5">Monthly Yield Visual</h4>
          <div className="h-48 flex items-end justify-around gap-6 pt-4">
            {/* Income */}
            <div className="flex flex-col items-center gap-2 w-full">
              <span className="font-black text-emerald-500">{formatCurrency(540000)}</span>
              <div className="w-12 bg-emerald-500 rounded-t-lg h-36" />
              <span className="font-bold text-muted-foreground uppercase text-[9px]">Total Income</span>
            </div>
            {/* Expenses */}
            <div className="flex flex-col items-center gap-2 w-full">
              <span className="font-black text-red-500">{formatCurrency(385000)}</span>
              <div className="w-12 bg-red-500 rounded-t-lg h-28" />
              <span className="font-bold text-muted-foreground uppercase text-[9px]">Expenses Spend</span>
            </div>
            {/* Net */}
            <div className="flex flex-col items-center gap-2 w-full">
              <span className="font-black text-primary">{formatCurrency(155000)}</span>
              <div className="w-12 bg-primary rounded-t-lg h-16" />
              <span className="font-bold text-muted-foreground uppercase text-[9px]">Net Yield profit</span>
            </div>
          </div>
        </div>

        {/* Audits check */}
        <div className="p-5 rounded-xl border border-border bg-card shadow-sm space-y-4 flex flex-col justify-between">
          <div className="space-y-3.5">
            <h4 className="font-extrabold text-xs text-foreground uppercase tracking-wide border-b border-border pb-2.5">Monthly Statements Registry</h4>
            <div className="space-y-2">
              <div className="p-3 border border-border rounded-lg bg-secondary/15 flex items-center justify-between">
                <span className="font-bold">GST Submissions ledger - {reportingMonth}</span>
                <span className="text-[8px] font-black px-1.5 py-0.5 rounded border bg-emerald-500/10 text-emerald-600 border-emerald-500/20 uppercase">FILE READY</span>
              </div>
              <div className="p-3 border border-border rounded-lg bg-secondary/15 flex items-center justify-between">
                <span className="font-bold">Site Capital Depreciation Report - {reportingMonth}</span>
                <span className="text-[8px] font-black px-1.5 py-0.5 rounded border bg-emerald-500/10 text-emerald-600 border-emerald-500/20 uppercase">FILE READY</span>
              </div>
            </div>
          </div>

          <button 
            onClick={() => alert('Initiating comprehensive corporate financial audit checklist dispatch')}
            className="w-full py-2 rounded-lg border border-border bg-background hover:bg-secondary text-primary transition-all text-xs font-bold shadow-sm"
          >
            Audit Statements Checklist
          </button>
        </div>
      </div>
    </div>
  );
}
