'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { Download, FileText, AlertCircle } from 'lucide-react';

const reports = [{ type: 'projects', name: 'Projects execution records' }, { type: 'procurement', name: 'Procurement order ledger' }, { type: 'finance', name: 'Finance invoice ledger' }];

export default function ReportsPage() {
  const [error, setError] = useState('');
  const download = async (type: string) => { const response = await fetch(`/api/reports?type=${type}`); if (!response.ok) { const payload = await response.json().catch(() => null); setError(payload?.error?.message || 'Export failed'); return; } const blob = await response.blob(); const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = `BuildFlow_${type}_report.csv`; link.click(); URL.revokeObjectURL(url); };
  return <div className="space-y-6 text-left"><PageHeader title="Consolidated Analytics Reports" description="Export current operational records from the active organization." />{error && <div className="flex items-center gap-2 border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-600"><AlertCircle className="h-4 w-4" />{error}</div>}<div className="overflow-hidden rounded-xl border border-border bg-card"><table className="w-full text-left text-xs"><thead><tr className="border-b border-border bg-secondary/40"><th className="p-4">Report</th><th className="p-4">Source</th><th className="p-4 text-right">Export</th></tr></thead><tbody className="divide-y divide-border">{reports.map((report) => <tr key={report.type}><td className="p-4 font-semibold"><FileText className="mr-2 inline h-4 w-4 text-primary" />{report.name}</td><td className="p-4 text-muted-foreground">Backend {report.type} records</td><td className="p-4 text-right"><button onClick={() => download(report.type)} className="inline-flex items-center gap-1 rounded border border-border px-3 py-1.5 font-bold"><Download className="h-3.5 w-3.5" />CSV</button></td></tr>)}</tbody></table></div></div>;
}
