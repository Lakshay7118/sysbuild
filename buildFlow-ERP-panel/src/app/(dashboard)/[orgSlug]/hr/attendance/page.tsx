'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { 
  Users, UserCheck, UserX, Clock, Calendar, Plus, CheckCircle2, AlertCircle, XCircle, X
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface AttendanceRecord {
  id: string;
  name: string;
  date: string;
  checkIn: string;
  checkOut: string;
  workingHours: number;
  status: 'Present' | 'Absent' | 'Half Day' | 'Late';
}

const TODAY = new Date().toISOString().split('T')[0];

const INITIAL_RECORDS: AttendanceRecord[] = [
  { id: '1', name: 'Sarah Connor', date: TODAY, checkIn: '08:30 AM', checkOut: '05:15 PM', workingHours: 8.75, status: 'Present' },
  { id: '2', name: 'Dave Miller', date: TODAY, checkIn: '09:15 AM', checkOut: '05:00 PM', workingHours: 7.75, status: 'Late' },
  { id: '3', name: 'Marcus Vance', date: TODAY, checkIn: '08:45 AM', checkOut: '05:30 PM', workingHours: 8.75, status: 'Present' },
  { id: '4', name: 'Elena Rostova', date: TODAY, checkIn: '—', checkOut: '—', workingHours: 0, status: 'Absent' },
  { id: '5', name: 'James Wu', date: TODAY, checkIn: '08:55 AM', checkOut: '01:00 PM', workingHours: 4.08, status: 'Half Day' },
  { id: '6', name: 'Tom Richards', date: TODAY, checkIn: '08:20 AM', checkOut: '05:10 PM', workingHours: 8.83, status: 'Present' },
];

export default function AttendancePage() {
  const [records, setRecords] = useState<AttendanceRecord[]>(INITIAL_RECORDS);
  const [dateFilter, setDateFilter] = useState(TODAY);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [modalOpen, setModalOpen] = useState(false);

  // New record form state
  const [empName, setEmpName] = useState('');
  const [empStatus, setEmpStatus] = useState<AttendanceRecord['status']>('Present');
  const [checkInTime, setCheckInTime] = useState('09:00 AM');
  const [checkOutTime, setCheckOutTime] = useState('05:00 PM');

  // Quick mark status for an existing row
  const updateStatus = (id: string, newStatus: AttendanceRecord['status']) => {
    setRecords(prev => prev.map(rec => {
      if (rec.id !== id) return rec;

      let checkIn = rec.checkIn;
      let checkOut = rec.checkOut;
      let hours = rec.workingHours;

      if (newStatus === 'Present') {
        checkIn = checkIn === '—' ? '09:00 AM' : checkIn;
        checkOut = checkOut === '—' ? '05:00 PM' : checkOut;
        hours = hours === 0 ? 8.0 : hours;
      } else if (newStatus === 'Half Day') {
        checkIn = checkIn === '—' ? '09:00 AM' : checkIn;
        checkOut = '01:00 PM';
        hours = 4.0;
      } else if (newStatus === 'Absent') {
        checkIn = '—';
        checkOut = '—';
        hours = 0;
      }

      return {
        ...rec,
        status: newStatus,
        checkIn,
        checkOut,
        workingHours: hours
      };
    }));
  };

  const handleAddAttendance = (e: React.FormEvent) => {
    e.preventDefault();
    if (!empName.trim()) return;

    let hours = 8.0;
    let inT = checkInTime;
    let outT = checkOutTime;

    if (empStatus === 'Absent') {
      inT = '—';
      outT = '—';
      hours = 0;
    } else if (empStatus === 'Half Day') {
      outT = '01:00 PM';
      hours = 4.0;
    }

    const newRec: AttendanceRecord = {
      id: `att_${Date.now()}`,
      name: empName.trim(),
      date: dateFilter,
      checkIn: inT,
      checkOut: outT,
      workingHours: hours,
      status: empStatus
    };

    setRecords([newRec, ...records]);
    setModalOpen(false);
    setEmpName('');
  };

  const totalEmployees = records.length;
  const presentCount = records.filter(r => r.status === 'Present').length;
  const absentCount = records.filter(r => r.status === 'Absent').length;
  const halfDayCount = records.filter(r => r.status === 'Half Day').length;
  const lateCount = records.filter(r => r.status === 'Late').length;

  const filteredRecords = records.filter(r => {
    if (statusFilter === 'ALL') return true;
    return r.status === statusFilter;
  });

  const getStatusBadge = (status: AttendanceRecord['status']) => {
    switch (status) {
      case 'Present': return 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20';
      case 'Absent': return 'bg-red-500/10 text-red-600 border-red-500/20';
      case 'Half Day': return 'bg-amber-500/10 text-amber-600 border-amber-500/20';
      case 'Late': return 'bg-orange-500/10 text-orange-600 border-orange-500/20';
    }
  };

  const summaryCards = [
    { label: 'Total Workforce', value: totalEmployees, icon: Users, color: 'text-primary' },
    { label: 'Present Today', value: presentCount, icon: UserCheck, color: 'text-emerald-500' },
    { label: 'Half Day', value: halfDayCount, icon: Clock, color: 'text-amber-500' },
    { label: 'Absent Today', value: absentCount, icon: UserX, color: 'text-red-500' },
  ];

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Attendance Logging"
        description="Monitor workforce daily attendance, check-in/check-out durations, and quickly mark Present, Half Day, or Absent status."
        actions={
          <button
            onClick={() => setModalOpen(true)}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] transition-all shadow-md cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Mark Attendance</span>
          </button>
        }
      />

      {/* Summary KPI Cards */}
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

      {/* Status Filter Buttons & Date Bar */}
      <div className="flex items-center justify-between gap-4 p-4 rounded-xl border border-border bg-card shadow-sm flex-wrap">
        {/* Quick Filter Buttons */}
        <div className="flex items-center gap-2 select-none flex-wrap">
          {[
            { label: 'All Records', key: 'ALL', count: totalEmployees, badge: 'bg-secondary text-foreground' },
            { label: 'Present', key: 'Present', count: presentCount, badge: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' },
            { label: 'Half Day', key: 'Half Day', count: halfDayCount, badge: 'bg-amber-500/10 text-amber-600 border-amber-500/20' },
            { label: 'Absent', key: 'Absent', count: absentCount, badge: 'bg-red-500/10 text-red-600 border-red-500/20' },
            { label: 'Late', key: 'Late', count: lateCount, badge: 'bg-orange-500/10 text-orange-600 border-orange-500/20' },
          ].map((btn) => (
            <button
              key={btn.key}
              onClick={() => setStatusFilter(btn.key)}
              className={cn(
                "px-3 py-1.5 text-xs font-bold rounded-lg border transition-all flex items-center gap-1.5 cursor-pointer",
                statusFilter === btn.key 
                  ? "bg-[#0F4C81] text-white border-[#0F4C81] shadow-sm" 
                  : "bg-background border-border text-muted-foreground hover:text-foreground hover:bg-secondary"
              )}
            >
              <span>{btn.label}</span>
              <span className="px-1.5 py-0.2 rounded text-[10px] bg-black/10 text-current">{btn.count}</span>
            </button>
          ))}
        </div>

        {/* Date Selector */}
        <div className="flex items-center gap-3">
          <Calendar className="h-4 w-4 text-muted-foreground" />
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="px-3 py-1.5 text-xs rounded-lg border border-border bg-background text-foreground focus:outline-none"
          />
        </div>
      </div>

      {/* Attendance Table with Quick Action Buttons */}
      <div className="overflow-hidden border border-border rounded-xl bg-card shadow-md">
        <table className="w-full border-collapse text-left text-xs text-foreground">
          <thead>
            <tr className="bg-secondary/40 border-b border-border font-semibold uppercase tracking-wider text-muted-foreground">
              <th className="p-4">Employee Name</th>
              <th className="p-4">Shift Date</th>
              <th className="p-4">Check-In</th>
              <th className="p-4">Check-Out</th>
              <th className="p-4 text-right">Work Duration</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Quick Action Buttons</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filteredRecords.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-8 text-center text-muted-foreground italic">
                  No attendance records found for this status filter.
                </td>
              </tr>
            ) : (
              filteredRecords.map((rec) => (
                <tr key={rec.id} className="hover:bg-secondary/15 transition-all">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-full bg-[#0F4C81]/15 text-primary flex items-center justify-center font-bold text-xs uppercase shrink-0">
                        {rec.name.split(' ').map(n => n[0]).join('')}
                      </div>
                      <span className="font-extrabold text-foreground">{rec.name}</span>
                    </div>
                  </td>
                  <td className="p-4 text-muted-foreground font-medium">{rec.date}</td>
                  <td className="p-4 font-medium text-foreground">{rec.checkIn}</td>
                  <td className="p-4 font-medium text-foreground">{rec.checkOut}</td>
                  <td className="p-4 text-right font-black text-foreground">
                    {rec.workingHours > 0 ? `${rec.workingHours.toFixed(1)} hrs` : '—'}
                  </td>
                  <td className="p-4">
                    <span className={cn(
                      "text-[9px] font-black px-2 py-0.5 rounded border uppercase",
                      getStatusBadge(rec.status)
                    )}>
                      {rec.status}
                    </span>
                  </td>
                  <td className="p-4 text-right">
                    {/* Quick Mark Attendance Action Buttons */}
                    <div className="flex items-center justify-end gap-1.5 select-none">
                      <button
                        onClick={() => updateStatus(rec.id, 'Present')}
                        className={cn(
                          "px-2.5 py-1 text-[10px] font-bold rounded border transition-all inline-flex items-center gap-1 cursor-pointer",
                          rec.status === 'Present'
                            ? "bg-emerald-500 text-white border-emerald-600 shadow-sm"
                            : "bg-emerald-500/10 text-emerald-600 border-emerald-500/25 hover:bg-emerald-500/20"
                        )}
                        title="Mark as Present"
                      >
                        <CheckCircle2 className="h-3 w-3" /> Present
                      </button>

                      <button
                        onClick={() => updateStatus(rec.id, 'Half Day')}
                        className={cn(
                          "px-2.5 py-1 text-[10px] font-bold rounded border transition-all inline-flex items-center gap-1 cursor-pointer",
                          rec.status === 'Half Day'
                            ? "bg-amber-500 text-white border-amber-600 shadow-sm"
                            : "bg-amber-500/10 text-amber-600 border-amber-500/25 hover:bg-amber-500/20"
                        )}
                        title="Mark as Half Day"
                      >
                        <Clock className="h-3 w-3" /> Half Day
                      </button>

                      <button
                        onClick={() => updateStatus(rec.id, 'Absent')}
                        className={cn(
                          "px-2.5 py-1 text-[10px] font-bold rounded border transition-all inline-flex items-center gap-1 cursor-pointer",
                          rec.status === 'Absent'
                            ? "bg-red-500 text-white border-red-600 shadow-sm"
                            : "bg-red-500/10 text-red-600 border-red-500/25 hover:bg-red-500/20"
                        )}
                        title="Mark as Absent"
                      >
                        <XCircle className="h-3 w-3" /> Absent
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Mark Attendance Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-border bg-card">
              <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider flex items-center gap-2">
                <Plus className="h-4 w-4 text-[#0F4C81]" />
                Mark Employee Attendance
              </h3>
              <button onClick={() => setModalOpen(false)} className="p-1 rounded-md hover:bg-secondary text-muted-foreground cursor-pointer"><X className="h-4 w-4" /></button>
            </div>

            <form onSubmit={handleAddAttendance} className="p-5 space-y-4 text-left">
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Employee Name</label>
                <input 
                  type="text" 
                  required 
                  placeholder="e.g. John Oakridge" 
                  value={empName} 
                  onChange={e => setEmpName(e.target.value)} 
                  className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" 
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase block mb-1.5">Attendance Status</label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setEmpStatus('Present')}
                    className={cn(
                      "py-2 text-xs font-bold rounded-lg border flex items-center justify-center gap-1 cursor-pointer transition-all",
                      empStatus === 'Present'
                        ? "bg-emerald-500 text-white border-emerald-600 shadow-sm"
                        : "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
                    )}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Present
                  </button>

                  <button
                    type="button"
                    onClick={() => setEmpStatus('Half Day')}
                    className={cn(
                      "py-2 text-xs font-bold rounded-lg border flex items-center justify-center gap-1 cursor-pointer transition-all",
                      empStatus === 'Half Day'
                        ? "bg-amber-500 text-white border-amber-600 shadow-sm"
                        : "bg-amber-500/10 text-amber-600 border-amber-500/20"
                    )}
                  >
                    <Clock className="h-3.5 w-3.5" /> Half Day
                  </button>

                  <button
                    type="button"
                    onClick={() => setEmpStatus('Absent')}
                    className={cn(
                      "py-2 text-xs font-bold rounded-lg border flex items-center justify-center gap-1 cursor-pointer transition-all",
                      empStatus === 'Absent'
                        ? "bg-red-500 text-white border-red-600 shadow-sm"
                        : "bg-red-500/10 text-red-600 border-red-500/20"
                    )}
                  >
                    <XCircle className="h-3.5 w-3.5" /> Absent
                  </button>
                </div>
              </div>

              {empStatus !== 'Absent' && (
                <div className="grid grid-cols-2 gap-4 pt-1">
                  <div>
                    <label className="text-[10px] font-bold text-muted-foreground uppercase">Check-In Time</label>
                    <input 
                      type="text" 
                      value={checkInTime} 
                      onChange={e => setCheckInTime(e.target.value)} 
                      className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" 
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-muted-foreground uppercase">Check-Out Time</label>
                    <input 
                      type="text" 
                      value={checkOutTime} 
                      onChange={e => setCheckOutTime(e.target.value)} 
                      className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" 
                    />
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-xs rounded-lg border border-border hover:bg-secondary cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] font-bold cursor-pointer shadow-md">Save Attendance</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
