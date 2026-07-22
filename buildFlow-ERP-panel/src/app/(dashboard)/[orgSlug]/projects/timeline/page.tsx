'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { 
  Calendar, Clock, AlertTriangle, AlertCircle, ChevronLeft, ChevronRight
} from 'lucide-react';
import { cn } from '@/lib/utils';

export default function TimelinePage() {
  const [currentMonth] = useState('July 2026');

  // Days list grid
  const days = Array.from({ length: 31 }, (_, i) => ({
    day: i + 1,
    events: i + 1 === 10 ? [{ title: 'Site Clear Fin.', delay: false }] :
            i + 1 === 15 ? [{ title: 'Steel Rebar Delayed', delay: true }] :
            i + 1 === 20 ? [{ title: 'Excavation End', delay: false }] :
            i + 1 === 28 ? [{ title: 'Slab Pouring Target', delay: false }] : []
  }));

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Timeline & Calendar View"
        description="Verify monthly project schedules, audit delays, and view upcoming milestones."
      />

      <div className="grid gap-6 md:grid-cols-3">
        {/* Calendar visual grid */}
        <div className="md:col-span-2 p-5 rounded-xl border border-border bg-card shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <h4 className="text-xs font-black text-foreground uppercase tracking-wide">{currentMonth}</h4>
            <div className="flex gap-1.5">
              <button className="p-1 rounded border border-border hover:bg-secondary"><ChevronLeft className="h-4 w-4" /></button>
              <button className="p-1 rounded border border-border hover:bg-secondary"><ChevronRight className="h-4 w-4" /></button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(w => (
              <span key={w} className="text-[9px] font-bold text-muted-foreground uppercase pb-1">{w}</span>
            ))}
            {days.map(d => (
              <div key={d.day} className="aspect-square p-1 border border-border rounded bg-secondary/10 flex flex-col justify-between items-start min-h-[50px] relative hover:bg-secondary/20 transition-all select-none">
                <span className="text-[9px] text-muted-foreground font-semibold">{d.day}</span>
                {d.events.map((ev, i) => (
                  <span 
                    key={i} 
                    className={cn(
                      "text-[8px] font-bold p-0.5 rounded uppercase leading-none truncate block w-full text-center border mt-0.5",
                      ev.delay 
                        ? 'bg-red-500/10 text-red-600 border-red-500/20 animate-pulse' 
                        : 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
                    )}
                    title={ev.title}
                  >
                    {ev.title}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Delay Warnings */}
        <div className="p-5 rounded-xl border border-border bg-card shadow-sm space-y-4">
          <h4 className="text-xs font-black text-foreground uppercase tracking-wide border-b border-border pb-2.5">Delay Indicators</h4>
          <div className="space-y-3 text-xs">
            <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-600 rounded-lg flex items-start gap-2">
              <AlertTriangle className="h-4.5 w-4.5 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <span className="font-bold uppercase text-[9px] block">Material Supply Bottleneck</span>
                <p className="leading-relaxed text-[11px]">Steel rebar shipment delayed at Sydney port. Foundations completion date slipped 5 days.</p>
              </div>
            </div>

            <div className="p-3 bg-amber-500/10 border border-amber-500/25 text-amber-600 rounded-lg flex items-start gap-2">
              <AlertCircle className="h-4.5 w-4.5 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <span className="font-bold uppercase text-[9px] block">MOM Action Overdue</span>
                <p className="leading-relaxed text-[11px]">Pumping station clearance specs check is overdue by 2 days. Critical path unaffected but tight.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
