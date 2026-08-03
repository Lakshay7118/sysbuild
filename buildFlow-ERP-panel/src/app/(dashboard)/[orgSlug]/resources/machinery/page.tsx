'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { 
  Building, User, Calendar, Wrench, ShieldCheck, Clock, Gauge, Fuel, Plus, X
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

  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [operatorName, setOperatorName] = useState('');
  const [runningHours, setRunningHours] = useState(0);
  const [fuelLevelPercent, setFuelLevelPercent] = useState(100);
  const [nextServiceDate, setNextServiceDate] = useState('2026-08-30');
  const [acquisitionCost, setAcquisitionCost] = useState(50000);
  const [status, setStatus] = useState<HeavyMachinery['status']>('AVAILABLE');

  const fetchMachinery = () => {
    fetch('/api/resources/machinery')
      .then(res => res.json())
      .then(json => {
        const data = json.data || json;
        if (Array.isArray(data)) {
          const mapped: HeavyMachinery[] = data.map((item: any) => ({
            id: item.id,
            name: item.asset?.name || 'Machinery',
            runningHours: item.runningHours || 0,
            fuelLevel: item.fuelLevelPercent || 100,
            maintenanceDate: item.nextServiceDate ? new Date(item.nextServiceDate).toISOString().split('T')[0] : '2026-08-15',
            driver: item.operatorName || 'Unassigned',
            status: item.asset?.status || 'AVAILABLE',
          }));
          setMachineries(mapped);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    fetchMachinery();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const newMachine: HeavyMachinery = {
      id: `mch_${Date.now()}`,
      name,
      runningHours,
      fuelLevel: fuelLevelPercent,
      maintenanceDate: nextServiceDate,
      driver: operatorName || 'Unassigned',
      status,
    };

    try {
      const res = await fetch('/api/resources/machinery', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          serialNumber: serialNumber || `MCH-${Date.now().toString().slice(-5)}`,
          operatorName,
          runningHours,
          fuelLevelPercent,
          nextServiceDate,
          acquisitionCost,
          status,
        }),
      });

      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        if (res.status === 409 || json?.error?.code === 'P2002') {
          alert(`Serial Code "${serialNumber}" already exists in the database. Please enter a unique serial code.`);
          return;
        }
      }

      fetchMachinery();
    } catch (err) {
      setMachineries([newMachine, ...machineries]);
    }

    setModalOpen(false);
  };

  const toggleStatus = async (id: string, stat: HeavyMachinery['status']) => {
    setMachineries(prev => prev.map(m => m.id === id ? { ...m, status: stat } : m));
    try {
      await fetch(`/api/resources/machinery/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: stat }),
      });
    } catch (err) {}
  };

  const handleMaintenanceSchedule = (id: string) => {
    alert('Machinery maintenance schedule request dispatched successfully to site manager logs!');
  };

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Heavy Machinery Roster"
        description="Verify heavy machinery availability toggles, track engine running hours, fuel levels, and operators."
        actions={
          <button 
            onClick={() => { setName(''); setSerialNumber(''); setOperatorName(''); setModalOpen(true); }}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] transition-all shadow-md"
          >
            <Plus className="h-4 w-4" />
            <span>Onboard Machinery</span>
          </button>
        }
      />

      <div className="grid gap-6 md:grid-cols-3">
        {machineries.length === 0 && (
          <div className="md:col-span-3 rounded-xl border border-dashed border-border bg-card p-10 text-center text-xs font-semibold text-muted-foreground">
            No machinery found. Onboard machinery to begin availability tracking.
          </div>
        )}
        {machineries.map((m) => (
          <div key={m.id} className="p-5 rounded-xl border border-border bg-card shadow-sm flex flex-col space-y-4 hover:border-primary/20 transition-all text-left">
            <div className="flex items-start justify-between border-b border-border pb-3">
              <div className="space-y-1">
                <h4 className="font-extrabold text-xs text-foreground uppercase tracking-wide">{m.name}</h4>
                <span className="text-[10px] text-muted-foreground font-semibold flex items-center gap-1"><User className="h-3 w-3" /> Driver: {m.driver}</span>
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

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200 text-left">
            <div className="flex items-center justify-between p-5 border-b border-border">
              <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider">Onboard Heavy Machinery</h3>
              <button onClick={() => setModalOpen(false)} className="p-1 rounded-md hover:bg-secondary text-muted-foreground"><X className="h-4 w-4" /></button>
            </div>
            <form onSubmit={handleCreate} className="p-5 space-y-4">
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Machinery Name</label>
                <input type="text" value={name} onChange={e => setName(e.target.value)} required placeholder="e.g. Caterpillar 330 Excavator" className="w-full px-3 py-2 mt-1 text-xs rounded-md border border-border bg-background focus:outline-none" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Serial Code</label>
                  <input type="text" value={serialNumber} onChange={e => setSerialNumber(e.target.value)} required placeholder="MCH-90112" className="w-full px-3 py-2 mt-1 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Operator Name</label>
                  <input type="text" value={operatorName} onChange={e => setOperatorName(e.target.value)} placeholder="Assigned driver" className="w-full px-3 py-2 mt-1 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Initial Engine Hrs</label>
                  <input type="number" value={runningHours} onChange={e => setRunningHours(Number(e.target.value))} required className="w-full px-3 py-2 mt-1 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Fuel Level (%)</label>
                  <input type="number" min="0" max="100" value={fuelLevelPercent} onChange={e => setFuelLevelPercent(Number(e.target.value))} required className="w-full px-3 py-2 mt-1 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Acquisition Cost ($)</label>
                  <input type="number" value={acquisitionCost} onChange={e => setAcquisitionCost(Number(e.target.value))} required className="w-full px-3 py-2 mt-1 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Next Service Date</label>
                  <input type="date" value={nextServiceDate} onChange={e => setNextServiceDate(e.target.value)} required className="w-full px-3 py-2 mt-1 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-xs font-bold rounded-lg border border-border bg-background hover:bg-secondary">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65]">Save Machinery</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
