'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { 
  Plus, Check, X, ShieldAlert, Calendar, ClipboardList, Wrench, ShieldCheck, Sun, CloudRain, Cloud, Wind, Save
} from 'lucide-react';
import { cn } from '@/lib/utils';

export default function DprPage() {
  const [weather, setWeather] = useState<'Sunny' | 'Rainy' | 'Windy' | 'Overcast'>('Sunny');
  const [workDone, setWorkDone] = useState('Completed steel reinforcement framing layout for core slab column 3.');
  const [labourCount, setLabourCount] = useState(38);
  const [cementUsed, setCementUsed] = useState(120);
  const [rebarUsed, setRebarUsed] = useState(15);
  const [hasDelays, setHasDelays] = useState(false);
  const [delayDesc, setDelayDesc] = useState('');

  const handleSave = () => {
    alert('Daily Progress Report (DPR) successfully compiled and logged to site manager dashboard!');
  };

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Daily Progress Report (DPR)"
        description="Verify daily weather shifts, record labor crews, track materials volumes used, and flag delay warnings."
      />

      <div className="grid gap-6 md:grid-cols-3">
        {/* Core DPR input desk */}
        <div className="md:col-span-2 p-5 rounded-xl border border-border bg-card shadow-sm space-y-4 text-left">
          <h4 className="text-xs font-black text-foreground uppercase tracking-wide border-b border-border pb-2.5">DPR Entry Workspace</h4>
          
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
                className="rounded border-border text-primary"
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
        </div>

        {/* Summary side-panel */}
        <div className="p-5 rounded-xl border border-border bg-card shadow-sm flex flex-col justify-between h-full space-y-6">
          <div className="space-y-4">
            <h4 className="text-xs font-black text-foreground uppercase tracking-wide border-b border-border pb-2.5">DPR Summary View</h4>
            
            <div className="text-xs space-y-3.5 text-muted-foreground text-left">
              <div className="flex justify-between items-center">
                <span>Weather State:</span>
                <span className="font-semibold text-foreground flex items-center gap-1">
                  {weather === 'Sunny' ? <Sun className="h-4.5 w-4.5 text-amber-500" /> :
                   weather === 'Rainy' ? <CloudRain className="h-4.5 w-4.5 text-blue-500" /> :
                   weather === 'Windy' ? <Wind className="h-4.5 w-4.5 text-teal-500" /> :
                   <Cloud className="h-4.5 w-4.5 text-slate-500" />}
                  {weather}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Labor Force Size:</span>
                <span className="font-bold text-foreground">{labourCount} Workers</span>
              </div>
              <div className="flex justify-between">
                <span>Material Quantities:</span>
                <span className="font-semibold text-foreground">{cementUsed} Cement Bags, {rebarUsed} Steel Tons</span>
              </div>
              {hasDelays && (
                <div className="p-2.5 bg-red-500/10 border border-red-500/20 text-red-600 rounded text-[11px]">
                  <strong>Delayed:</strong> {delayDesc || 'Reason not logged.'}
                </div>
              )}
            </div>
          </div>

          <button 
            onClick={handleSave}
            className="w-full py-2.5 rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] text-xs font-bold shadow-md flex items-center justify-center gap-1.5"
          >
            <Save className="h-4 w-4" /> Save Daily DPR
          </button>
        </div>
      </div>
    </div>
  );
}
