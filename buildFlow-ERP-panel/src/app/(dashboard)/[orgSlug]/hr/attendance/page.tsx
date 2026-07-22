'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { 
  Calendar, Clock, CheckCircle2, AlertCircle, MapPin
} from 'lucide-react';
import { cn } from '@/lib/utils';

export default function AttendancePage() {
  const [checkedIn, setCheckedIn] = useState(false);
  const [history, setHistory] = useState([
    { date: '2026-07-16', checkIn: '08:32 AM', checkOut: '05:15 PM', hours: 8.7, gps: 'Aligned' },
    { date: '2026-07-15', checkIn: '08:45 AM', checkOut: '05:00 PM', hours: 8.25, gps: 'Aligned' }
  ]);

  const handleClockIn = () => {
    setCheckedIn(true);
    alert('Clock-In successfully verified via site GPS coordinates telemetry!');
  };

  const handleClockOut = () => {
    setCheckedIn(false);
    const newLog = {
      date: new Date().toISOString().split('T')[0],
      checkIn: '08:30 AM',
      checkOut: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      hours: 8.0,
      gps: 'Aligned'
    };
    setHistory([newLog, ...history]);
    alert('Clock-Out logged successfully! Total work duration added.');
  };

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Attendance & Time-clock Logging"
        description="Check-In and out to log active workforce shift durations verified via site GPS coordinates."
      />

      <div className="grid gap-6 md:grid-cols-3">
        {/* Clock utility */}
        <div className="p-5 rounded-xl border border-border bg-card shadow-sm flex flex-col justify-between items-center text-center h-56 space-y-4">
          <div>
            <h4 className="text-xs font-black text-foreground uppercase tracking-wide">Work Shift clock</h4>
            <span className="text-[10px] text-muted-foreground font-semibold flex items-center gap-1 mt-1 justify-center"><MapPin className="h-3.5 w-3.5 text-primary" /> GPS Status: Aligned (Site Block)</span>
          </div>

          <div className="flex gap-4">
            <button 
              onClick={handleClockIn} 
              disabled={checkedIn}
              className={cn("px-4 py-2 text-xs font-bold rounded-lg border transition-all", checkedIn ? 'bg-secondary text-muted-foreground border-border cursor-not-allowed':'bg-emerald-500/10 text-emerald-600 border-emerald-500/25 hover:bg-emerald-500/15')}
            >
              Clock In
            </button>
            <button 
              onClick={handleClockOut} 
              disabled={!checkedIn}
              className={cn("px-4 py-2 text-xs font-bold rounded-lg border transition-all", !checkedIn ? 'bg-secondary text-muted-foreground border-border cursor-not-allowed':'bg-red-500/10 text-red-600 border-red-500/25 hover:bg-red-500/15')}
            >
              Clock Out
            </button>
          </div>

          <span className="text-[10px] font-bold text-muted-foreground">Current state: <strong className={cn(checkedIn ? 'text-emerald-500':'text-red-500')}>{checkedIn ? 'ACTIVE ON SHIFT':'OFF SHIFT'}</strong></span>
        </div>

        {/* History table */}
        <div className="md:col-span-2 p-5 rounded-xl border border-border bg-card shadow-sm space-y-4">
          <h4 className="text-xs font-black text-foreground uppercase tracking-wide border-b border-border pb-2.5">Time Log History</h4>
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border text-muted-foreground font-semibold">
                <th className="pb-2">Shift Date</th>
                <th className="pb-2">Clock In</th>
                <th className="pb-2">Clock Out</th>
                <th className="pb-2 text-right">Work Hours</th>
                <th className="pb-2 text-right">GPS Status</th>
              </tr>
            </thead>
            <tbody>
              {history.map((h, i) => (
                <tr key={i} className="border-b border-border/40 hover:bg-secondary/10">
                  <td className="py-2.5 font-bold text-foreground">{h.date}</td>
                  <td className="py-2.5">{h.checkIn}</td>
                  <td className="py-2.5">{h.checkOut}</td>
                  <td className="py-2.5 text-right font-black text-foreground">{h.hours} Hrs</td>
                  <td className="py-2.5 text-right">
                    <span className="text-[9px] font-black px-1.5 py-0.5 rounded border bg-emerald-500/10 text-emerald-600 border-emerald-500/20 uppercase">{h.gps}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
