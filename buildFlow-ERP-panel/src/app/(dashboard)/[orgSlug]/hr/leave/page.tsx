'use client';

import React, { useEffect, useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { HrSubmoduleNav } from '@/components/hr/hr-submodule-nav';
import {
  Plus, CheckCircle2, XCircle, X, Calendar, Clock, FileCheck, FileX,
  Loader2, AlertCircle, Trash2, Building2, Palmtree
} from 'lucide-react';
import { cn } from '@/lib/utils';

type LeaveStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

interface Employee {
  id: string;
  name: string;
  employeeCode: string;
  department?: { id: string; name: string } | null;
}

interface LeaveRequest {
  id: string;
  employeeId: string;
  type: string;
  startDate: string;
  endDate: string;
  days: number;
  reason?: string | null;
  status: LeaveStatus;
  createdAt: string;
  employee?: Employee | null;
}

interface Holiday {
  id: string;
  name: string;
  date: string;
  departmentId?: string | null;
  isPaid: boolean;
  description?: string | null;
  department?: { id: string; name: string } | null;
}

async function readJson(res: Response) {
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json.message || json.error || `HTTP ${res.status}`);
  }
  return json.data !== undefined ? json.data : json;
}

export default function LeaveAndHolidaysPage() {
  const [activeTab, setActiveTab] = useState<'leaves' | 'holidays'>('leaves');
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [departments, setDepartments] = useState<{ id: string; name: string }[]>([]);

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Leave Modal State
  const [leaveModalOpen, setLeaveModalOpen] = useState(false);
  const [selectedEmpId, setSelectedEmpId] = useState('');
  const [leaveType, setLeaveType] = useState('PAID_LEAVE');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [leaveReason, setLeaveReason] = useState('');

  // Holiday Modal State
  const [holidayModalOpen, setHolidayModalOpen] = useState(false);
  const [holidayName, setHolidayName] = useState('');
  const [holidayDate, setHolidayDate] = useState('');
  const [holidayDeptId, setHolidayDeptId] = useState('');
  const [holidayIsPaid, setHolidayIsPaid] = useState(true);
  const [holidayDesc, setHolidayDesc] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [lData, hData, empData, deptData] = await Promise.all([
        fetch('/api/hr/leaves', { cache: 'no-store' }).then(readJson).catch(() => []),
        fetch('/api/hr/holidays', { cache: 'no-store' }).then(readJson).catch(() => []),
        fetch('/api/hr/employees', { cache: 'no-store' }).then(readJson).catch(() => []),
        fetch('/api/hr/departments', { cache: 'no-store' }).then(readJson).catch(() => []),
      ]);

      setLeaves(Array.isArray(lData) ? lData : []);
      setHolidays(Array.isArray(hData) ? hData : []);
      setEmployees(Array.isArray(empData) ? empData : []);
      setDepartments(Array.isArray(deptData) ? deptData : []);
    } catch (err: any) {
      setError(err.message || 'Failed to load leave and holiday records');
    } finally {
      setLoading(false);
    }
  };

  const showSuccess = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(''), 4000);
  };

  // Leave Actions
  const handleApplyLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmpId || !startDate || !endDate) {
      setError('Employee and date range are required');
      return;
    }

    setActionLoading('apply-leave');
    setError('');
    try {
      await fetch('/api/hr/leaves', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employeeId: selectedEmpId,
          type: leaveType,
          startDate,
          endDate,
          reason: leaveReason,
        }),
      }).then(readJson);

      showSuccess('Leave request submitted successfully');
      setLeaveModalOpen(false);
      setSelectedEmpId('');
      setStartDate('');
      setEndDate('');
      setLeaveReason('');
      loadData();
    } catch (err: any) {
      setError(err.message || 'Failed to submit leave request');
    } finally {
      setActionLoading(null);
    }
  };

  const handleApproveLeave = async (id: string) => {
    setActionLoading(`approve-${id}`);
    setError('');
    try {
      await fetch(`/api/hr/leaves/${id}/approve`, {
        method: 'PATCH',
      }).then(readJson);

      showSuccess('Leave request approved & attendance updated');
      loadData();
    } catch (err: any) {
      setError(err.message || 'Failed to approve leave request');
    } finally {
      setActionLoading(null);
    }
  };

  const handleRejectLeave = async (id: string) => {
    setActionLoading(`reject-${id}`);
    setError('');
    try {
      await fetch(`/api/hr/leaves/${id}/reject`, {
        method: 'PATCH',
      }).then(readJson);

      showSuccess('Leave request rejected');
      loadData();
    } catch (err: any) {
      setError(err.message || 'Failed to reject leave request');
    } finally {
      setActionLoading(null);
    }
  };

  // Holiday Actions
  const handleAddHoliday = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!holidayName || !holidayDate) {
      setError('Holiday name and date are required');
      return;
    }

    setActionLoading('add-holiday');
    setError('');
    try {
      await fetch('/api/hr/holidays', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: holidayName,
          date: holidayDate,
          departmentId: holidayDeptId || null,
          isPaid: holidayIsPaid,
          description: holidayDesc,
        }),
      }).then(readJson);

      showSuccess('Holiday created successfully');
      setHolidayModalOpen(false);
      setHolidayName('');
      setHolidayDate('');
      setHolidayDeptId('');
      setHolidayDesc('');
      loadData();
    } catch (err: any) {
      setError(err.message || 'Failed to create holiday');
    } finally {
      setActionLoading(null);
    }
  };

  const handleDeleteHoliday = async (id: string) => {
    if (!confirm('Are you sure you want to delete this holiday?')) return;
    setActionLoading(`del-h-${id}`);
    setError('');
    try {
      await fetch(`/api/hr/holidays/${id}`, { method: 'DELETE' }).then(readJson);
      showSuccess('Holiday deleted');
      loadData();
    } catch (err: any) {
      setError(err.message || 'Failed to delete holiday');
    } finally {
      setActionLoading(null);
    }
  };

  // Stats
  const totalLeaves = leaves.length;
  const approvedLeaves = leaves.filter((r) => r.status === 'APPROVED').length;
  const pendingLeaves = leaves.filter((r) => r.status === 'PENDING').length;
  const rejectedLeaves = leaves.filter((r) => r.status === 'REJECTED').length;

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <HrSubmoduleNav />

      <PageHeader
        title="Leave & Holidays"
        description="Manage employee leave requests, approval workflows, and company holiday calendars."
        actions={
          <div className="flex items-center gap-2">
            {activeTab === 'leaves' ? (
              <button
                onClick={() => setLeaveModalOpen(true)}
                className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl bg-teal-700 text-white hover:bg-teal-800 transition-all shadow-sm cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>Apply Leave</span>
              </button>
            ) : (
              <button
                onClick={() => setHolidayModalOpen(true)}
                className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl bg-teal-700 text-white hover:bg-teal-800 transition-all shadow-sm cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>Add Holiday</span>
              </button>
            )}
          </div>
        }
      />

      {/* Messages */}
      {error && (
        <div className="flex items-center gap-2 p-3 rounded-xl border border-rose-500/20 bg-rose-500/10 text-rose-600 text-xs font-semibold">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {error}
          <button onClick={() => setError('')} className="ml-auto cursor-pointer"><X className="w-3.5 h-3.5" /></button>
        </div>
      )}
      {successMsg && (
        <div className="p-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-700 text-xs font-semibold">
          ✓ {successMsg}
        </div>
      )}

      {/* Submodule Tab Switcher */}
      <div className="flex items-center gap-3 border-b border-border pb-1">
        <button
          onClick={() => setActiveTab('leaves')}
          className={cn(
            'flex items-center gap-2 px-4 py-2.5 text-xs font-extrabold border-b-2 transition-all cursor-pointer',
            activeTab === 'leaves'
              ? 'border-teal-700 text-teal-700'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          )}
        >
          <Calendar className="w-4 h-4" />
          Leave Requests ({leaves.length})
        </button>
        <button
          onClick={() => setActiveTab('holidays')}
          className={cn(
            'flex items-center gap-2 px-4 py-2.5 text-xs font-extrabold border-b-2 transition-all cursor-pointer',
            activeTab === 'holidays'
              ? 'border-teal-700 text-teal-700'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          )}
        >
          <Palmtree className="w-4 h-4" />
          Company Holidays ({holidays.length})
        </button>
      </div>

      {activeTab === 'leaves' ? (
        <>
          {/* Summary Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: 'Total Requests', val: totalLeaves, icon: Calendar, color: 'text-foreground' },
              { label: 'Approved', val: approvedLeaves, icon: FileCheck, color: 'text-emerald-600' },
              { label: 'Pending Approval', val: pendingLeaves, icon: Clock, color: 'text-amber-600' },
              { label: 'Rejected', val: rejectedLeaves, icon: FileX, color: 'text-rose-600' },
            ].map((c) => {
              const Icon = c.icon;
              return (
                <div key={c.label} className="p-4 rounded-2xl border border-border bg-card shadow-xs flex items-center gap-4">
                  <div className="h-10 w-10 rounded-xl bg-muted flex items-center justify-center shrink-0">
                    <Icon className={cn('h-5 w-5', c.color)} />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">{c.label}</span>
                    <span className="text-xl font-black text-foreground">{c.val}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Table */}
          {loading ? (
            <div className="flex items-center justify-center py-16 text-muted-foreground border border-border rounded-2xl bg-card">
              <Loader2 className="w-6 h-6 animate-spin mr-2" />
              <span className="text-xs font-semibold">Loading leave requests...</span>
            </div>
          ) : leaves.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 border border-dashed border-border rounded-2xl bg-card text-center space-y-3">
              <Calendar className="w-8 h-8 text-muted-foreground" />
              <p className="text-sm font-bold text-foreground">No leave requests found</p>
              <p className="text-xs text-muted-foreground">Submit a leave request for an employee to begin tracking.</p>
              <button
                onClick={() => setLeaveModalOpen(true)}
                className="mt-2 px-4 py-2 rounded-xl bg-teal-700 text-white text-xs font-bold hover:bg-teal-800 cursor-pointer"
              >
                + Apply Leave
              </button>
            </div>
          ) : (
            <div className="overflow-hidden border border-border rounded-2xl bg-card shadow-xs">
              <table className="w-full text-xs text-left">
                <thead className="bg-muted/50 border-b border-border font-bold uppercase text-[10px] tracking-wider text-muted-foreground">
                  <tr>
                    <th className="p-4">Employee</th>
                    <th className="p-4">Leave Type</th>
                    <th className="p-4">From</th>
                    <th className="p-4">To</th>
                    <th className="p-4">Reason</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {leaves.map((r) => {
                    const empName = r.employee?.name ?? '—';
                    const isPending = r.status === 'PENDING';
                    const isApproved = r.status === 'APPROVED';

                    return (
                      <tr key={r.id} className="hover:bg-muted/20 transition-all">
                        <td className="p-4">
                          <div className="font-extrabold text-foreground">{empName}</div>
                          <div className="text-[10px] text-muted-foreground">{r.employee?.employeeCode ?? ''}</div>
                        </td>
                        <td className="p-4 font-bold">
                          <span className="px-2 py-0.5 rounded-lg border bg-muted text-[11px] font-extrabold">
                            {r.type.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="p-4 font-mono font-medium">{new Date(r.startDate).toLocaleDateString()}</td>
                        <td className="p-4 font-mono font-medium">{new Date(r.endDate).toLocaleDateString()}</td>
                        <td className="p-4 text-muted-foreground font-medium max-w-xs truncate">{r.reason ?? '—'}</td>
                        <td className="p-4">
                          <span
                            className={cn(
                              'px-2.5 py-1 rounded-full text-[10px] font-black border uppercase tracking-wider',
                              isApproved && 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20',
                              isPending && 'bg-amber-500/10 text-amber-600 border-amber-500/20',
                              r.status === 'REJECTED' && 'bg-rose-500/10 text-rose-600 border-rose-500/20'
                            )}
                          >
                            {r.status}
                          </span>
                        </td>
                        <td className="p-4 text-right">
                          {isPending && (
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => handleApproveLeave(r.id)}
                                disabled={!!actionLoading}
                                className="px-2.5 py-1 text-[11px] font-extrabold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer disabled:opacity-50 flex items-center gap-1"
                              >
                                {actionLoading === `approve-${r.id}` ? <Loader2 className="w-3 h-3 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                                Approve
                              </button>
                              <button
                                onClick={() => handleRejectLeave(r.id)}
                                disabled={!!actionLoading}
                                className="px-2.5 py-1 text-[11px] font-extrabold rounded-lg bg-rose-600 text-white hover:bg-rose-700 cursor-pointer disabled:opacity-50 flex items-center gap-1"
                              >
                                {actionLoading === `reject-${r.id}` ? <Loader2 className="w-3 h-3 animate-spin" /> : <XCircle className="w-3.5 h-3.5" />}
                                Reject
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      ) : (
        /* Holidays Tab */
        <>
          {loading ? (
            <div className="flex items-center justify-center py-16 text-muted-foreground border border-border rounded-2xl bg-card">
              <Loader2 className="w-6 h-6 animate-spin mr-2" />
              <span className="text-xs font-semibold">Loading holidays...</span>
            </div>
          ) : holidays.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 border border-dashed border-border rounded-2xl bg-card text-center space-y-3">
              <Palmtree className="w-8 h-8 text-muted-foreground" />
              <p className="text-sm font-bold text-foreground">No holidays created yet</p>
              <p className="text-xs text-muted-foreground">Add official company holidays to automatically apply paid holiday status on attendance.</p>
              <button
                onClick={() => setHolidayModalOpen(true)}
                className="mt-2 px-4 py-2 rounded-xl bg-teal-700 text-white text-xs font-bold hover:bg-teal-800 cursor-pointer"
              >
                + Add Holiday
              </button>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {holidays.map((h) => (
                <div key={h.id} className="p-4 rounded-2xl border border-border bg-card shadow-xs space-y-3 relative group">
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="text-sm font-extrabold text-foreground">{h.name}</h4>
                      <p className="text-xs font-mono font-bold text-teal-700 mt-0.5">
                        {new Date(h.date).toLocaleDateString(undefined, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })}
                      </p>
                    </div>
                    <button
                      onClick={() => handleDeleteHoliday(h.id)}
                      disabled={!!actionLoading}
                      className="p-1.5 rounded-lg border border-border hover:bg-rose-500/10 hover:text-rose-600 text-muted-foreground cursor-pointer"
                      title="Delete Holiday"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {h.description && (
                    <p className="text-xs text-muted-foreground font-medium">{h.description}</p>
                  )}
                  <div className="flex items-center justify-between pt-2 border-t border-border/60 text-[11px] font-semibold text-muted-foreground">
                    <span>Applicability: <strong className="text-foreground">{h.department?.name ?? 'All Departments'}</strong></span>
                    <span className={cn('px-2 py-0.5 rounded text-[10px] font-bold border', h.isPaid ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' : 'bg-muted text-muted-foreground')}>
                      {h.isPaid ? 'Paid Holiday' : 'Unpaid'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Modal: Apply Leave */}
      {leaveModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-base font-extrabold text-foreground">Apply Employee Leave</h3>
              <button onClick={() => setLeaveModalOpen(false)} className="text-muted-foreground hover:text-foreground cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleApplyLeave} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-muted-foreground block mb-1">Select Employee *</label>
                <select
                  value={selectedEmpId}
                  onChange={(e) => setSelectedEmpId(e.target.value)}
                  required
                  className="w-full h-9 px-3 text-xs rounded-xl border border-input bg-background font-semibold focus:outline-none focus:ring-1 focus:ring-teal-500"
                >
                  <option value="">Select Employee...</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>{emp.name} ({emp.employeeCode})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-muted-foreground block mb-1">Leave Type *</label>
                <select
                  value={leaveType}
                  onChange={(e) => setLeaveType(e.target.value)}
                  className="w-full h-9 px-3 text-xs rounded-xl border border-input bg-background font-semibold focus:outline-none focus:ring-1 focus:ring-teal-500"
                >
                  <option value="PAID_LEAVE">Paid Leave (PL)</option>
                  <option value="CASUAL_LEAVE">Casual Leave (CL)</option>
                  <option value="SICK_LEAVE">Sick Leave (SL)</option>
                  <option value="UNPAID_LEAVE">Unpaid Leave (LWP)</option>
                  <option value="HALF_DAY">Half Day Leave</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-muted-foreground block mb-1">From Date *</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    required
                    className="w-full h-9 px-3 text-xs rounded-xl border border-input bg-background font-semibold focus:outline-none focus:ring-1 focus:ring-teal-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-muted-foreground block mb-1">To Date *</label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    required
                    className="w-full h-9 px-3 text-xs rounded-xl border border-input bg-background font-semibold focus:outline-none focus:ring-1 focus:ring-teal-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-muted-foreground block mb-1">Reason / Notes</label>
                <textarea
                  value={leaveReason}
                  onChange={(e) => setLeaveReason(e.target.value)}
                  placeholder="Enter leave reason..."
                  className="w-full h-20 p-3 text-xs rounded-xl border border-input bg-background font-medium focus:outline-none focus:ring-1 focus:ring-teal-500 resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setLeaveModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold rounded-xl border border-border hover:bg-muted cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading === 'apply-leave'}
                  className="px-5 py-2 text-xs font-bold rounded-xl bg-teal-700 text-white hover:bg-teal-800 transition-all cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                >
                  {actionLoading === 'apply-leave' && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Submit Leave Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add Holiday */}
      {holidayModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-base font-extrabold text-foreground">Add Official Holiday</h3>
              <button onClick={() => setHolidayModalOpen(false)} className="text-muted-foreground hover:text-foreground cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddHoliday} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-muted-foreground block mb-1">Holiday Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Independence Day"
                  value={holidayName}
                  onChange={(e) => setHolidayName(e.target.value)}
                  required
                  className="w-full h-9 px-3 text-xs rounded-xl border border-input bg-background font-semibold focus:outline-none focus:ring-1 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-muted-foreground block mb-1">Date *</label>
                <input
                  type="date"
                  value={holidayDate}
                  onChange={(e) => setHolidayDate(e.target.value)}
                  required
                  className="w-full h-9 px-3 text-xs rounded-xl border border-input bg-background font-semibold focus:outline-none focus:ring-1 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-muted-foreground block mb-1">Department Applicability</label>
                <select
                  value={holidayDeptId}
                  onChange={(e) => setHolidayDeptId(e.target.value)}
                  className="w-full h-9 px-3 text-xs rounded-xl border border-input bg-background font-semibold focus:outline-none focus:ring-1 focus:ring-teal-500"
                >
                  <option value="">All Departments (Global Holiday)</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-muted-foreground block mb-1">Description / Notes</label>
                <input
                  type="text"
                  placeholder="Optional details..."
                  value={holidayDesc}
                  onChange={(e) => setHolidayDesc(e.target.value)}
                  className="w-full h-9 px-3 text-xs rounded-xl border border-input bg-background font-medium focus:outline-none focus:ring-1 focus:ring-teal-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setHolidayModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold rounded-xl border border-border hover:bg-muted cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading === 'add-holiday'}
                  className="px-5 py-2 text-xs font-bold rounded-xl bg-teal-700 text-white hover:bg-teal-800 transition-all cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                >
                  {actionLoading === 'add-holiday' && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Save Holiday
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
