'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { 
  Calendar, Clock, Filter, AlertCircle
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface CalendarEvent {
  title: string;
  category: 'Meetings' | 'Leaves' | 'Deadlines' | 'Deliveries' | 'Site Visits' | 'Tasks' | 'Reminders';
  date: string;
  time: string;
}

export default function CalendarPage() {
  const [activeCategory, setActiveCategory] = useState<string>('ALL');

  const [events] = useState<CalendarEvent[]>([
    { title: 'Project Proposal Review Meeting', category: 'Meetings', date: '2026-07-20', time: '10:00 AM' },
    { title: 'Sarah Connor (Annual Leave)', category: 'Leaves', date: '2026-07-24', time: 'All Day' },
    { title: 'Steel structures milestone deadline', category: 'Deadlines', date: '2026-07-25', time: '05:00 PM' },
    { title: 'Depot A sand materials delivery', category: 'Deliveries', date: '2026-07-22', time: '09:00 AM' },
    { title: 'Safety inspection site walkthrough', category: 'Site Visits', date: '2026-07-15', time: '11:15 AM' },
    { title: 'Slab moisture verification test', category: 'Tasks', date: '2026-07-16', time: '02:30 PM' },
    { title: 'Reorder steel rebar inventory reminder', category: 'Reminders', date: '2026-07-25', time: '08:00 AM' }
  ]);

  const filteredEvents = events.filter(e => activeCategory === 'ALL' || e.category === activeCategory);

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Site Calendars & Schedules"
        description="Verify active meetings, leaves schedules, materials deliveries, and project milestone target deadlines."
      />

      {/* Category selector tags */}
      <div className="flex border-b border-border text-[9px] font-black uppercase tracking-wider gap-4 pb-2.5 select-none overflow-x-auto">
        {['ALL', 'Meetings', 'Leaves', 'Deadlines', 'Deliveries', 'Site Visits', 'Tasks', 'Reminders'].map(cat => (
          <button 
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={cn("pb-1.5 border-b-2 px-1 shrink-0", activeCategory === cat ? 'border-primary text-primary' : 'border-transparent text-muted-foreground')}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {/* Calendar visual monthly sheet */}
        <div className="md:col-span-2 p-5 rounded-xl border border-border bg-card shadow-sm space-y-4">
          <h4 className="font-extrabold text-xs text-foreground uppercase tracking-wide border-b border-border pb-2.5">July 2026 Scheduler Sheet</h4>
          
          <div className="grid grid-cols-7 gap-2 text-center text-xs font-semibold">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => (
              <span key={day} className="text-[10px] uppercase font-bold text-muted-foreground py-1">{day}</span>
            ))}
            {/* Days placeholder layout */}
            {Array.from({ length: 31 }, (_, i) => {
              const dayNum = i + 1;
              const dayString = `2026-07-${dayNum.toString().padStart(2, '0')}`;
              const dayEvents = events.filter(e => e.date === dayString);

              return (
                <div key={i} className="min-h-[56px] border border-border/60 rounded bg-secondary/5 p-1 flex flex-col justify-between text-left hover:bg-secondary/15 transition-all">
                  <span className="text-[9px] font-bold text-muted-foreground">{dayNum}</span>
                  {dayEvents.map((de, idx) => (
                    <span key={idx} className="text-[7px] font-black uppercase bg-primary/10 text-primary border border-primary/20 px-1 py-0.5 rounded block truncate" title={de.title}>{de.category}</span>
                  ))}
                </div>
              );
            })}
          </div>
        </div>

        {/* Selected List */}
        <div className="p-5 rounded-xl border border-border bg-card shadow-sm flex flex-col h-[380px]">
          <h4 className="text-xs font-black text-foreground uppercase tracking-wide border-b border-border pb-2.5 flex items-center gap-1.5 mb-4">
            <Clock className="h-4.5 w-4.5 text-primary" /> Category Events Logs
          </h4>
          <div className="flex-1 overflow-y-auto space-y-3">
            {filteredEvents.length > 0 ? (
              filteredEvents.map((e, idx) => (
                <div key={idx} className="p-3 border border-border rounded-lg bg-secondary/15 space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="font-bold text-foreground">{e.title}</span>
                    <span className="text-[8px] font-black px-1.5 py-0.5 rounded border bg-primary/10 text-primary border-primary/20 uppercase shrink-0">{e.category}</span>
                  </div>
                  <div className="text-[9px] text-muted-foreground font-semibold">Scheduled: {e.date} at {e.time}</div>
                </div>
              ))
            ) : (
              <div className="flex flex-col items-center justify-center py-20 text-muted-foreground text-xs space-y-2">
                <AlertCircle className="h-6 w-6 text-muted-foreground/60" />
                <span>No events matching filters.</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
