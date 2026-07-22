'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { 
  CheckCircle2, Clock, AlertCircle, Calendar, ArrowRight
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface Milestone {
  id: string;
  name: string;
  targetDate: string;
  status: 'COMPLETED' | 'IN_PROGRESS' | 'DELAYED';
  details: string;
}

export default function MilestonesPage() {
  const [milestones] = useState<Milestone[]>([
    { id: '1', name: 'Site Clearing & Surveying', targetDate: '2026-07-05', status: 'COMPLETED', details: 'Acreage markers locked and verified by council inspectors.' },
    { id: '2', name: 'Pit Excavation Work Scope', targetDate: '2026-07-15', status: 'COMPLETED', details: 'All structural sand piles cleared and loaded.' },
    { id: '3', name: 'Foundation Concrete Slab Pouring', targetDate: '2026-07-28', status: 'IN_PROGRESS', details: 'Slab reinforcement rebar laying in progress.' },
    { id: '4', name: 'Core Pillar Frame Pillars', targetDate: '2026-08-15', status: 'DELAYED', details: 'Steel framing delays due to logistics bottlenecks.' }
  ]);

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Project Milestones Checklist"
        description="Monitor status updates, target dates, and detailed description logs for critical path project milestones."
      />

      <div className="space-y-4">
        {milestones.map((m) => (
          <div key={m.id} className="p-4 rounded-xl border border-border bg-card shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-primary/20 transition-all">
            <div className="space-y-1.5 max-w-xl text-left">
              <div className="flex items-center gap-2">
                <span className={cn(
                  "text-[8px] font-black px-1.5 py-0.5 rounded border uppercase",
                  m.status === 'COMPLETED' ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' :
                  m.status === 'IN_PROGRESS' ? 'bg-blue-500/10 text-blue-600 border-blue-500/20' :
                  'bg-red-500/10 text-red-600 border-red-500/20'
                )}>{m.status.replace('_', ' ')}</span>
                <h4 className="font-bold text-xs text-foreground">{m.name}</h4>
              </div>
              <p className="text-[11px] text-muted-foreground leading-snug">{m.details}</p>
            </div>

            <div className="text-[10px] text-muted-foreground/80 font-bold flex items-center gap-1.5 shrink-0 bg-secondary/35 px-3 py-1.5 rounded-lg border border-border">
              <Calendar className="h-4 w-4 text-primary" />
              <span>Target: {m.targetDate}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
