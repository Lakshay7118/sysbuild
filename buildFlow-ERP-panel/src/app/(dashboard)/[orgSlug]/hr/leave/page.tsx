'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { 
  Calendar, CheckCircle2, XCircle, Plus, X, User
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface LeaveRequest {
  id: string;
  name: string;
  type: string;
  dates: string;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
}

export default function LeavePage() {
  const [requests, setRequests] = useState<LeaveRequest[]>([
    { id: '1', name: 'Dave Miller', type: 'Annual Leave', dates: '2026-07-20 to 2026-07-24', reason: 'Family vacation trip', status: 'PENDING' },
    { id: '2', name: 'John Oakridge', type: 'Sick Leave', dates: '2026-07-15 to 2026-07-16', reason: 'Medical inspection check', status: 'APPROVED' }
  ]);

  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('Sarah Connor');
  const [type, setType] = useState('Annual Leave');
  const [dates, setDates] = useState('2026-07-25 to 2026-07-27');
  const [reason, setReason] = useState('');

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    const newL: LeaveRequest = {
      id: `leave_${Date.now()}`,
      name: 'Sarah Connor',
      type,
      dates,
      reason,
      status: 'PENDING'
    };
    setRequests([newL, ...requests]);
    setModalOpen(false);
  };

  const handleApproval = (id: string, status: 'APPROVED' | 'REJECTED') => {
    setRequests(prev => prev.map(r => r.id === id ? { ...r, status } : r));
  };

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Leave Requisitions Desk"
        description="Submit leave requests, review employee annual/sick balances, and run manager approvals."
        actions={
          <button 
            onClick={() => { setReason(''); setModalOpen(true); }}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] transition-all shadow-md"
          >
            <Plus className="h-4 w-4" />
            <span>Apply Leave</span>
          </button>
        }
      />

      {/* Requests loop */}
      <div className="grid gap-6 md:grid-cols-2">
        {requests.map((r) => (
          <div key={r.id} className="p-5 rounded-xl border border-border bg-card shadow-sm flex flex-col space-y-4 hover:border-primary/20 transition-all text-left">
            <div className="flex items-start justify-between border-b border-border pb-3">
              <div className="space-y-1">
                <h4 className="font-extrabold text-xs text-foreground uppercase tracking-wide flex items-center gap-1.5"><User className="h-4 w-4 text-primary" /> {r.name}</h4>
                <span className="text-[10px] text-muted-foreground block font-bold">{r.type}</span>
              </div>
              <span className={cn(
                "text-[8px] font-black px-1.5 py-0.5 rounded border uppercase",
                r.status === 'APPROVED' ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' :
                r.status === 'REJECTED' ? 'bg-red-500/10 text-red-600 border-red-500/20' :
                'bg-secondary border-border text-muted-foreground'
              )}>{r.status}</span>
            </div>

            <div className="text-xs space-y-2.5 text-muted-foreground flex-1">
              <div className="flex justify-between items-center">
                <span>Requested Schedule:</span>
                <span className="font-semibold text-foreground flex items-center gap-1"><Calendar className="h-3.5 w-3.5" /> {r.dates}</span>
              </div>
              <div className="space-y-1 pt-1.5 border-t border-border/80">
                <span className="text-[9px] font-bold text-muted-foreground block uppercase">Justification reason:</span>
                <p className="leading-snug text-[11px] text-foreground">{r.reason}</p>
              </div>
            </div>

            {r.status === 'PENDING' && (
              <div className="pt-3 border-t border-border/80 flex justify-end gap-2 text-[10px] font-bold">
                <button 
                  onClick={() => handleApproval(r.id, 'APPROVED')}
                  className="px-3 py-1.5 rounded-lg border border-emerald-500/25 bg-emerald-500/10 hover:bg-emerald-500/15 text-emerald-600 transition-all shadow-sm flex items-center gap-0.5"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                </button>
                <button 
                  onClick={() => handleApproval(r.id, 'REJECTED')}
                  className="px-3 py-1.5 rounded-lg border border-red-500/25 bg-red-500/10 hover:bg-red-500/15 text-red-600 transition-all shadow-sm flex items-center gap-0.5"
                >
                  <XCircle className="h-3.5 w-3.5" /> Reject
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Apply Leave Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-border bg-card">
              <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider">Apply Leave Requisition</h3>
              <button onClick={() => setModalOpen(false)} className="p-1 rounded-md hover:bg-secondary text-muted-foreground"><X className="h-4 w-4" /></button>
            </div>
            <form onSubmit={handleApply} className="p-5 space-y-4 text-left">
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Requisition Type</label>
                <select value={type} onChange={e => setType(e.target.value)} className="w-full px-2 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none">
                  <option value="Annual Leave">Annual Leave</option>
                  <option value="Sick Leave">Sick Leave</option>
                  <option value="Maternity Leave">Maternity Leave</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Requested Dates Range</label>
                <input type="text" value={dates} onChange={e => setDates(e.target.value)} required className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
              </div>
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Reason Justification</label>
                <textarea value={reason} onChange={e => setReason(e.target.value)} required rows={3} className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-xs rounded-lg border border-border hover:bg-secondary">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65]">Apply</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
