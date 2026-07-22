'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { 
  FileText, Download, Filter, Search, User
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface AuditLog {
  id: string;
  who: string;
  what: string;
  when: string;
  oldValue: string;
  newValue: string;
}

export default function AuditLogsPage() {
  const [logs] = useState<AuditLog[]>([
    { id: '1', who: 'Sarah Connor', what: 'Updated structural steel framing budget allocation', when: '2026-07-16 02:45 PM', oldValue: '$380,000', newValue: '$395,000' },
    { id: '2', who: 'Dave Miller', what: 'Drafted and approved Purchase Order PO-00212', when: '2026-07-16 11:15 AM', oldValue: 'Draft', newValue: 'Approved' },
    { id: '3', who: 'James Carter', what: 'Set Caterpillar 320 status to IN USE', when: '2026-07-15 09:30 AM', oldValue: 'AVAILABLE', newValue: 'IN_USE' }
  ]);

  const [search, setSearch] = useState('');

  const filteredLogs = logs.filter(l => 
    l.who.toLowerCase().includes(search.toLowerCase()) || 
    l.what.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Workspace Audit Logs Ledger"
        description="Track user activities, update logs, entity revisions, and verify old vs new values."
        actions={
          <button 
            onClick={() => alert('Dispatched logs CSV package download!')}
            className="flex items-center gap-1 px-3 py-2 text-xs font-bold rounded-lg border border-border bg-background hover:bg-secondary text-primary transition-all shadow-sm"
          >
            <Download className="h-4 w-4" />
            <span>Export CSV</span>
          </button>
        }
      />

      {/* Filter bar */}
      <div className="p-4 rounded-xl border border-border bg-card shadow-sm flex items-center max-w-md">
        <Search className="h-4 w-4 text-muted-foreground mr-3 shrink-0" />
        <input 
          type="text" 
          placeholder="Filter audit logs..." 
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-full bg-transparent text-xs text-foreground focus:outline-none placeholder:text-muted-foreground/60"
        />
      </div>

      {/* Logs Table */}
      <div className="overflow-hidden border border-border rounded-xl bg-card shadow-md text-xs">
        <table className="w-full border-collapse text-left text-xs text-foreground">
          <thead>
            <tr className="bg-secondary/40 border-b border-border font-semibold uppercase tracking-wider text-muted-foreground">
              <th className="p-4">Actor</th>
              <th className="p-4">Action Summary</th>
              <th className="p-4">Timestamp</th>
              <th className="p-4">Previous Value</th>
              <th className="p-4">Updated Value</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filteredLogs.map((log) => (
              <tr key={log.id} className="hover:bg-secondary/15 transition-all">
                <td className="p-4 font-bold text-foreground">
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-primary shrink-0" />
                    <span>{log.who}</span>
                  </div>
                </td>
                <td className="p-4 font-medium text-foreground max-w-sm truncate">{log.what}</td>
                <td className="p-4 text-muted-foreground font-semibold">{log.when}</td>
                <td className="p-4 text-red-500 font-bold">{log.oldValue}</td>
                <td className="p-4 text-emerald-500 font-bold">{log.newValue}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
