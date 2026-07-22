'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { 
  Building, User, Calendar, BookOpen, Clock, Users, ShieldAlert, Plus, X
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface VisitorRecord {
  name: string;
  firm: string;
  purpose: string;
  checkInTime: string;
}

export default function SiteDiaryPage() {
  const [visitors, setVisitors] = useState<VisitorRecord[]>([
    { name: 'John Jenkins', firm: 'Sydney Steel Ltd', purpose: 'Material specs verification check', checkInTime: '09:30 AM' },
    { name: 'Marcus Vance', firm: 'NSW Safety Inspectors', purpose: 'Weekly site safety checks audit', checkInTime: '11:15 AM' }
  ]);

  const [dailyNotes, setDailyNotes] = useState('Scaffolding crew certified scaffold base clearances. Concrete core columns test results pending.');
  
  const [modalOpen, setModalOpen] = useState(false);
  const [visName, setVisName] = useState('');
  const [visFirm, setVisFirm] = useState('');
  const [visPurpose, setVisPurpose] = useState('');

  const handleAddVisitor = (e: React.FormEvent) => {
    e.preventDefault();
    const newVis = {
      name: visName,
      firm: visFirm,
      purpose: visPurpose,
      checkInTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    setVisitors([...visitors, newVis]);
    setModalOpen(false);
  };

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Site Journal & Daily Diary"
        description="Verify visitor rosters check-ins, record daily notes, and audit site incidents."
      />

      <div className="grid gap-6 md:grid-cols-3">
        {/* Daily Journal */}
        <div className="md:col-span-2 p-5 rounded-xl border border-border bg-card shadow-sm space-y-4 text-left">
          <h4 className="text-xs font-black text-foreground uppercase tracking-wide border-b border-border pb-2.5 flex items-center gap-1.5">
            <BookOpen className="h-4.5 w-4.5 text-primary" /> Daily Notes & Incidents Logs
          </h4>
          
          <textarea 
            value={dailyNotes} 
            onChange={e => setDailyNotes(e.target.value)}
            rows={5}
            className="w-full px-3 py-2.5 text-xs rounded-md border border-border bg-background focus:outline-none focus:border-primary/50 text-foreground"
          />

          <button 
            onClick={() => alert('Daily journal updates locked successfully!')}
            className="px-4 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] transition-all shadow-md"
          >
            Save Notes
          </button>
        </div>

        {/* Visitors roster */}
        <div className="p-5 rounded-xl border border-border bg-card shadow-sm flex flex-col h-[320px]">
          <div className="flex items-center justify-between border-b border-border pb-3 mb-4">
            <span className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1"><Users className="h-4 w-4" /> Visitors Roster</span>
            <button 
              onClick={() => { setVisName(''); setVisFirm(''); setVisPurpose(''); setModalOpen(true); }}
              className="p-1 rounded hover:bg-secondary text-primary transition-all border border-border"
              title="Add Visitor"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto space-y-3">
            {visitors.map((v, i) => (
              <div key={i} className="p-3 border border-border rounded-lg bg-secondary/15 space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="font-bold text-foreground">{v.name}</span>
                  <span className="text-[9px] text-muted-foreground font-bold flex items-center gap-0.5"><Clock className="h-3 w-3" /> {v.checkInTime}</span>
                </div>
                <div className="text-[9px] text-muted-foreground/80 font-bold uppercase">{v.firm}</div>
                <p className="text-[10px] text-muted-foreground leading-snug">{v.purpose}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Visitor Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-border bg-card">
              <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider">Log Visitor Access</h3>
              <button onClick={() => setModalOpen(false)} className="p-1 rounded-md hover:bg-secondary text-muted-foreground"><X className="h-4 w-4" /></button>
            </div>
            <form onSubmit={handleAddVisitor} className="p-5 space-y-4 text-left">
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Visitor Name</label>
                <input type="text" value={visName} onChange={e => setVisName(e.target.value)} required className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none" />
              </div>
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Representing Firm</label>
                <input type="text" value={visFirm} onChange={e => setVisFirm(e.target.value)} required className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
              </div>
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Purpose of Site Access</label>
                <input type="text" value={visPurpose} onChange={e => setVisPurpose(e.target.value)} required className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-xs rounded-lg border border-border hover:bg-secondary">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65]">Check In</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
