'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { SiteOpsProjectSelector } from '@/components/site-operations/project-selector';
import { useSiteOpsProjectStore } from '@/store/siteOpsProject.store';
import { 
  Plus, Check, X, ShieldAlert, Calendar, ClipboardList, Wrench, ShieldCheck, Sun, CloudRain, Cloud, Wind, Save, Building2
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface DprRecord {
  id: string;
  projectId: string;
  projectName: string;
  date: string;
  weather: 'Sunny' | 'Rainy' | 'Windy' | 'Overcast';
  workDone: string;
  labourCount: number;
  cementUsed: number;
  rebarUsed: number;
  hasDelays: boolean;
  delayDesc?: string;
}

const INITIAL_DPR_RECORDS: DprRecord[] = [
  {
    id: 'dpr-1',
    projectId: 'proj-1',
    projectName: 'ABC Tower',
    date: '2026-07-29',
    weather: 'Sunny',
    workDone: 'Completed steel reinforcement framing layout for core slab column 3.',
    labourCount: 38,
    cementUsed: 120,
    rebarUsed: 15,
    hasDelays: false
  },
  {
    id: 'dpr-2',
    projectId: 'proj-2',
    projectName: 'Metro Station Block C',
    date: '2026-07-29',
    weather: 'Overcast',
    workDone: 'Excavation trenching completed for utility conduit lines line B.',
    labourCount: 24,
    cementUsed: 80,
    rebarUsed: 8,
    hasDelays: true,
    delayDesc: 'Groundwater seepage delayed trenching by 2 hours.'
  },
  {
    id: 'dpr-3',
    projectId: 'proj-4',
    projectName: 'Harbour Bridge Expansion',
    date: '2026-07-28',
    weather: 'Windy',
    workDone: 'High-wind safety inspection passed; girder support bracket installation.',
    labourCount: 42,
    cementUsed: 200,
    rebarUsed: 30,
    hasDelays: false
  }
];

export default function DprPage() {
  const { selectedProjectId, getSelectedProject } = useSiteOpsProjectStore();
  const currentProject = getSelectedProject();
  const isAllProjects = selectedProjectId === 'ALL';

  const [records, setRecords] = useState<DprRecord[]>(INITIAL_DPR_RECORDS);

  // Form input states
  const [weather, setWeather] = useState<'Sunny' | 'Rainy' | 'Windy' | 'Overcast'>('Sunny');
  const [workDone, setWorkDone] = useState('Completed structural inspection and concrete pour setup.');
  const [labourCount, setLabourCount] = useState(30);
  const [cementUsed, setCementUsed] = useState(100);
  const [rebarUsed, setRebarUsed] = useState(12);
  const [hasDelays, setHasDelays] = useState(false);
  const [delayDesc, setDelayDesc] = useState('');

  // Filter records by selected project
  const filteredRecords = records.filter((r) =>
    isAllProjects ? true : r.projectId === selectedProjectId
  );

  const handleSave = () => {
    const targetProjId = isAllProjects ? 'proj-1' : selectedProjectId;
    const targetProjName = isAllProjects ? 'ABC Tower' : currentProject.name;

    const newRecord: DprRecord = {
      id: `dpr-${Date.now()}`,
      projectId: targetProjId,
      projectName: targetProjName,
      date: new Date().toISOString().split('T')[0],
      weather,
      workDone,
      labourCount,
      cementUsed,
      rebarUsed,
      hasDelays,
      delayDesc: hasDelays ? delayDesc : undefined
    };

    setRecords([newRecord, ...records]);
    alert(`DPR record successfully compiled and saved for project: ${targetProjName}!`);
  };

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      {/* Top Project Selector Bar */}
      <div className="flex items-center justify-between gap-4 border-b border-border pb-4">
        <SiteOpsProjectSelector />
        <span className="text-xs font-semibold text-muted-foreground">
          Showing <strong>{filteredRecords.length}</strong> DPR entries
        </span>
      </div>

      <PageHeader
        title={`Daily Progress Report (DPR)`}
        description={`Verify daily weather shifts, record labor crews, track materials volumes used, and flag delay warnings.`}
        actions={
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 text-xs font-extrabold rounded-full bg-[#0F4C81]/10 text-[#0F4C81] border border-[#0F4C81]/30">
              Project: {currentProject.name}
            </span>
          </div>
        }
      />

      <div className="grid gap-6 md:grid-cols-3">
        {/* Core DPR input desk */}
        <div className="md:col-span-2 p-5 rounded-xl border border-border bg-card shadow-sm space-y-4 text-left">
          <div className="flex items-center justify-between border-b border-border pb-2.5">
            <h4 className="text-xs font-black text-foreground uppercase tracking-wide">
              DPR Entry Workspace ({isAllProjects ? 'Target Project: ABC Tower' : `Project: ${currentProject.name}`})
            </h4>
            <span className="text-[10px] font-bold text-muted-foreground">Date: {new Date().toISOString().split('T')[0]}</span>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-[10px] font-bold text-muted-foreground uppercase block mb-1.5">Weather Status</label>
              <select 
                value={weather} 
                onChange={e => setWeather(e.target.value as any)}
                className="w-full px-2 py-2 text-xs rounded-md border border-border bg-background focus:outline-none text-foreground"
              >
                <option value="Sunny">Sunny</option>
                <option value="Rainy">Rainy</option>
                <option value="Windy">Windy</option>
                <option value="Overcast">Overcast</option>
              </select>
            </div>
            <div>
              <label className="text-[10px] font-bold text-muted-foreground uppercase block mb-1.5">Workforce Crew Onsite</label>
              <input 
                type="number" 
                value={labourCount} 
                onChange={e => setLabourCount(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background focus:outline-none text-foreground"
              />
            </div>
          </div>

          <div>
            <label className="text-[10px] font-bold text-muted-foreground uppercase block mb-1.5">Work Done Summary</label>
            <textarea 
              value={workDone} 
              onChange={e => setWorkDone(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background focus:outline-none text-foreground"
            />
          </div>

          <div className="grid grid-cols-2 gap-4 border-t border-border/80 pt-3">
            <div>
              <label className="text-[10px] font-bold text-muted-foreground uppercase block mb-1.5">Cement Used (Bags)</label>
              <input 
                type="number" 
                value={cementUsed} 
                onChange={e => setCementUsed(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background focus:outline-none text-foreground"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-muted-foreground uppercase block mb-1.5">Steel Rebar Sourced (Tons)</label>
              <input 
                type="number" 
                value={rebarUsed} 
                onChange={e => setRebarUsed(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background focus:outline-none text-foreground"
              />
            </div>
          </div>

          <div className="border-t border-border/80 pt-3 space-y-2">
            <div className="flex items-center gap-2">
              <input 
                type="checkbox" 
                checked={hasDelays} 
                onChange={e => setHasDelays(e.target.checked)}
                className="rounded border-border text-primary cursor-pointer"
                id="delayCheck"
              />
              <label htmlFor="delayCheck" className="text-[10px] font-bold text-muted-foreground uppercase cursor-pointer">Flag Schedule Delays</label>
            </div>
            {hasDelays && (
              <input 
                type="text" 
                placeholder="Log delay reason..." 
                value={delayDesc} 
                onChange={e => setDelayDesc(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background focus:outline-none text-foreground"
              />
            )}
          </div>

          <div className="pt-2">
            <button 
              onClick={handleSave}
              className="px-4 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] transition-all shadow-md flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="h-4 w-4" /> Save DPR Entry
            </button>
          </div>
        </div>

        {/* Filtered Records List Panel */}
        <div className="p-5 rounded-xl border border-border bg-card shadow-sm flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-border pb-2.5">
              <h4 className="text-xs font-black text-foreground uppercase tracking-wide">
                DPR Log History
              </h4>
              <span className="text-[10px] font-bold text-muted-foreground">{filteredRecords.length} Entries</span>
            </div>

            {filteredRecords.length === 0 ? (
              <div className="p-6 text-center text-xs text-muted-foreground space-y-2 border border-dashed border-border rounded-xl">
                <Building2 className="h-8 w-8 mx-auto text-muted-foreground/50" />
                <p className="font-bold">No DPR records found for this project.</p>
                <p className="text-[10px]">Select "All Projects" or choose a different project from the top selector.</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[380px] overflow-y-auto">
                {filteredRecords.map((r) => (
                  <div key={r.id} className="p-3 border border-border rounded-lg bg-secondary/15 space-y-2 text-xs hover:border-primary/20 transition-all text-left">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-foreground">{r.date}</span>
                      {isAllProjects && (
                        <span className="px-2 py-0.5 text-[9px] font-extrabold rounded bg-[#0F4C81]/10 text-[#0F4C81] border border-[#0F4C81]/20">
                          {r.projectName}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-muted-foreground leading-snug">{r.workDone}</p>
                    <div className="flex items-center justify-between text-[10px] text-muted-foreground font-semibold pt-1 border-t border-border/60">
                      <span>Crew: {r.labourCount} workers</span>
                      <span>Materials: {r.cementUsed} bags cement, {r.rebarUsed}t steel</span>
                    </div>
                    {r.hasDelays && (
                      <div className="p-2 bg-red-500/10 border border-red-500/20 text-red-600 rounded text-[10px]">
                        <strong>Delay:</strong> {r.delayDesc || 'Flagged'}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
