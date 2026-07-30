'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { SiteOpsProjectSelector } from '@/components/site-operations/project-selector';
import { useSiteOpsProjectStore } from '@/store/siteOpsProject.store';
import { 
  Building, User, Calendar, ShieldCheck, ClipboardCheck, ShieldAlert, Plus, X, Upload, Building2
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface IncidentReport {
  id: string;
  projectId: string;
  projectName: string;
  title: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM';
  reportedDate: string;
  description: string;
  investigation: string;
  resolved: boolean;
}

const INITIAL_INCIDENTS: IncidentReport[] = [
  {
    id: 'inc-1',
    projectId: 'proj-1',
    projectName: 'ABC Tower',
    title: 'Excavation pit water-logging',
    severity: 'HIGH',
    reportedDate: '2026-07-16',
    description: 'Heavy rainfall overnight caused 150mm pit water build-up, blocking foundation slab access.',
    investigation: 'Pumping valve hoses activated. Verification check shows clearance in 3 hours.',
    resolved: false
  },
  {
    id: 'inc-2',
    projectId: 'proj-2',
    projectName: 'Metro Station Block C',
    title: 'High-voltage cable tray clearance alert',
    severity: 'CRITICAL',
    reportedDate: '2026-07-22',
    description: 'Utility line contractor exposed unshielded high-voltage conduit line during excavation.',
    investigation: 'Power grid isolation switch engaged. NSW Energy authority inspector dispatched.',
    resolved: false
  },
  {
    id: 'inc-3',
    projectId: 'proj-4',
    projectName: 'Harbour Bridge Expansion',
    title: 'High-wind boom crane operation suspension',
    severity: 'MEDIUM',
    reportedDate: '2026-07-25',
    description: 'Wind speeds exceeded 45 km/h safety threshold during morning girder placement.',
    investigation: 'Crane operations temporarily halted until wind velocity dropped below 30 km/h.',
    resolved: true
  }
];

export default function IncidentsPage() {
  const { selectedProjectId, getSelectedProject } = useSiteOpsProjectStore();
  const currentProject = getSelectedProject();
  const isAllProjects = selectedProjectId === 'ALL';

  const [incidents, setIncidents] = useState<IncidentReport[]>(INITIAL_INCIDENTS);
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [severity, setSeverity] = useState<'CRITICAL' | 'HIGH' | 'MEDIUM'>('HIGH');
  const [description, setDescription] = useState('');

  // Filter incidents by selected project
  const filteredIncidents = incidents.filter((inc) =>
    isAllProjects ? true : inc.projectId === selectedProjectId
  );

  const handleAddIncident = (e: React.FormEvent) => {
    e.preventDefault();
    const targetProjId = isAllProjects ? 'proj-1' : selectedProjectId;
    const targetProjName = isAllProjects ? 'ABC Tower' : currentProject.name;

    const newInc: IncidentReport = {
      id: `inc_${Date.now()}`,
      projectId: targetProjId,
      projectName: targetProjName,
      title,
      severity,
      reportedDate: new Date().toISOString().split('T')[0],
      description,
      investigation: 'Initial review logged. Dispatching site safety team inspections.',
      resolved: false
    };
    setIncidents([newInc, ...incidents]);
    setModalOpen(false);
  };

  const resolveIncident = (id: string) => {
    setIncidents(prev => prev.map(inc => inc.id === id ? { ...inc, resolved: true } : inc));
  };

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      {/* Top Project Selector Bar */}
      <div className="flex items-center justify-between gap-4 border-b border-border pb-4">
        <SiteOpsProjectSelector />
        <span className="text-xs font-semibold text-muted-foreground">
          Showing <strong>{filteredIncidents.length}</strong> incident reports
        </span>
      </div>

      <PageHeader
        title="Site Incidents Desk & Logging"
        description="File safety/logistical incidents, track severity ratings, add investigation reports, and verify resolutions."
        actions={
          <div className="flex items-center gap-3">
            <span className="px-3 py-1 text-xs font-extrabold rounded-full bg-[#0F4C81]/10 text-[#0F4C81] border border-[#0F4C81]/30">
              Project: {currentProject.name}
            </span>
            <button 
              onClick={() => { setTitle(''); setDescription(''); setModalOpen(true); }}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] transition-all shadow-md cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Report Incident</span>
            </button>
          </div>
        }
      />

      {/* Grid listing */}
      {filteredIncidents.length === 0 ? (
        <div className="p-12 text-center text-xs text-muted-foreground space-y-3 border border-dashed border-border rounded-xl bg-card shadow-sm">
          <Building2 className="h-10 w-10 mx-auto text-muted-foreground/50" />
          <h4 className="text-sm font-bold text-foreground">No Incidents records found for this project.</h4>
          <p className="max-w-md mx-auto">There are no reported incidents for {currentProject.name}. Try selecting "All Projects" or report a new incident.</p>
        </div>
      ) : (
        <div className="space-y-4 text-left text-xs">
          {filteredIncidents.map((inc) => (
            <div key={inc.id} className="p-5 rounded-xl border border-border bg-card shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6 hover:border-primary/20 transition-all">
              <div className="space-y-3 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={cn(
                    "text-[8px] font-black px-1.5 py-0.5 rounded border uppercase",
                    inc.severity === 'CRITICAL' ? 'bg-red-500/10 text-red-600 border-red-500/20' :
                    inc.severity === 'HIGH' ? 'bg-amber-500/10 text-amber-600 border-amber-500/20' :
                    'bg-blue-500/10 text-blue-600 border-blue-500/20'
                  )}>{inc.severity}</span>
                  {isAllProjects && (
                    <span className="px-2 py-0.5 text-[9px] font-extrabold rounded bg-[#0F4C81]/10 text-[#0F4C81] border border-[#0F4C81]/20">
                      Project: {inc.projectName}
                    </span>
                  )}
                  <h4 className="font-extrabold text-xs text-foreground uppercase tracking-wide">{inc.title}</h4>
                </div>

                <p className="text-[11px] text-muted-foreground leading-snug">{inc.description}</p>

                <div className="p-3 bg-secondary/35 border border-border rounded-lg text-[10px] leading-relaxed text-foreground">
                  <span className="font-bold text-primary block mb-1">Investigation Report logs:</span>
                  {inc.investigation}
                </div>

                <div className="text-[9px] text-muted-foreground font-bold">Reported on: {inc.reportedDate}</div>
              </div>

              <div className="flex flex-col items-end gap-2.5 shrink-0">
                <div className="border border-dashed border-border/80 rounded-xl p-4 w-28 text-center cursor-pointer hover:bg-secondary/10 flex flex-col items-center justify-center gap-0.5 select-none" onClick={() => alert('Photo upload manager triggered.')}>
                  <Upload className="h-4 w-4 text-muted-foreground" />
                  <span className="text-[8px] text-muted-foreground font-bold">Add Site Photo</span>
                </div>

                <button 
                  onClick={() => resolveIncident(inc.id)}
                  disabled={inc.resolved}
                  className={cn(
                    "w-full px-3 py-1.5 rounded text-[10px] font-bold border transition-all cursor-pointer",
                    inc.resolved 
                      ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20 cursor-not-allowed' 
                      : 'bg-background hover:bg-secondary text-muted-foreground'
                  )}
                >
                  {inc.resolved ? 'Resolved' : 'Mark Resolved'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Report Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-border bg-card">
              <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider">File Incident Report - {currentProject.name}</h3>
              <button onClick={() => setModalOpen(false)} className="p-1 rounded-md hover:bg-secondary text-muted-foreground cursor-pointer"><X className="h-4 w-4" /></button>
            </div>
            <form onSubmit={handleAddIncident} className="p-5 space-y-4 text-left">
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Incident Title</label>
                <input type="text" value={title} onChange={e => setTitle(e.target.value)} required className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none" />
              </div>
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Incident Description</label>
                <textarea value={description} onChange={e => setDescription(e.target.value)} required rows={4} className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none" />
              </div>
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Severity Level</label>
                <select value={severity} onChange={e => setSeverity(e.target.value as any)} className="w-full px-2 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none">
                  <option value="CRITICAL">Critical Severity</option>
                  <option value="HIGH">High Severity</option>
                  <option value="MEDIUM">Medium Severity</option>
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-xs rounded-lg border border-border hover:bg-secondary cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] cursor-pointer">File Report</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
