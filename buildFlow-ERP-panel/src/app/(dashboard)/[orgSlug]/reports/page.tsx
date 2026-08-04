'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { BarChart3, FileDown, Building, ShoppingCart, Receipt, AlertCircle } from 'lucide-react';

const reports = [
  { type: 'projects', title: 'Projects Execution Audit', description: 'Current project records, status, budget, and dates.', icon: Building },
  { type: 'procurement', title: 'Procurement Materials Ledger', description: 'Purchase order records and supplier order status.', icon: ShoppingCart },
  { type: 'finance', title: 'Financial Invoice Ledger', description: 'Invoice records, amounts, statuses, and dates.', icon: Receipt },
] as const;

export default function ReportsPage() {
  const [error, setError] = useState('');

  const download = async (type: string) => {
    setError('');
    const response = await fetch(`/api/reports?type=${type}`);
    if (!response.ok) {
      const payload = await response.json().catch(() => null);
      setError(payload?.error?.message || 'Report generation failed');
      return;
    }
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `BuildFlow_${type}_report.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 text-left">
      <PageHeader title="Custom Audits & Document Reports" description="Export operational records directly from the connected backend." />
      {error && <div className="flex items-center gap-2 border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-600"><AlertCircle className="h-4 w-4" />{error}</div>}
      <div className="grid gap-6 md:grid-cols-2">
        {reports.map(({ type, title, description, icon: Icon }) => (
          <div key={type} className="p-6 rounded-xl border border-border bg-card shadow-sm flex flex-col justify-between">
            <div className="space-y-2">
              <div className="h-8 w-8 rounded bg-primary/10 text-primary flex items-center justify-center border border-primary/20"><Icon className="h-4 w-4" /></div>
              <h4 className="font-bold text-foreground">{title}</h4>
              <p className="text-xs text-muted-foreground">{description}</p>
            </div>
            <button onClick={() => download(type)} className="mt-5 flex items-center gap-1.5 self-start px-3 py-2 text-xs font-bold rounded bg-primary text-primary-foreground">
              <FileDown className="h-3.5 w-3.5" /> Export CSV
            </button>
          </div>
        ))}
      </div>
      <div className="flex items-center gap-2 text-xs text-muted-foreground"><BarChart3 className="h-4 w-4" /> Report data is loaded at export time from the active organization.</div>
    </div>
  );
}
