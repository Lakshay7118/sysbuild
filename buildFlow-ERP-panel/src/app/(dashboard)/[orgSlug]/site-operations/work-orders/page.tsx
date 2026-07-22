'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { 
  Plus, Check, X, ClipboardList, Clock, User, Wrench, ShieldAlert, Calendar
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface WorkOrder {
  id: string;
  name: string;
  crew: string;
  dueDate: string;
  progress: number;
  status: 'ASSIGNED' | 'IN_PROGRESS' | 'COMPLETED';
}

export default function WorkOrdersPage() {
  const [orders, setOrders] = useState<WorkOrder[]>([
    { id: '1', name: 'Scaffold structural safety checks', crew: 'Framing Crew A', dueDate: '2026-07-20', progress: 85, status: 'IN_PROGRESS' },
    { id: '2', name: 'Pit concrete pump station seal install', crew: 'Mechanical crew L', dueDate: '2026-07-28', progress: 10, status: 'ASSIGNED' }
  ]);

  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [crew, setCrew] = useState('Framing Crew A');
  const [dueDate, setDueDate] = useState('2026-07-25');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const newOrder: WorkOrder = {
      id: `wo_${Date.now()}`,
      name,
      crew,
      dueDate,
      progress: 0,
      status: 'ASSIGNED'
    };
    setOrders([newOrder, ...orders]);
    setModalOpen(false);
  };

  const setProgress = (id: string, prog: number) => {
    setOrders(prev => prev.map(o => {
      if (o.id === id) {
        const nextStatus = prog === 100 ? 'COMPLETED' : prog > 0 ? 'IN_PROGRESS' : 'ASSIGNED';
        return { ...o, progress: prog, status: nextStatus };
      }
      return o;
    }));
  };

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Work Orders Dispatcher"
        description="Distribute site work orders, configure target deadlines, and monitor completion progress."
        actions={
          <button 
            onClick={() => { setName(''); setModalOpen(true); }}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] transition-all shadow-md"
          >
            <Plus className="h-4 w-4" />
            <span>Assign Work Order</span>
          </button>
        }
      />

      {/* Grid listing */}
      <div className="grid gap-6 md:grid-cols-2">
        {orders.map((o) => (
          <div key={o.id} className="p-5 rounded-xl border border-border bg-card shadow-sm flex flex-col space-y-4 hover:border-primary/20 transition-all text-left">
            <div className="flex items-start justify-between border-b border-border pb-3">
              <div className="space-y-1">
                <h4 className="font-extrabold text-xs text-foreground uppercase tracking-wide">{o.name}</h4>
                <span className="text-[10px] text-muted-foreground block font-bold flex items-center gap-1"><User className="h-3 w-3" /> Crew: {o.crew}</span>
              </div>
              <span className={cn(
                "text-[8px] font-black px-1.5 py-0.5 rounded border uppercase",
                o.status === 'COMPLETED' ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' :
                o.status === 'IN_PROGRESS' ? 'bg-blue-500/10 text-blue-600 border-blue-500/20' :
                'bg-secondary border-border text-muted-foreground'
              )}>{o.status}</span>
            </div>

            <div className="text-xs space-y-2.5 text-muted-foreground flex-1">
              <div className="flex justify-between items-center">
                <span>Target Due Date:</span>
                <span className="font-semibold text-foreground flex items-center gap-1"><Calendar className="h-3.5 w-3.5" /> {o.dueDate}</span>
              </div>
              
              {/* Progress Slider */}
              <div className="space-y-1.5 pt-1.5 border-t border-border/80">
                <div className="flex justify-between text-[10px] font-bold text-muted-foreground">
                  <span>Task Completion:</span>
                  <span className="text-primary font-extrabold">{o.progress}%</span>
                </div>
                <input 
                  type="range" 
                  min="0" 
                  max="100" 
                  value={o.progress} 
                  onChange={e => setProgress(o.id, Number(e.target.value))}
                  className="w-full h-1 bg-secondary rounded-lg appearance-none cursor-pointer accent-[#0F4C81]"
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Assign Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-border bg-card">
              <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider">Assign Site Work Order</h3>
              <button onClick={() => setModalOpen(false)} className="p-1 rounded-md hover:bg-secondary text-muted-foreground"><X className="h-4 w-4" /></button>
            </div>
            <form onSubmit={handleCreate} className="p-5 space-y-4 text-left">
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Work Order Name</label>
                <input type="text" value={name} onChange={e => setName(e.target.value)} required className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Assign Crew</label>
                  <select value={crew} onChange={e => setCrew(e.target.value)} className="w-full px-2 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none">
                    <option value="Framing Crew A">Framing Crew A</option>
                    <option value="Mechanical crew L">Mechanical crew L</option>
                    <option value="Concrete Pouring Crew">Concrete Pouring Crew</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Target Deadline</label>
                  <input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} required className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-xs rounded-lg border border-border hover:bg-secondary">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65]">Assign</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
