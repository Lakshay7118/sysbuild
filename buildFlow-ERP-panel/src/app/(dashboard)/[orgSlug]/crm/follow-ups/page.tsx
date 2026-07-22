'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { 
  Calendar, Clock, User, Plus, X, Phone, Mail, FileText, CheckCircle2
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface FollowUp {
  id: string;
  clientName: string;
  dateTime: string;
  type: 'Call' | 'Email' | 'Proposal Review' | 'Feedback Check';
  desc: string;
  status: 'TODAYS' | 'UPCOMING' | 'MISSED' | 'COMPLETED';
}

export default function FollowUpsPage() {
  const [tasks, setTasks] = useState<FollowUp[]>([
    { id: '1', clientName: 'Apex Developments', dateTime: '2026-07-17T14:00', type: 'Call', desc: 'Discuss quote markup feedback', status: 'TODAYS' },
    { id: '2', clientName: 'Vortex Cubes Co', dateTime: '2026-07-18T10:00', type: 'Email', desc: 'Send final updated proposal draft', status: 'UPCOMING' },
    { id: '3', clientName: 'Sydney Metro Link', dateTime: '2026-07-16T11:30', type: 'Proposal Review', desc: 'Schedule sub-let pipeline rates review meeting', status: 'MISSED' },
    { id: '4', clientName: 'Horizon Homes', dateTime: '2026-07-15T15:00', type: 'Feedback Check', desc: 'Confirm SLA contract signed off', status: 'COMPLETED' }
  ]);

  const [activeTab, setActiveTab] = useState<'TODAYS' | 'UPCOMING' | 'MISSED' | 'COMPLETED'>('TODAYS');
  const [addModalOpen, setAddModalOpen] = useState(false);

  // Add inputs
  const [clientName, setClientName] = useState('');
  const [dateTime, setDateTime] = useState('2026-07-17T16:00');
  const [type, setType] = useState<'Call' | 'Email' | 'Proposal Review' | 'Feedback Check'>('Call');
  const [desc, setDesc] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const newT: FollowUp = {
      id: `task_${Date.now()}`,
      clientName,
      dateTime,
      type,
      desc,
      status: 'UPCOMING'
    };
    setTasks([newT, ...tasks]);
    setAddModalOpen(false);
  };

  const markCompleted = (id: string) => {
    setTasks(prev => prev.map(t => t.id === id ? { ...t, status: 'COMPLETED' } : t));
  };

  const list = tasks.filter(t => t.status === activeTab);

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="CRM Customer Follow-ups"
        description="Configure client callback reminders, dispatch quotes reviews, and check off completed CRM goals."
        actions={
          <button 
            onClick={() => { setClientName(''); setDesc(''); setAddModalOpen(true); }}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] transition-all shadow-md"
          >
            <Plus className="h-4 w-4" />
            <span>Set Reminder</span>
          </button>
        }
      />

      {/* Segregated Queue tabs */}
      <div className="flex border-b border-border text-xs font-semibold gap-6 select-none pb-0">
        {(['TODAYS', 'UPCOMING', 'MISSED', 'COMPLETED'] as const).map((tab) => {
          const tabCount = tasks.filter(t => t.status === tab).length;
          return (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={cn(
                "pb-3.5 border-b-2 px-1 transition-all flex items-center gap-1.5",
                activeTab === tab 
                  ? "border-[#0F4C81] text-primary" 
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              {tab.charAt(0) + tab.slice(1).toLowerCase()} ({tabCount})
            </button>
          );
        })}
      </div>

      {/* Content queue list */}
      <div className="space-y-3.5">
        {list.length > 0 ? (
          list.map((task) => (
            <div key={task.id} className="p-4 rounded-xl border border-border bg-card shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-primary/20 transition-all">
              <div className="space-y-2 max-w-xl text-left">
                <div className="flex items-center gap-2">
                  <span className={cn(
                    "text-[8px] font-black px-1.5 py-0.5 rounded border uppercase",
                    task.type === 'Call' ? 'bg-amber-500/10 text-amber-600 border-amber-500/20' :
                    task.type === 'Email' ? 'bg-blue-500/10 text-blue-600 border-blue-500/20' :
                    'bg-purple-500/10 text-purple-600 border-purple-500/20'
                  )}>{task.type}</span>
                  <h4 className="font-bold text-xs text-foreground">{task.clientName}</h4>
                </div>
                <p className="text-[11px] text-muted-foreground leading-snug">{task.desc}</p>
                <div className="text-[9px] text-muted-foreground/80 font-bold flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" />
                  <span>Scheduled Time: {task.dateTime.replace('T', ' ')}</span>
                </div>
              </div>

              {task.status !== 'COMPLETED' && (
                <button 
                  onClick={() => markCompleted(task.id)}
                  className="px-3.5 py-1.5 rounded-lg border border-border bg-background hover:bg-secondary text-[10px] font-bold shrink-0 flex items-center gap-1 hover:text-foreground transition-all"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                  <span>Mark Completed</span>
                </button>
              )}
            </div>
          ))
        ) : (
          <div className="py-20 border border-dashed border-border/80 rounded-2xl text-center text-muted-foreground bg-card/45">
            <span className="text-xs">No follow-ups logged in this category.</span>
          </div>
        )}
      </div>

      {/* Add reminder modal */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-border bg-card">
              <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider">Set Client Reminder</h3>
              <button onClick={() => setAddModalOpen(false)} className="p-1 rounded-md hover:bg-secondary text-muted-foreground"><X className="h-4 w-4" /></button>
            </div>
            <form onSubmit={handleAdd} className="p-5 space-y-4 text-left">
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Client Corporate Name</label>
                <input type="text" value={clientName} onChange={e => setClientName(e.target.value)} required className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Date / Time</label>
                  <input type="datetime-local" value={dateTime} onChange={e => setDateTime(e.target.value)} required className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Reminder Type</label>
                  <select value={type} onChange={e => setType(e.target.value as any)} className="w-full px-2 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none">
                    <option value="Call">Call Back</option>
                    <option value="Email">Email Followup</option>
                    <option value="Proposal Review">Proposal Review</option>
                    <option value="Feedback Check">Feedback Check</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Reminder Notes</label>
                <textarea value={desc} onChange={e => setDesc(e.target.value)} required rows={3} className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setAddModalOpen(false)} className="px-4 py-2 text-xs rounded-lg border border-border hover:bg-secondary">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65]">Set Reminder</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
