'use client';

import React from 'react';
import { useErpStore } from '@/store/useErpStore';
import { useParams } from 'next/navigation';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import {
  BarChart3,
  FileDown,
  Building,
  ShoppingCart,
  Receipt,
  Users2,
  HardHat,
  ArrowRight,
  TrendingUp,
  FileCheck
} from 'lucide-react';

export default function ReportsPage() {
  const params = useParams();
  const { projects } = useErpStore();
  const slug = params.orgSlug as string || 'buildco';

  const companyId = slug === 'apex' ? 'comp_apex' : 'comp_buildco';
  const companyProjects = projects.filter((p) => p.companyId === companyId);

  const handleDownload = (reportType: string) => {
    alert(`Generating & compiling document...\n\nDownloaded successfully: BuildFlow_${reportType}_${new Date().toISOString().split('T')[0]}.pdf\nFormat: Adobe PDF (A4 Layout)`);
  };

  return (
    <div className="space-y-6 text-left">
      <PageHeader
        title="Custom Audits & Document Reports"
        description="Compile operational metrics, material purchase orders, safety compliance lists, and employee timesheets."
      />

      {/* Reports Categories Grid */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Report 1: Project status */}
        <div className="p-6 rounded-xl border border-border bg-card shadow-sm flex flex-col justify-between hover:border-primary/20 transition-all">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <div className="h-8 w-8 rounded bg-primary/10 text-primary flex items-center justify-center border border-primary/20 shrink-0">
                <Building className="h-4.5 w-4.5" />
              </div>
              <h4 className="font-bold text-foreground mt-3">Projects Execution Audit</h4>
              <p className="text-[10px] text-muted-foreground leading-relaxed max-w-xs">
                Milestones progress logs, safety hazard warnings, actual expenditures variance summaries.
              </p>
            </div>
            <button
              onClick={() => handleDownload('Projects_Audit')}
              className="flex items-center gap-1 px-2.5 py-1.5 text-[10px] font-bold rounded bg-primary text-primary-foreground hover:bg-primary/95 transition-all shadow-md shadow-primary/10 shrink-0"
            >
              <FileDown className="h-3.5 w-3.5" />
              <span>Export PDF</span>
            </button>
          </div>
          <div className="mt-4 pt-3 border-t border-border/60 text-[10px] text-muted-foreground flex justify-between font-medium">
            <span>Coverage: {companyProjects.length} Projects</span>
            <span>Update frequency: On-demand</span>
          </div>
        </div>

        {/* Report 2: Procurement orders */}
        <div className="p-6 rounded-xl border border-border bg-card shadow-sm flex flex-col justify-between hover:border-primary/20 transition-all">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <div className="h-8 w-8 rounded bg-indigo-500/10 text-indigo-400 flex items-center justify-center border border-indigo-500/20 shrink-0">
                <ShoppingCart className="h-4.5 w-4.5" />
              </div>
              <h4 className="font-bold text-foreground mt-3">Procurement Materials Ledger</h4>
              <p className="text-[10px] text-muted-foreground leading-relaxed max-w-xs">
                Purchase Order registries, supplier ratings RFQs, warehouse stock movements audit logs.
              </p>
            </div>
            <button
              onClick={() => handleDownload('Procurement_Ledger')}
              className="flex items-center gap-1 px-2.5 py-1.5 text-[10px] font-bold rounded bg-primary text-primary-foreground hover:bg-primary/95 transition-all shadow-md shadow-primary/10 shrink-0"
            >
              <FileDown className="h-3.5 w-3.5" />
              <span>Export PDF</span>
            </button>
          </div>
          <div className="mt-4 pt-3 border-t border-border/60 text-[10px] text-muted-foreground flex justify-between font-medium">
            <span>Coverage: Supplier purchase streams</span>
            <span>Update frequency: Daily</span>
          </div>
        </div>

        {/* Report 3: Financial budget sheets */}
        <div className="p-6 rounded-xl border border-border bg-card shadow-sm flex flex-col justify-between hover:border-primary/20 transition-all">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <div className="h-8 w-8 rounded bg-emerald-500/10 text-emerald-500 flex items-center justify-center border border-emerald-500/20 shrink-0">
                <Receipt className="h-4.5 w-4.5" />
              </div>
              <h4 className="font-bold text-foreground mt-3">Financial Cash Flow Statement</h4>
              <p className="text-[10px] text-muted-foreground leading-relaxed max-w-xs">
                Billed customer invoices list, site actual expenses ledger, tax and variance analysis.
              </p>
            </div>
            <button
              onClick={() => handleDownload('Financial_Ledger')}
              className="flex items-center gap-1 px-2.5 py-1.5 text-[10px] font-bold rounded bg-primary text-primary-foreground hover:bg-primary/95 transition-all shadow-md shadow-primary/10 shrink-0"
            >
              <FileDown className="h-3.5 w-3.5" />
              <span>Export PDF</span>
            </button>
          </div>
          <div className="mt-4 pt-3 border-t border-border/60 text-[10px] text-muted-foreground flex justify-between font-medium">
            <span>Coverage: Billed cash variances</span>
            <span>Update frequency: Monthly</span>
          </div>
        </div>

        {/* Report 4: Workforce payroll logs */}
        <div className="p-6 rounded-xl border border-border bg-card shadow-sm flex flex-col justify-between hover:border-primary/20 transition-all">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <div className="h-8 w-8 rounded bg-amber-500/10 text-amber-500 flex items-center justify-center border border-amber-500/20 shrink-0">
                <Users2 className="h-4.5 w-4.5" />
              </div>
              <h4 className="font-bold text-foreground mt-3">Workforce Attendance & Payroll</h4>
              <p className="text-[10px] text-muted-foreground leading-relaxed max-w-xs">
                Employee check-in sheets, leave records, basic salary statements, and trade listings.
              </p>
            </div>
            <button
              onClick={() => handleDownload('Workforce_Timesheets')}
              className="flex items-center gap-1 px-2.5 py-1.5 text-[10px] font-bold rounded bg-primary text-primary-foreground hover:bg-primary/95 transition-all shadow-md shadow-primary/10 shrink-0"
            >
              <FileDown className="h-3.5 w-3.5" />
              <span>Export PDF</span>
            </button>
          </div>
          <div className="mt-4 pt-3 border-t border-border/60 text-[10px] text-muted-foreground flex justify-between font-medium">
            <span>Coverage: Attendance timesheets</span>
            <span>Update frequency: Weekly</span>
          </div>
        </div>
      </div>
    </div>
  );
}
