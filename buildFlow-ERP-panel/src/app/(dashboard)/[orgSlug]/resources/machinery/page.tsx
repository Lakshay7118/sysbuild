'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { 
  Building, User, Calendar, Wrench, ShieldCheck, Clock, Gauge, Fuel
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface HeavyMachinery {
  id: string;
  name: string;
  runningHours: number;
  fuelLevel: number; // %
  maintenanceDate: string;
  driver: string;
  status: 'AVAILABLE' | 'IN_USE' | 'MAINTENANCE';
}

export default function MachineryPage() {
  const [machineries, setMachineries] = useState<HeavyMachinery[]>([
    { id: '1', name: 'Caterpillar 320 Excavator', runningHours: 1240, fuelLevel: 68, maintenanceDate: '2026-07-25', driver: 'James Carter', status: 'IN_USE' },
    { id: '2', name: 'Liebherr Tower Crane L3', runningHours: 850, fuelLevel: 92, maintenanceDate: '2026-08-01', driver: 'Sarah Connor', status: 'AVAILABLE' },
    { id: '3', name: 'Bobcat Skid Steer S450', runningHours: 420, fuelLevel: 15, maintenanceDate: '2026-07-16', driver: 'Dave Miller', status: 'MAINTENANCE' }
  ]);

  const toggleStatus = (id: string, stat: HeavyMachinery['status']) => {
    setMachineries(prev => prev.map(m => m.id === id ? { ...m, status: stat } : m));
  };

  const handleMaintenanceSchedule = (id: string) => {
    alert('Machinery maintenance schedule request dispatched successfully to site manager logs!');
  };

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Heavy Machinery Roster"
        description="Verify heavy machinery availability toggles, track engine running hours, fuel levels, and operators."
      />

      <div className="grid gap-6 md:grid-cols-3">
        {machineries.map((m) => (
          <div key={m.id} className="p-5 rounded-xl border border-border bg-card shadow-sm flex flex-col space-y-4 hover:border-primary/20 transition-all text-left">
            <div className="flex items-start justify-between border-b border-border pb-3">
              <div className="space-y-1">
                <h4 className="font-extrabold text-xs text-foreground uppercase tracking-wide">{m.name}</h4>
                <span className="text-[10px] text-muted-foreground block font-semibold flex items-center gap-1"><User className="h-3 w-3" /> Driver: {m.driver}</span>
              </div>
              <span className={cn(
                "text-[8px] font-black px-1.5 py-0.5 rounded border uppercase",
                m.status === 'AVAILABLE' ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' :
                m.status === 'IN_USE' ? 'bg-blue-500/10 text-blue-600 border-blue-500/20' :
                'bg-red-500/10 text-red-600 border-red-500/20'
              )}>{m.status.replace('_', ' ')}</span>
            </div>

            <div className="text-xs space-y-2.5 text-muted-foreground flex-1">
              <div className="flex justify-between items-center">
                <span className="flex items-center gap-1.5"><Clock className="h-4 w-4" /> Running Hours:</span>
                <span className="font-black text-foreground">{m.runningHours.toLocaleString()} Hrs</span>
              </div>
              <div className="space-y-1.5">
                <div className="flex justify-between items-center text-[10px] font-bold">
                  <span className="flex items-center gap-1"><Fuel className="h-3.5 w-3.5" /> Fuel Level</span>
                  <span className="text-foreground">{m.fuelLevel}%</span>
                </div>
                <div className="w-full bg-secondary h-1.5 rounded-full overflow-hidden">
                  <div className={cn("h-full", m.fuelLevel < 20 ? 'bg-red-500':'bg-primary')} style={{ width: `${m.fuelLevel}%` }} />
                </div>
              </div>
              <div className="flex justify-between items-center pt-2 border-t border-border/80">
                <span>Next Service Date:</span>
                <span className="font-semibold text-foreground flex items-center gap-1"><Calendar className="h-3.5 w-3.5" /> {m.maintenanceDate}</span>
              </div>
            </div>

            <div className="pt-3 border-t border-border/80 flex items-center justify-between gap-2 text-[10px] font-bold">
              <select 
                value={m.status} 
                onChange={e => toggleStatus(m.id, e.target.value as any)}
                className="bg-background border border-border rounded px-2.5 py-1 focus:outline-none"
              >
                <option value="AVAILABLE">Available</option>
                <option value="IN_USE">In Use</option>
                <option value="MAINTENANCE">Maintenance</option>
              </select>

              <button 
                onClick={() => handleMaintenanceSchedule(m.id)}
                className="px-3.5 py-1.5 rounded-lg border border-border bg-background hover:bg-secondary text-primary transition-all shadow-sm"
              >
                Schedule Service
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
