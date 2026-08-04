'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { PageHeader } from '@/components/layout/page-header';
import { HrSubmoduleNav } from '@/components/hr/hr-submodule-nav';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  Search,
  Settings,
  UserCheck,
  Users,
  UserX,
  XCircle,
} from 'lucide-react';
import { cn } from '@/lib/utils';

type Employee = {
  id: string;
  employeeCode: string;
  name: string;
  email: string;
  phone?: string | null;
  salary?: string | number;
  dailyWorkHours?: string | number;
  department?: { id: string; name: string } | null;
  designation?: { title: string } | null;
  role?: { name: string } | null;
};

type Attendance = {
  id: string;
  employeeId: string;
  date: string;
  checkIn?: string | null;
  checkOut?: string | null;
  status: AttendanceStatus;
  hoursWorked?: string | number | null;
  overtimeHours?: string | number | null;
  fineAmount?: string | number | null;
  notes?: string | null;
};

type AttendanceSettings = {
  general?: {
    companyTimezone?: string;
    officeStartTime?: string;
    officeEndTime?: string;
    workingHours?: number;
  };
};

type AttendanceStatus =
  | 'PRESENT'
  | 'ABSENT'
  | 'HALF_DAY'
  | 'PAID_LEAVE'
  | 'CASUAL_LEAVE'
  | 'SICK_LEAVE'
  | 'WEEKLY_OFF'
  | 'HOLIDAY'
  | 'REMOTE'
  | 'WORK_FROM_HOME'
  | 'LATE'
  | 'OVERTIME';

const DEFAULT_TIMEZONE = 'Asia/Kolkata';

function getDateInTimeZone(timeZone = DEFAULT_TIMEZONE) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

const STATUS_OPTIONS: Array<{ key: AttendanceStatus; label: string; icon: any; tone: string; hours?: number }> = [
  { key: 'PRESENT', label: 'Present', icon: CheckCircle2, tone: 'emerald', hours: 8 },
  { key: 'ABSENT', label: 'Absent', icon: XCircle, tone: 'rose', hours: 0 },
  { key: 'HALF_DAY', label: 'Half Day', icon: Clock, tone: 'amber', hours: 4 },
  { key: 'PAID_LEAVE', label: 'Paid Leave', icon: Calendar, tone: 'blue', hours: 8 },
  { key: 'CASUAL_LEAVE', label: 'Casual Leave', icon: Calendar, tone: 'sky', hours: 8 },
  { key: 'SICK_LEAVE', label: 'Sick Leave', icon: Calendar, tone: 'violet', hours: 8 },
  { key: 'WEEKLY_OFF', label: 'Weekly Off', icon: Calendar, tone: 'slate', hours: 0 },
  { key: 'HOLIDAY', label: 'Holiday', icon: Calendar, tone: 'cyan', hours: 0 },
  { key: 'REMOTE', label: 'Remote', icon: MapPin, tone: 'indigo', hours: 8 },
  { key: 'WORK_FROM_HOME', label: 'WFH', icon: MapPin, tone: 'purple', hours: 8 },
  { key: 'LATE', label: 'Late', icon: AlertCircle, tone: 'orange', hours: 8 },
  { key: 'OVERTIME', label: 'Overtime', icon: Clock, tone: 'teal', hours: 9 },
];

function badgeClass(status?: AttendanceStatus) {
  switch (status) {
    case 'PRESENT': return 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20';
    case 'ABSENT': return 'bg-rose-500/10 text-rose-600 border-rose-500/20';
    case 'HALF_DAY': return 'bg-amber-500/10 text-amber-600 border-amber-500/20';
    case 'PAID_LEAVE': return 'bg-blue-500/10 text-blue-600 border-blue-500/20';
    case 'CASUAL_LEAVE': return 'bg-sky-500/10 text-sky-600 border-sky-500/20';
    case 'SICK_LEAVE': return 'bg-violet-500/10 text-violet-600 border-violet-500/20';
    case 'WEEKLY_OFF': return 'bg-slate-500/10 text-slate-600 border-slate-500/20';
    case 'HOLIDAY': return 'bg-cyan-500/10 text-cyan-600 border-cyan-500/20';
    case 'REMOTE': return 'bg-indigo-500/10 text-indigo-600 border-indigo-500/20';
    case 'WORK_FROM_HOME': return 'bg-purple-500/10 text-purple-600 border-purple-500/20';
    case 'LATE': return 'bg-orange-500/10 text-orange-600 border-orange-500/20';
    case 'OVERTIME': return 'bg-teal-500/10 text-teal-600 border-teal-500/20';
    default: return 'bg-muted text-muted-foreground border-border';
  }
}

function formatStatus(status?: AttendanceStatus) {
  return status ? status.replace(/_/g, ' ') : 'UNMARKED';
}

function formatTime(value?: string | null, timeZone = DEFAULT_TIMEZONE) {
  if (!value) return '-';
  return new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', timeZone });
}

function getTimeZoneOffsetMinutes(timeZone: string, date: Date) {
  const offsetName = new Intl.DateTimeFormat('en-US', {
    timeZone,
    timeZoneName: 'shortOffset',
    hour: '2-digit',
  }).formatToParts(date).find((part) => part.type === 'timeZoneName')?.value || 'GMT';
  const match = /^GMT([+-])(\d{1,2})(?::?(\d{2}))?$/.exec(offsetName);
  if (!match) return 0;
  const minutes = Number(match[2]) * 60 + Number(match[3] || 0);
  return match[1] === '-' ? -minutes : minutes;
}

function combineDateTime(date: string, time: string, timeZone = DEFAULT_TIMEZONE) {
  const [year, month, day] = date.split('-').map(Number);
  const [hour, minute] = time.split(':').map(Number);
  const utcGuess = new Date(Date.UTC(year, month - 1, day, hour, minute, 0));
  const offsetMinutes = getTimeZoneOffsetMinutes(timeZone, utcGuess);
  return new Date(utcGuess.getTime() - offsetMinutes * 60_000).toISOString();
}

async function readJson(response: Response) {
  const payload = await response.json().catch(() => null);
  if (!response.ok || payload?.success === false) {
    throw new Error(payload?.error?.message || payload?.message || 'Request failed');
  }
  return payload?.data ?? payload;
}

export default function AttendancePage() {
  const params = useParams();
  const slug = (params.orgSlug as string) || 'buildco';
  const [attendanceSettings, setAttendanceSettings] = useState<AttendanceSettings>({});
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [dateFilter, setDateFilter] = useState(getDateInTimeZone());
  const [statusFilter, setStatusFilter] = useState<'ALL' | AttendanceStatus>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
  const [checkInTime, setCheckInTime] = useState('09:00');
  const [checkOutTime, setCheckOutTime] = useState('18:00');
  const [savingId, setSavingId] = useState('');
  const [loading, setLoading] = useState(true);
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const attendanceByEmployee = useMemo(() => {
    return new Map(attendance.map((record) => [record.employeeId, record]));
  }, [attendance]);
  const companyTimezone = attendanceSettings.general?.companyTimezone || DEFAULT_TIMEZONE;

  useEffect(() => {
    let mounted = true;
    fetch('/api/hr/attendance/settings', { cache: 'no-store' })
      .then(readJson)
      .then((settings: AttendanceSettings) => {
        if (!mounted) return;
        const timezone = settings?.general?.companyTimezone || DEFAULT_TIMEZONE;
        setAttendanceSettings(settings || {});
        setDateFilter(getDateInTimeZone(timezone));
        setCheckInTime(settings?.general?.officeStartTime || '09:00');
        setCheckOutTime(settings?.general?.officeEndTime || '18:00');
      })
      .catch((err: any) => {
        if (mounted) setError(err.message || 'Failed to load attendance settings');
      })
      .finally(() => {
        if (mounted) setSettingsLoaded(true);
      });
    return () => { mounted = false; };
  }, []);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const employeeUrl = `/api/hr/employees${searchQuery.trim() ? `?search=${encodeURIComponent(searchQuery.trim())}` : ''}`;
      const attendanceUrl = `/api/hr/attendance?startDate=${dateFilter}&endDate=${dateFilter}`;
      const [employeeData, attendanceData] = await Promise.all([
        fetch(employeeUrl, { cache: 'no-store' }).then(readJson),
        fetch(attendanceUrl, { cache: 'no-store' }).then(readJson),
      ]);
      setEmployees(Array.isArray(employeeData) ? employeeData : []);
      setAttendance(Array.isArray(attendanceData) ? attendanceData : []);
      setSelectedEmployeeId((current) => current || employeeData?.[0]?.id || '');
    } catch (err: any) {
      setError(err.message || 'Failed to load attendance data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (settingsLoaded) loadData();
  }, [dateFilter, searchQuery, settingsLoaded]);

  const rows = employees
    .map((employee) => ({ employee, record: attendanceByEmployee.get(employee.id) }))
    .filter(({ record }) => statusFilter === 'ALL' || record?.status === statusFilter);

  const counts = useMemo(() => {
    const base = {
      total: employees.length,
      present: 0,
      absent: 0,
      halfDay: 0,
      leave: 0,
      late: 0,
      overtime: 0,
      unmarked: 0,
    };

    employees.forEach((employee) => {
      const status = attendanceByEmployee.get(employee.id)?.status;
      if (!status) base.unmarked += 1;
      if (status === 'PRESENT' || status === 'REMOTE' || status === 'WORK_FROM_HOME') base.present += 1;
      if (status === 'ABSENT') base.absent += 1;
      if (status === 'HALF_DAY') base.halfDay += 1;
      if (status === 'PAID_LEAVE' || status === 'CASUAL_LEAVE' || status === 'SICK_LEAVE') base.leave += 1;
      if (status === 'LATE') base.late += 1;
      if (status === 'OVERTIME') base.overtime += 1;
    });

    return base;
  }, [employees, attendanceByEmployee]);

  const markAttendance = async (employee: Employee, status: AttendanceStatus) => {
    setSavingId(employee.id);
    setError('');
    setMessage('');
    const option = STATUS_OPTIONS.find((item) => item.key === status);
    const dailyHours = Number(employee.dailyWorkHours || attendanceSettings.general?.workingHours || 8);
    const hoursWorked = option?.hours ?? dailyHours;

    try {
      await fetch('/api/hr/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employeeId: employee.id,
          date: dateFilter,
          status,
          checkIn: hoursWorked > 0 ? combineDateTime(dateFilter, checkInTime, companyTimezone) : undefined,
          checkOut: hoursWorked > 0 ? combineDateTime(dateFilter, checkOutTime, companyTimezone) : undefined,
          hoursWorked,
          overtimeHours: status === 'OVERTIME' ? Math.max(0, hoursWorked - dailyHours) : 0,
          notes: `${formatStatus(status)} marked from HR attendance`,
        }),
      }).then(readJson);

      setMessage(`${employee.name} marked ${formatStatus(status).toLowerCase()}`);
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Attendance save failed');
    } finally {
      setSavingId('');
    }
  };

  const manualMark = async (event: React.FormEvent) => {
    event.preventDefault();
    const employee = employees.find((item) => item.id === selectedEmployeeId);
    if (employee) await markAttendance(employee, 'PRESENT');
  };

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <HrSubmoduleNav />
      <PageHeader
        title="Attendance"
        description={`Tenant-scoped attendance using company timezone: ${companyTimezone}`}
        actions={
          <Link
            href={`/${slug}/hr/attendance-settings`}
            className="inline-flex h-10 items-center gap-2 rounded-md bg-zinc-950 px-4 text-xs font-black text-white shadow-sm transition hover:bg-zinc-800"
          >
            <Settings className="h-4 w-4" />
            Attendance Settings
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-6">
        {[
          { label: 'Employees', value: counts.total, icon: Users, color: 'text-slate-600' },
          { label: 'Present', value: counts.present, icon: UserCheck, color: 'text-emerald-600' },
          { label: 'Absent', value: counts.absent, icon: UserX, color: 'text-rose-600' },
          { label: 'Half Day', value: counts.halfDay, icon: Clock, color: 'text-amber-600' },
          { label: 'Leave', value: counts.leave, icon: Calendar, color: 'text-blue-600' },
          { label: 'Unmarked', value: counts.unmarked, icon: AlertCircle, color: 'text-muted-foreground' },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="rounded-lg border border-border bg-card p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{card.label}</span>
                <Icon className={cn('h-4 w-4', card.color)} />
              </div>
              <div className="mt-3 text-2xl font-black text-foreground">{card.value}</div>
            </div>
          );
        })}
      </div>

      <div className="rounded-lg border border-border bg-card p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <input
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search employees"
              className="h-10 w-full rounded-md border border-input bg-background pl-9 pr-3 text-xs font-medium outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <input
            type="date"
            value={dateFilter}
            onChange={(event) => setDateFilter(event.target.value)}
            className="h-10 rounded-md border border-input bg-background px-3 text-xs font-bold outline-none focus:ring-2 focus:ring-primary"
          />
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value as 'ALL' | AttendanceStatus)}
            className="h-10 rounded-md border border-input bg-background px-3 text-xs font-bold outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="ALL">All statuses</option>
            {STATUS_OPTIONS.map((status) => (
              <option key={status.key} value={status.key}>{status.label}</option>
            ))}
          </select>
        </div>

        <form onSubmit={manualMark} className="mt-4 grid gap-3 md:grid-cols-[1fr_140px_140px_auto]">
          <select
            value={selectedEmployeeId}
            onChange={(event) => setSelectedEmployeeId(event.target.value)}
            className="h-10 rounded-md border border-input bg-background px-3 text-xs font-bold outline-none focus:ring-2 focus:ring-primary"
          >
            {employees.map((employee) => (
              <option key={employee.id} value={employee.id}>
                {employee.employeeCode} - {employee.name}
              </option>
            ))}
          </select>
          <input
            type="time"
            value={checkInTime}
            onChange={(event) => setCheckInTime(event.target.value)}
            className="h-10 rounded-md border border-input bg-background px-3 text-xs font-bold outline-none focus:ring-2 focus:ring-primary"
          />
          <input
            type="time"
            value={checkOutTime}
            onChange={(event) => setCheckOutTime(event.target.value)}
            className="h-10 rounded-md border border-input bg-background px-3 text-xs font-bold outline-none focus:ring-2 focus:ring-primary"
          />
          <button
            type="submit"
            disabled={!selectedEmployeeId || Boolean(savingId)}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-teal-700 px-4 text-xs font-black text-white shadow-sm transition hover:bg-teal-800 disabled:opacity-60"
          >
            {savingId ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
            Mark Present
          </button>
        </form>
      </div>

      {(message || error) && (
        <div className={cn('rounded-md border px-4 py-3 text-xs font-bold', error ? 'border-rose-500/30 bg-rose-500/10 text-rose-600' : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600')}>
          {error || message}
        </div>
      )}

      <div className="overflow-hidden rounded-lg border border-border bg-card shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] border-collapse text-left text-xs">
            <thead className="border-b border-border bg-muted/60 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="p-4">Employee</th>
                <th className="p-4">Department</th>
                <th className="p-4">Role</th>
                <th className="p-4">Check In</th>
                <th className="p-4">Check Out</th>
                <th className="p-4 text-right">Hours</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-muted-foreground">
                    <Loader2 className="mx-auto mb-3 h-5 w-5 animate-spin" />
                    Loading attendance from database
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-muted-foreground">
                    No employees or attendance records found for this filter.
                  </td>
                </tr>
              ) : (
                rows.map(({ employee, record }) => (
                  <tr key={employee.id} className="transition hover:bg-muted/30">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-md bg-teal-700/10 text-[11px] font-black uppercase text-teal-700">
                          {employee.name.split(' ').map((part) => part[0]).join('').slice(0, 2)}
                        </div>
                        <div>
                          <div className="font-black text-foreground">{employee.name}</div>
                          <div className="text-[10px] font-bold text-muted-foreground">{employee.employeeCode} | {employee.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="p-4 font-bold text-muted-foreground">{employee.department?.name || '-'}</td>
                    <td className="p-4 font-bold text-muted-foreground">{employee.role?.name || '-'}</td>
                    <td className="p-4 font-bold text-foreground">{formatTime(record?.checkIn, companyTimezone)}</td>
                    <td className="p-4 font-bold text-foreground">{formatTime(record?.checkOut, companyTimezone)}</td>
                    <td className="p-4 text-right font-black text-foreground">{record?.hoursWorked ? Number(record.hoursWorked).toFixed(1) : '-'}</td>
                    <td className="p-4">
                      <span className={cn('rounded border px-2 py-1 text-[10px] font-black uppercase', badgeClass(record?.status))}>
                        {formatStatus(record?.status)}
                      </span>
                    </td>
                    <td className="p-4">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        {STATUS_OPTIONS.map((status) => {
                          const Icon = status.icon;
                          const active = record?.status === status.key;
                          return (
                            <button
                              key={status.key}
                              onClick={() => markAttendance(employee, status.key)}
                              disabled={savingId === employee.id}
                              className={cn(
                                'inline-flex items-center gap-1 rounded border px-2 py-1 text-[10px] font-black transition disabled:opacity-60',
                                active ? 'border-teal-700 bg-teal-700 text-white' : 'border-border bg-background text-muted-foreground hover:text-foreground hover:bg-muted'
                              )}
                              title={`Mark ${status.label}`}
                            >
                              {savingId === employee.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Icon className="h-3 w-3" />}
                              {status.label}
                            </button>
                          );
                        })}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
