'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { 
  Building, User, Calendar, ShieldCheck, ClipboardCheck, ShieldAlert
} from 'lucide-react';
import { cn } from '@/lib/utils';

export default function SafetyPage() {
  const [ppeList, setPpeList] = useState([
    { id: '1', name: 'Hard Hats', checked: true },
    { id: '2', name: 'Steel-cap Boots', checked: true },
    { id: '3', name: 'High-visibility Vests', checked: true },
    { id: '4', name: 'Safety Eye Shields', checked: false }
  ]);

  const [inspections] = useState([
    { inspector: 'John Oakridge', date: '2026-07-15', score: 95, status: 'PASSED' },
    { inspector: 'Dave Miller', date: '2026-07-08', score: 90, status: 'PASSED' }
  ]);

  const [violations] = useState([
    { name: 'Mark Jenkins', rule: 'Working at height without safety harness secure', date: '2026-07-16', status: 'VERBAL_WARNING' }
  ]);

  const togglePpe = (id: string) => {
    setPpeList(prev => prev.map(p => p.id === id ? { ...p, checked: !p.checked } : p));
  };

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Safety Audits & PPE Checklists"
        description="Verify onsite PPE gear checks, track safety inspection scores, and log violations."
      />

      <div className="grid gap-6 md:grid-cols-3">
        {/* PPE checklists */}
        <div className="p-5 rounded-xl border border-border bg-card shadow-sm space-y-4 flex flex-col h-[320px] text-left">
          <h4 className="text-xs font-black text-foreground uppercase tracking-wide border-b border-border pb-2.5 flex items-center gap-1.5">
            <ClipboardCheck className="h-4.5 w-4.5 text-primary" /> Daily PPE Gear Check
          </h4>
          <div className="flex-1 space-y-2 overflow-y-auto">
            {ppeList.map((p) => (
              <div 
                key={p.id} 
                onClick={() => togglePpe(p.id)}
                className="p-3 border border-border rounded-lg bg-secondary/15 flex items-center justify-between cursor-pointer hover:bg-secondary/25 transition-all text-xs"
              >
                <span>{p.name}</span>
                <span className={cn(
                  "text-[8px] font-black px-1.5 py-0.5 rounded border uppercase",
                  p.checked ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20':'bg-red-500/10 text-red-600 border-red-500/20'
                )}>{p.checked ? 'Passed':'Flagged'}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Inspections */}
        <div className="p-5 rounded-xl border border-border bg-card shadow-sm space-y-4 flex flex-col h-[320px] text-left">
          <h4 className="text-xs font-black text-foreground uppercase tracking-wide border-b border-border pb-2.5 flex items-center gap-1.5">
            <ShieldCheck className="h-4.5 w-4.5 text-primary" /> Safety Inspections Log
          </h4>
          <div className="flex-1 space-y-3 overflow-y-auto">
            {inspections.map((ins, i) => (
              <div key={i} className="p-3 border border-border rounded-lg bg-secondary/15 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="font-bold text-foreground">Score: {ins.score}/100</span>
                  <span className="text-[8px] font-black px-1.5 py-0.5 rounded border bg-emerald-500/10 text-emerald-600 border-emerald-500/20 uppercase">{ins.status}</span>
                </div>
                <div className="text-[9px] text-muted-foreground block font-bold">Auditor: {ins.inspector}</div>
                <div className="text-[9px] text-muted-foreground block font-bold flex items-center gap-1"><Calendar className="h-3.5 w-3.5" /> Date: {ins.date}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Violations */}
        <div className="p-5 rounded-xl border border-border bg-card shadow-sm space-y-4 flex flex-col h-[320px] text-left">
          <h4 className="text-xs font-black text-foreground uppercase tracking-wide border-b border-border pb-2.5 flex items-center gap-1.5">
            <ShieldAlert className="h-4.5 w-4.5 text-red-500 animate-pulse" /> Violations Logged
          </h4>
          <div className="flex-1 space-y-3 overflow-y-auto">
            {violations.map((v, i) => (
              <div key={i} className="p-3 border border-border rounded-lg bg-secondary/15 space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="font-bold text-foreground">{v.name}</span>
                  <span className="text-[8px] font-black px-1.5 py-0.5 rounded border bg-amber-500/10 text-amber-600 border-amber-500/20 uppercase">{v.status.replace('_', ' ')}</span>
                </div>
                <p className="text-[10px] text-muted-foreground leading-snug">{v.rule}</p>
                <div className="text-[9px] text-muted-foreground font-bold">{v.date}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
