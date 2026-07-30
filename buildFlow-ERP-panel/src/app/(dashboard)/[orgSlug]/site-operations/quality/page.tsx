'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { SiteOpsProjectSelector } from '@/components/site-operations/project-selector';
import { useSiteOpsProjectStore } from '@/store/siteOpsProject.store';
import { 
  Building, User, Calendar, ShieldCheck, ClipboardCheck, ShieldAlert, Plus, X, Building2
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface NCRRecord {
  id: string;
  projectId: string;
  projectName: string;
  refCode: string;
  description: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
  status: 'PENDING' | 'RESOLVED';
}

const INITIAL_NCR_LIST: NCRRecord[] = [
  { id: 'ncr-1', projectId: 'proj-1', projectName: 'ABC Tower', refCode: 'NCR-MST-001', description: 'Core concrete core slab thickness variant of 10mm detected', priority: 'HIGH', status: 'PENDING' },
  { id: 'ncr-2', projectId: 'proj-2', projectName: 'Metro Station Block C', refCode: 'NCR-MST-002', description: 'Conduit insulation seal moisture tolerance breach during pressure test', priority: 'MEDIUM', status: 'PENDING' },
  { id: 'ncr-3', projectId: 'proj-4', projectName: 'Harbour Bridge Expansion', refCode: 'NCR-MST-003', description: 'Girder anchor bolt torque variance of 5% detected during audit', priority: 'HIGH', status: 'RESOLVED' }
];

export default function QualityPage() {
  const { selectedProjectId, getSelectedProject } = useSiteOpsProjectStore();
  const currentProject = getSelectedProject();
  const isAllProjects = selectedProjectId === 'ALL';

  const [qaChecks] = useState([
    { name: 'Core slab concrete moisture audit', checked: true },
    { name: 'Base column framing alignment check', checked: true },
    { name: 'Pump station valve seal visual inspection', checked: false }
  ]);

  const [ncrList, setNcrList] = useState<NCRRecord[]>(INITIAL_NCR_LIST);
  const [modalOpen, setModalOpen] = useState(false);
  const [desc, setDesc] = useState('');
  const [priority, setPriority] = useState<'LOW' | 'MEDIUM' | 'HIGH'>('HIGH');

  // Filter NCR list by selected project
  const filteredNcrList = ncrList.filter((n) =>
    isAllProjects ? true : n.projectId === selectedProjectId
  );

  const handleAddNcr = (e: React.FormEvent) => {
    e.preventDefault();
    const targetProjId = isAllProjects ? 'proj-1' : selectedProjectId;
    const targetProjName = isAllProjects ? 'ABC Tower' : currentProject.name;

    const newNcr: NCRRecord = {
      id: `ncr_${Date.now()}`,
      projectId: targetProjId,
      projectName: targetProjName,
      refCode: `NCR-MST-00${ncrList.length + 1}`,
      description: desc,
      priority,
      status: 'PENDING'
    };
    setNcrList([newNcr, ...ncrList]);
    setModalOpen(false);
  };

  const resolveNcr = (id: string) => {
    setNcrList(prev => prev.map(n => n.id === id ? { ...n, status: 'RESOLVED' } : n));
  };

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      {/* Top Project Selector Bar */}
      <div className="flex items-center justify-between gap-4 border-b border-border pb-4">
        <SiteOpsProjectSelector />
        <span className="text-xs font-semibold text-muted-foreground">
          Showing <strong>{filteredNcrList.length}</strong> NCR reports
        </span>
      </div>

      <PageHeader
        title="Quality Assurance (QA) & Non-Conformance Logs"
        description="Verify QA/QC check statuses, log defect NCR non-conformance reports, and track resolutions."
        actions={
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 text-xs font-extrabold rounded-full bg-[#0F4C81]/10 text-[#0F4C81] border border-[#0F4C81]/30">
              Project: {currentProject.name}
            </span>
          </div>
        }
      />

      <div className="grid gap-6 md:grid-cols-3">
        {/* QA/QC checklists */}
        <div className="p-5 rounded-xl border border-border bg-card shadow-sm space-y-4 flex flex-col h-[340px] text-left">
          <div className="flex items-center justify-between border-b border-border pb-2.5">
            <h4 className="text-xs font-black text-foreground uppercase tracking-wide flex items-center gap-1.5">
              <ClipboardCheck className="h-4.5 w-4.5 text-primary" /> Active QA/QC Audits
            </h4>
            {isAllProjects && <span className="text-[9px] font-bold text-muted-foreground">All Sites</span>}
          </div>
          <div className="flex-1 space-y-2 overflow-y-auto">
            {qaChecks.map((q, idx) => (
              <div 
                key={idx} 
                className="p-3 border border-border rounded-lg bg-secondary/15 flex items-center justify-between text-xs"
              >
                <span className="truncate max-w-[80%] font-semibold text-foreground">{q.name}</span>
                <span className={cn(
                  "text-[8px] font-black px-1.5 py-0.5 rounded border uppercase",
                  q.checked ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' : 'bg-amber-500/10 text-amber-600 border-amber-500/20'
                )}>{q.checked ? 'Passed':'Pending'}</span>
              </div>
            ))}
          </div>
        </div>

        {/* NCR list */}
        <div className="md:col-span-2 p-5 rounded-xl border border-border bg-card shadow-sm flex flex-col h-[340px] text-left">
          <div className="flex items-center justify-between border-b border-border pb-3 mb-3">
            <span className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1">
              <ShieldAlert className="h-4 w-4 text-red-500 animate-pulse" /> Non-Conformance Reports (NCR) ({filteredNcrList.length})
            </span>
            <button 
              onClick={() => { setDesc(''); setModalOpen(true); }}
              className="p-1.5 rounded hover:bg-secondary text-primary transition-all border border-border cursor-pointer"
              title="Report NCR"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto space-y-3">
            {filteredNcrList.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted-foreground space-y-2 border border-dashed border-border rounded-xl">
                <Building2 className="h-7 w-7 mx-auto text-muted-foreground/50" />
                <p className="font-bold">No Quality records found for this project.</p>
              </div>
            ) : (
              filteredNcrList.map((n) => (
                <div key={n.id} className="p-3 border border-border rounded-lg bg-secondary/15 flex items-start justify-between gap-4 text-xs hover:border-primary/20 transition-all">
                  <div className="space-y-1.5 text-left flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-foreground">{n.refCode}</span>
                      {isAllProjects && (
                        <span className="px-2 py-0.5 text-[9px] font-extrabold rounded bg-[#0F4C81]/10 text-[#0F4C81] border border-[#0F4C81]/20">
                          {n.projectName}
                        </span>
                      )}
                      <span className={cn(
                        "text-[8px] font-black px-1.5 py-0.5 rounded border uppercase",
                        n.priority === 'HIGH' ? 'bg-red-500/10 text-red-600 border-red-500/20' : 'bg-secondary border-border text-muted-foreground'
                      )}>{n.priority}</span>
                    </div>
                    <p className="text-[10px] text-muted-foreground leading-snug">{n.description}</p>
                  </div>
                  
                  <button 
                    onClick={() => resolveNcr(n.id)}
                    disabled={n.status === 'RESOLVED'}
                    className={cn(
                      "px-2.5 py-1 rounded text-[9px] font-bold border transition-all shrink-0 cursor-pointer",
                      n.status === 'RESOLVED' 
                        ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20 cursor-not-allowed' 
                        : 'bg-background hover:bg-secondary text-muted-foreground'
                    )}
                  >
                    {n.status === 'RESOLVED' ? 'Resolved' : 'Mark Resolved'}
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* NCR Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-border bg-card">
              <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider">Report Quality Defect (NCR) - {currentProject.name}</h3>
              <button onClick={() => setModalOpen(false)} className="p-1 rounded-md hover:bg-secondary text-muted-foreground cursor-pointer"><X className="h-4 w-4" /></button>
            </div>
            <form onSubmit={handleAddNcr} className="p-5 space-y-4 text-left">
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Defect Description</label>
                <textarea value={desc} onChange={e => setDesc(e.target.value)} required rows={4} className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none" />
              </div>
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Priority Severity</label>
                <select value={priority} onChange={e => setPriority(e.target.value as any)} className="w-full px-2 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none">
                  <option value="HIGH">High Priority</option>
                  <option value="MEDIUM">Medium Priority</option>
                  <option value="LOW">Low Priority</option>
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-xs rounded-lg border border-border hover:bg-secondary cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] cursor-pointer">File NCR</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
