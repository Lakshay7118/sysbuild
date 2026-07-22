'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { 
  FileText, Download
} from 'lucide-react';
import { cn } from '@/lib/utils';

export default function ReportsPage() {
  const [activeCategory, setActiveCategory] = useState<'CRM' | 'FINANCE' | 'INVENTORY' | 'HR' | 'PROJECTS' | 'PROCUREMENT'>('CRM');

  const [reports] = useState([
    { category: 'CRM', code: 'REP-CRM-01', name: 'Lead conversion and source metrics', period: 'July 2026', format: 'PDF/CSV' },
    { category: 'FINANCE', code: 'REP-FIN-02', name: 'Contractor Invoices and billing variances', period: 'July 2026', format: 'PDF/CSV' },
    { category: 'INVENTORY', code: 'REP-INV-03', name: 'Low Stock alerts and Warehouse transfers', period: 'July 2026', format: 'PDF' },
    { category: 'HR', code: 'REP-HR-04', name: 'Workforce Attendance check-in sheets', period: 'June 2026', format: 'PDF Only' },
    { category: 'PROJECTS', code: 'REP-PRJ-05', name: 'Concrete crush Quality inspections logs', period: 'Q2 2026', format: 'PDF/Excel' },
    { category: 'PROCUREMENT', code: 'REP-PRO-06', name: 'Purchase Order dispatch approvals tracker', period: 'July 2026', format: 'PDF/CSV' }
  ]);

  const handleExport = (name: string, format: string) => {
    alert(`Report "${name}" packaged and downloaded successfully in ${format} format!`);
  };

  const filtered = reports.filter(r => r.category === activeCategory);

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Consolidated Analytics Reports"
        description="Verify compiled operational analysis statements, download logs, and print sheets."
      />

      {/* Category selector tags */}
      <div className="flex border-b border-border text-[9px] font-black uppercase tracking-wider gap-4 pb-2.5 select-none overflow-x-auto">
        {['CRM', 'FINANCE', 'INVENTORY', 'HR', 'PROJECTS', 'PROCUREMENT'].map(cat => (
          <button 
            key={cat}
            onClick={() => setActiveCategory(cat as any)}
            className={cn("pb-1.5 border-b-2 px-1 shrink-0", activeCategory === cat ? 'border-primary text-primary' : 'border-transparent text-muted-foreground')}
          >
            {cat} Reports
          </button>
        ))}
      </div>

      <div className="overflow-hidden border border-border rounded-xl bg-card shadow-md text-xs">
        <table className="w-full border-collapse text-left text-xs text-foreground">
          <thead>
            <tr className="bg-secondary/40 border-b border-border font-semibold uppercase tracking-wider text-muted-foreground">
              <th className="p-4">Report Reference</th>
              <th className="p-4">Statement Title Name</th>
              <th className="p-4">Reporting Period</th>
              <th className="p-4">Supported Format</th>
              <th className="p-4 text-right">Actions Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filtered.map((rep, idx) => (
              <tr key={idx} className="hover:bg-secondary/15 transition-all">
                <td className="p-4 font-bold text-foreground">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-primary shrink-0" />
                    <span>{rep.code}</span>
                  </div>
                </td>
                <td className="p-4 font-semibold text-foreground">{rep.name}</td>
                <td className="p-4">{rep.period}</td>
                <td className="p-4 font-bold text-muted-foreground">{rep.format}</td>
                <td className="p-4 text-right">
                  <div className="flex justify-end gap-2">
                    <button 
                      onClick={() => handleExport(rep.name, 'PDF')}
                      className="px-2.5 py-1.5 rounded border border-border bg-background hover:bg-secondary text-[10px] font-bold inline-flex items-center gap-0.5 shadow-sm transition-all"
                    >
                      PDF
                    </button>
                    <button 
                      onClick={() => handleExport(rep.name, 'CSV')}
                      className="px-2.5 py-1.5 rounded border border-border bg-background hover:bg-secondary text-[10px] font-bold inline-flex items-center gap-0.5 shadow-sm transition-all"
                    >
                      Excel
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
