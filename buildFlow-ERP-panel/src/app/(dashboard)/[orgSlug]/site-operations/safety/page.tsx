'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { SiteOpsProjectSelector } from '@/components/site-operations/project-selector';
import { useSiteOpsProjectStore } from '@/store/siteOpsProject.store';
import { 
  Building, User, Calendar, ShieldCheck, ClipboardCheck, ShieldAlert, Building2
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface InspectionRecord {
  id: string;
  projectId: string;
  projectName: string;
  inspector: string;
  date: string;
  score: number;
  status: 'PASSED' | 'FAILED';
}

interface ViolationRecord {
  id: string;
  projectId: string;
  projectName: string;
  name: string;
  rule: string;
  date: string;
  status: 'VERBAL_WARNING' | 'CITABLE_OFFENSE';
}

const INITIAL_INSPECTIONS: InspectionRecord[] = [
  { id: 'i1', projectId: 'proj-1', projectName: 'ABC Tower', inspector: 'John Oakridge', date: '2026-07-15', score: 95, status: 'PASSED' },
  { id: 'i2', projectId: 'proj-1', projectName: 'ABC Tower', inspector: 'Dave Miller', date: '2026-07-08', score: 90, status: 'PASSED' },
  { id: 'i3', projectId: 'proj-2', projectName: 'Metro Station Block C', inspector: 'Sarah Connor', date: '2026-07-20', score: 88, status: 'PASSED' },
  { id: 'i4', projectId: 'proj-4', projectName: 'Harbour Bridge Expansion', inspector: 'Marcus Vance', date: '2026-07-22', score: 98, status: 'PASSED' },
];

const INITIAL_VIOLATIONS: ViolationRecord[] = [
  { id: 'v1', projectId: 'proj-1', projectName: 'ABC Tower', name: 'Mark Jenkins', rule: 'Working at height without safety harness secure', date: '2026-07-16', status: 'VERBAL_WARNING' },
  { id: 'v2', projectId: 'proj-2', projectName: 'Metro Station Block C', name: 'Alex Rivera', rule: 'Uncertified scaffolding access ladder usage', date: '2026-07-21', status: 'CITABLE_OFFENSE' },
];

export default function SafetyPage() {
  const { selectedProjectId, getSelectedProject } = useSiteOpsProjectStore();
  const currentProject = getSelectedProject();
  const isAllProjects = selectedProjectId === 'ALL';

  const [ppeList, setPpeList] = useState([
    { id: '1', name: 'Hard Hats', checked: true },
    { id: '2', name: 'Steel-cap Boots', checked: true },
    { id: '3', name: 'High-visibility Vests', checked: true },
    { id: '4', name: 'Safety Eye Shields', checked: false }
  ]);

  const [inspections] = useState<InspectionRecord[]>(INITIAL_INSPECTIONS);
  const [violations] = useState<ViolationRecord[]>(INITIAL_VIOLATIONS);

  // Filter records by selected project
  const filteredInspections = inspections.filter((ins) =>
    isAllProjects ? true : ins.projectId === selectedProjectId
  );

  const filteredViolations = violations.filter((v) =>
    isAllProjects ? true : v.projectId === selectedProjectId
  );

  const togglePpe = (id: string) => {
    setPpeList(prev => prev.map(p => p.id === id ? { ...p, checked: !p.checked } : p));
  };

  const hasAnyData = filteredInspections.length > 0 || filteredViolations.length > 0;

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      {/* Top Project Selector Bar */}
      <div className="flex items-center justify-between gap-4 border-b border-border pb-4">
        <SiteOpsProjectSelector />
        <span className="text-xs font-semibold text-muted-foreground">
          Showing <strong>{filteredInspections.length}</strong> audits & <strong>{filteredViolations.length}</strong> violations
        </span>
      </div>

      <PageHeader
        title="Safety Audits & PPE Checklists"
        description="Verify onsite PPE gear checks, track safety inspection scores, and log violations."
        actions={
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 text-xs font-extrabold rounded-full bg-[#0F4C81]/10 text-[#0F4C81] border border-[#0F4C81]/30">
              Project: {currentProject.name}
            </span>
          </div>
        }
      />

      <div className="grid gap-6 md:grid-cols-3">
        {/* PPE checklists */}
        <div className="p-5 rounded-xl border border-border bg-card shadow-sm space-y-4 flex flex-col h-[340px] text-left">
          <div className="flex items-center justify-between border-b border-border pb-2.5">
            <h4 className="text-xs font-black text-foreground uppercase tracking-wide flex items-center gap-1.5">
              <ClipboardCheck className="h-4.5 w-4.5 text-primary" /> Daily PPE Check
            </h4>
            {isAllProjects && <span className="text-[9px] font-bold text-muted-foreground">All Sites</span>}
          </div>
          <div className="flex-1 space-y-2 overflow-y-auto">
            {ppeList.map((p) => (
              <div 
                key={p.id} 
                onClick={() => togglePpe(p.id)}
                className="p-3 border border-border rounded-lg bg-secondary/15 flex items-center justify-between cursor-pointer hover:bg-secondary/25 transition-all text-xs select-none"
              >
                <span className="font-semibold text-foreground">{p.name}</span>
                <span className={cn(
                  "text-[8px] font-black px-1.5 py-0.5 rounded border uppercase",
                  p.checked ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20':'bg-red-500/10 text-red-600 border-red-500/20'
                )}>{p.checked ? 'Passed':'Flagged'}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Inspections */}
        <div className="p-5 rounded-xl border border-border bg-card shadow-sm space-y-4 flex flex-col h-[340px] text-left">
          <h4 className="text-xs font-black text-foreground uppercase tracking-wide border-b border-border pb-2.5 flex items-center gap-1.5">
            <ShieldCheck className="h-4.5 w-4.5 text-primary" /> Safety Inspections ({filteredInspections.length})
          </h4>
          <div className="flex-1 space-y-3 overflow-y-auto">
            {filteredInspections.length === 0 ? (
              <div className="p-4 text-center text-xs text-muted-foreground space-y-1 border border-dashed border-border rounded-lg">
                <Building2 className="h-6 w-6 mx-auto text-muted-foreground/40" />
                <p className="font-bold">No Safety records found for this project.</p>
              </div>
            ) : (
              filteredInspections.map((ins) => (
                <div key={ins.id} className="p-3 border border-border rounded-lg bg-secondary/15 space-y-1.5 text-xs hover:border-primary/20 transition-all">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-foreground">Score: {ins.score}/100</span>
                    <span className="text-[8px] font-black px-1.5 py-0.5 rounded border bg-emerald-500/10 text-emerald-600 border-emerald-500/20 uppercase">{ins.status}</span>
                  </div>
                  {isAllProjects && (
                    <span className="inline-block px-1.5 py-0.2 text-[8px] font-extrabold rounded bg-[#0F4C81]/10 text-[#0F4C81] border border-[#0F4C81]/20">
                      {ins.projectName}
                    </span>
                  )}
                  <div className="text-[9px] text-muted-foreground block font-bold">Auditor: {ins.inspector}</div>
                  <div className="text-[9px] text-muted-foreground block font-bold flex items-center gap-1"><Calendar className="h-3.5 w-3.5" /> Date: {ins.date}</div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Violations */}
        <div className="p-5 rounded-xl border border-border bg-card shadow-sm space-y-4 flex flex-col h-[340px] text-left">
          <h4 className="text-xs font-black text-foreground uppercase tracking-wide border-b border-border pb-2.5 flex items-center gap-1.5">
            <ShieldAlert className="h-4.5 w-4.5 text-red-500 animate-pulse" /> Violations Logged ({filteredViolations.length})
          </h4>
          <div className="flex-1 space-y-3 overflow-y-auto">
            {filteredViolations.length === 0 ? (
              <div className="p-4 text-center text-xs text-muted-foreground space-y-1 border border-dashed border-border rounded-lg">
                <Building2 className="h-6 w-6 mx-auto text-muted-foreground/40" />
                <p className="font-bold">No Violations logged for this project.</p>
              </div>
            ) : (
              filteredViolations.map((v) => (
                <div key={v.id} className="p-3 border border-border rounded-lg bg-secondary/15 space-y-1 text-xs hover:border-primary/20 transition-all">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-foreground">{v.name}</span>
                    <span className="text-[8px] font-black px-1.5 py-0.5 rounded border bg-amber-500/10 text-amber-600 border-amber-500/20 uppercase">{v.status.replace('_', ' ')}</span>
                  </div>
                  {isAllProjects && (
                    <span className="inline-block px-1.5 py-0.2 text-[8px] font-extrabold rounded bg-[#0F4C81]/10 text-[#0F4C81] border border-[#0F4C81]/20">
                      {v.projectName}
                    </span>
                  )}
                  <p className="text-[10px] text-muted-foreground leading-snug">{v.rule}</p>
                  <div className="text-[9px] text-muted-foreground font-bold">{v.date}</div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
