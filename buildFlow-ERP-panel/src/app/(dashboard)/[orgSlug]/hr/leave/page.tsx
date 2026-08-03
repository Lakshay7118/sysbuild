'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { 
  Plus, CheckCircle2, XCircle, X, Calendar, Clock, FileCheck, FileX
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface LeaveRequest {
  id: string;
  name: string;
  leaveType: string;
  fromDate: string;
  toDate: string;
  days: number;
  reason: string;
  status: 'Pending' | 'Approved' | 'Rejected';
}

const DEMO_LEAVES: LeaveRequest[] = [
  { id: '1', name: 'Dave Miller', leaveType: 'Annual Leave', fromDate: '2026-07-20', toDate: '2026-07-24', days: 5, reason: 'Family vacation trip', status: 'Pending' },
  { id: '2', name: 'Elena Rostova', leaveType: 'Sick Leave', fromDate: '2026-07-15', toDate: '2026-07-16', days: 2, reason: 'Medical check-up', status: 'Approved' },
  { id: '3', name: 'James Wu', leaveType: 'Annual Leave', fromDate: '2026-07-25', toDate: '2026-07-27', days: 3, reason: 'Personal errands', status: 'Pending' },
  { id: '4', name: 'Sarah Connor', leaveType: 'Maternity Leave', fromDate: '2026-08-01', toDate: '2026-10-31', days: 92, reason: 'Maternity leave', status: 'Approved' },
  { id: '5', name: 'Tom Richards', leaveType: 'Sick Leave', fromDate: '2026-07-10', toDate: '2026-07-10', days: 1, reason: 'Feeling unwell', status: 'Rejected' },
];

export default function LeavePage() {
  const [requests, setRequests] = useState<LeaveRequest[]>(DEMO_LEAVES);
  const [modalOpen, setModalOpen] = useState(false);

  // Add form state
  const [name, setName] = useState('');
  const [leaveType, setLeaveType] = useState('Annual Leave');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [reason, setReason] = useState('');

  const calcDays = (from: string, to: string) => {
    if (!from || !to) return 0;
    const diff = new Date(to).getTime() - new Date(from).getTime();
    return Math.max(1, Math.ceil(diff / (1000 * 60 * 60 * 24)) + 1);
  };

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    const newLeave: LeaveRequest = {
      id: `leave_${Date.now()}`,
      name: name || 'Current User',
      leaveType,
      fromDate,
      toDate,
      days: calcDays(fromDate, toDate),
      reason,
      status: 'Pending',
    };
    setRequests([newLeave, ...requests]);
    setModalOpen(false);
    setName(''); setFromDate(''); setToDate(''); setReason('');
  };

  const handleAction = (id: string, status: 'Approved' | 'Rejected') => {
    setRequests(prev => prev.map(r => r.id === id ? { ...r, status } : r));
  };

  const totalRequests = requests.length;
  const approvedCount = requests.filter(r => r.status === 'Approved').length;
  const pendingCount = requests.filter(r => r.status === 'Pending').length;
  const rejectedCount = requests.filter(r => r.status === 'Rejected').length;

  const getStatusBadge = (status: LeaveRequest['status']) => {
    switch (status) {
      case 'Approved': return 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20';
      case 'Pending': return 'bg-amber-500/10 text-amber-600 border-amber-500/20';
      case 'Rejected': return 'bg-red-500/10 text-red-600 border-red-500/20';
    }
  };

  const summaryCards = [
    { label: 'Total Requests', value: totalRequests, icon: Calendar, color: 'text-primary' },
    { label: 'Approved', value: approvedCount, icon: FileCheck, color: 'text-emerald-500' },
    { label: 'Pending', value: pendingCount, icon: Clock, color: 'text-amber-500' },
    { label: 'Rejected', value: rejectedCount, icon: FileX, color: 'text-red-500' },
  ];

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Leave Management"
        description="Submit leave requests, review balances, and manage approval workflows."
        actions={
          <button
            onClick={() => { setName(''); setFromDate(''); setToDate(''); setReason(''); setModalOpen(true); }}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] transition-all shadow-md cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Apply Leave</span>
          </button>
        }
      />

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="p-5 rounded-xl border border-border bg-card shadow-sm flex items-center gap-4">
              <div className={cn("h-10 w-10 rounded-lg bg-secondary/50 flex items-center justify-center", card.color)}>
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">{card.label}</span>
                <span className="text-xl font-black text-foreground">{card.value}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Leave Requests Table */}
      <div className="overflow-hidden border border-border rounded-xl bg-card shadow-md">
        <table className="w-full border-collapse text-left text-xs text-foreground">
          <thead>
            <tr className="bg-secondary/40 border-b border-border font-semibold uppercase tracking-wider text-muted-foreground">
              <th className="p-4">Employee Name</th>
              <th className="p-4">Leave Type</th>
              <th className="p-4">From Date</th>
              <th className="p-4">To Date</th>
              <th className="p-4 text-right">Days</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {requests.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-8 text-center text-muted-foreground italic">
                  No leave requests found.
                </td>
              </tr>
            ) : (
              requests.map((r) => (
                <tr key={r.id} className="hover:bg-secondary/15 transition-all">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-full bg-[#0F4C81]/15 text-primary flex items-center justify-center font-bold text-xs uppercase shrink-0">
                        {r.name.split(' ').map(n => n[0]).join('')}
                      </div>
                      <div>
                        <span className="font-extrabold text-foreground block">{r.name}</span>
                        <span className="text-[10px] text-muted-foreground block">{r.reason}</span>
                      </div>
                    </div>
                  </td>
                  <td className="p-4 font-medium text-foreground">{r.leaveType}</td>
                  <td className="p-4 text-muted-foreground">{r.fromDate}</td>
                  <td className="p-4 text-muted-foreground">{r.toDate}</td>
                  <td className="p-4 text-right font-black text-foreground">{r.days}</td>
                  <td className="p-4">
                    <span className={cn(
                      "text-[9px] font-black px-2 py-0.5 rounded border uppercase",
                      getStatusBadge(r.status)
                    )}>
                      {r.status}
                    </span>
                  </td>
                  <td className="p-4 text-right">
                    {r.status === 'Pending' ? (
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => handleAction(r.id, 'Approved')}
                          className="px-2.5 py-1 rounded-lg border border-emerald-500/25 bg-emerald-500/10 hover:bg-emerald-500/15 text-emerald-600 transition-all text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                        </button>
                        <button
                          onClick={() => handleAction(r.id, 'Rejected')}
                          className="px-2.5 py-1 rounded-lg border border-red-500/25 bg-red-500/10 hover:bg-red-500/15 text-red-600 transition-all text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <XCircle className="h-3.5 w-3.5" /> Reject
                        </button>
                      </div>
                    ) : (
                      <span className="text-[10px] text-muted-foreground font-semibold">—</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Apply Leave Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-border bg-card">
              <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider flex items-center gap-2">
                <Plus className="h-4 w-4 text-[#0F4C81]" />
                Apply Leave
              </h3>
              <button onClick={() => setModalOpen(false)} className="p-1 rounded-md hover:bg-secondary text-muted-foreground cursor-pointer"><X className="h-4 w-4" /></button>
            </div>
            <form onSubmit={handleApply} className="p-5 space-y-4 text-left">
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Employee Name</label>
                <input type="text" value={name} onChange={e => setName(e.target.value)} required placeholder="e.g. Sarah Connor" className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
              </div>
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Leave Type</label>
                <select value={leaveType} onChange={e => setLeaveType(e.target.value)} className="w-full px-2 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none">
                  <option value="Annual Leave">Annual Leave</option>
                  <option value="Sick Leave">Sick Leave</option>
                  <option value="Maternity Leave">Maternity Leave</option>
                  <option value="Casual Leave">Casual Leave</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">From Date</label>
                  <input type="date" value={fromDate} onChange={e => setFromDate(e.target.value)} required className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">To Date</label>
                  <input type="date" value={toDate} onChange={e => setToDate(e.target.value)} required className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
              </div>
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Reason</label>
                <textarea value={reason} onChange={e => setReason(e.target.value)} required rows={3} placeholder="Provide the reason for leave..." className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none resize-none" />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-xs rounded-lg border border-border hover:bg-secondary cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] font-bold cursor-pointer shadow-md">Submit</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
