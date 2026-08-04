'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { 
  Calendar, CheckCircle2, Clock, AlertTriangle, Play, HelpCircle
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface TaskItem {
  id: string;
  name: string;
  startCol: number; // grid coordinate
  spanCol: number;  // grid length
  progress: number;
  dependencies: string[];
  critical: boolean;
  deadline: string;
}

export default function PlanningPage() {
  const [tasks] = useState<TaskItem[]>([
    { id: '1', name: 'Site Clearing & Survey', startCol: 1, spanCol: 2, progress: 100, dependencies: [], critical: false, deadline: '2026-07-05' },
    { id: '2', name: 'Pit Excavation', startCol: 3, spanCol: 3, progress: 100, dependencies: ['Site Clearing'], critical: true, deadline: '2026-07-15' },
    { id: '3', name: 'Foundation Slab Pouring', startCol: 6, spanCol: 3, progress: 75, dependencies: ['Pit Excavation'], critical: true, deadline: '2026-07-28' },
    { id: '4', name: 'Pillar Column Framing', startCol: 9, spanCol: 4, progress: 10, dependencies: ['Foundation Slab'], critical: true, deadline: '2026-08-15' }
  ]);

  const [highlightCritical, setHighlightCritical] = useState(false);

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Planning Schedules & Gantt Chart"
        description="Verify milestones, audit task dependency lines, and toggle Critical Path safety overrides."
        actions={
          <button 
            onClick={() => setHighlightCritical(!highlightCritical)}
            className={cn(
              "px-4 py-2 text-xs font-bold rounded-lg border transition-all shadow-sm",
              highlightCritical 
                ? "bg-red-500/10 text-red-600 border-red-500/25" 
                : "bg-card border-border hover:bg-secondary text-muted-foreground"
            )}
          >
            {highlightCritical ? 'Critical Path Highlighted' : 'Toggle Critical Path'}
          </button>
        }
      />

      {/* Milestones check list */}
      <div className="grid gap-6 md:grid-cols-3">
        <div className="md:col-span-2 p-5 rounded-xl border border-border bg-card shadow-sm space-y-4">
          <h4 className="text-xs font-black text-foreground uppercase tracking-wide border-b border-border pb-2.5">Schedule Gantt Timeline</h4>
          
          {/* Gantt grid header days */}
          <div className="grid grid-cols-12 text-[9px] font-bold text-muted-foreground border-b border-border/60 pb-1.5 uppercase text-center">
            <div className="col-span-4 text-left">Task Item</div>
            <div>W1</div>
            <div>W2</div>
            <div>W3</div>
            <div>W4</div>
            <div>W5</div>
            <div>W6</div>
            <div>W7</div>
            <div>W8</div>
          </div>

          {/* Gantt Bars */}
          <div className="space-y-4 pt-2">
            {tasks.map(t => (
              <div key={t.id} className="grid grid-cols-12 items-center text-xs text-left">
                <div className="col-span-4 pr-2 font-bold truncate text-[11px] text-foreground" title={t.name}>{t.name}</div>
                
                {/* Gantt track space */}
                <div className="col-span-8 grid grid-cols-8 gap-1 h-6 relative bg-secondary/15 rounded">
                  <div 
                    className={cn(
                      "h-full rounded relative flex items-center justify-between px-2 font-semibold text-[8px] text-white shadow-sm border",
                      highlightCritical && t.critical 
                        ? 'bg-red-500/80 border-red-500/20' 
                        : t.progress === 100 
                          ? 'bg-emerald-500/85 border-emerald-500/20' 
                          : 'bg-[#0F4C81]/85 border-[#0F4C81]/20'
                    )}
                    style={{ 
                      gridColumnStart: t.startCol, 
                      gridColumnEnd: t.startCol + t.spanCol 
                    }}
                  >
                    <span>{t.progress}%</span>
                    <span className="hidden sm:inline opacity-75">{t.deadline}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Task dependencies panel */}
        <div className="p-5 rounded-xl border border-border bg-card shadow-sm space-y-4">
          <h4 className="text-xs font-black text-foreground uppercase tracking-wide border-b border-border pb-2.5">Task Dependencies</h4>
          <div className="space-y-3">
            {tasks.map(t => (
              <div key={t.id} className="p-3 border border-border rounded-lg bg-secondary/15 text-[11px] space-y-1">
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-primary" />
                  <span className="font-bold text-foreground">{t.name}</span>
                </div>
                <div className="text-[10px] text-muted-foreground">
                  {t.dependencies.length > 0 ? (
                    <span>Depends on: <strong className="text-foreground">{t.dependencies.join(', ')}</strong></span>
                  ) : (
                    <span>No dependencies</span>
                  )}
                </div>
                <div className="text-[9px] font-bold text-muted-foreground">Deadline: {t.deadline}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
