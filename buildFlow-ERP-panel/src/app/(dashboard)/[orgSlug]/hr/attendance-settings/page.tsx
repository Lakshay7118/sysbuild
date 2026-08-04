'use client';

import React, { useEffect, useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { HrSubmoduleNav } from '@/components/hr/hr-submodule-nav';
import { CalendarClock, Loader2, Plus, Save, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';

type SettingsData = Record<string, any>;

const TABS = [
  'General',
  'Attendance Rules',
  'GPS & Site',
  'Shift Management',
  'Overtime',
  'Leave Integration',
  'Payroll Settings',
  'Notifications',
  'Advanced',
];

const DEFAULT_SETTINGS: SettingsData = {
  general: {
    companyTimezone: 'Asia/Kolkata',
    officeStartTime: '09:00',
    officeEndTime: '18:00',
    workingHours: 8,
    breakDurationMinutes: 60,
    weeklyOffDays: ['Sun'],
    multipleShiftSupport: false,
    nightShift: false,
    autoCheckout: false,
  },
  rules: {
    graceTimeMinutes: 10,
    lateAfterMinutes: 15,
    minimumWorkingHours: 8,
    halfDayHours: 4,
    absentBelowHours: 2,
    manualAttendance: true,
    backdatedAttendance: false,
    attendanceLockDays: 3,
    attendanceApprovalRequired: false,
  },
  gps: {
    enabled: false,
    geoFence: false,
    latitude: null,
    longitude: null,
    radiusMeters: 100,
    qrAttendance: false,
    faceRecognition: false,
    biometric: false,
    rfid: false,
    allowRemoteAttendance: false,
  },
  shifts: [],
  overtime: {
    enabled: false,
    minimumMinutes: 30,
    startsAfterHours: 8,
    weekdayRate: 1.5,
    weekendRate: 2,
    holidayRate: 2,
    managerApproval: true,
    hrApproval: true,
    payrollIntegration: true,
  },
  leaveIntegration: {
    holidayCalendar: true,
    weeklyOff: true,
    sandwichLeave: false,
    halfDayLeave: true,
    compOff: false,
    autoApprovalRules: false,
  },
  payroll: {
    monthlyPayrollDate: 1,
    workingDaysMethod: 'CALENDAR_DAYS',
    attendanceBasedPayroll: true,
    calendarBasedPayroll: false,
    overtimeIncluded: true,
    lateDeduction: false,
    halfDayDeduction: true,
    absentDeduction: true,
    pf: false,
    esi: false,
    professionalTax: false,
    tds: false,
    bonus: false,
    salaryAdvance: true,
    loanDeduction: true,
    bankTransfer: true,
    cash: true,
    upi: true,
    autoPayslip: false,
    defaultAbsentDeductionAmount: 0,
    defaultHalfDayDeductionAmount: 0,
    defaultUnpaidLeaveDeductionAmount: 0,
  },
  notifications: {
    missingPunch: true,
    lateEntry: true,
    absentAlert: true,
    payrollGenerated: true,
    email: true,
    sms: false,
    whatsapp: false,
    managerNotification: true,
  },
  advanced: {
    attendanceLock: false,
    payrollLock: false,
    auditLogs: true,
    importAttendance: true,
    exportAttendance: true,
    ipRestriction: false,
    deviceRestriction: false,
    multipleLocations: false,
  },
};

function mergeSettings(base: SettingsData, patch: SettingsData): SettingsData {
  const merged = { ...base };
  Object.entries(patch || {}).forEach(([key, value]) => {
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      merged[key] = mergeSettings(merged[key] || {}, value);
    } else {
      merged[key] = value;
    }
  });
  return merged;
}

async function readJson(response: Response) {
  const payload = await response.json().catch(() => null);
  if (!response.ok || payload?.success === false) {
    throw new Error(payload?.error?.message || payload?.message || 'Request failed');
  }
  return payload?.data ?? payload;
}

const dayOptions = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const fallbackTimeZones = [
  'UTC',
  'Asia/Kolkata',
  'Asia/Dubai',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Europe/London',
  'Europe/Berlin',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'Australia/Sydney',
];

const timeZoneOptions = typeof Intl.supportedValuesOf === 'function'
  ? Intl.supportedValuesOf('timeZone')
  : fallbackTimeZones;

function timeZoneLabel(timeZone: string) {
  try {
    const offset = new Intl.DateTimeFormat('en-US', {
      timeZone,
      timeZoneName: 'shortOffset',
      hour: '2-digit',
    }).formatToParts(new Date()).find((part) => part.type === 'timeZoneName')?.value || 'GMT';
    return `${timeZone.replace(/_/g, ' ')} (${offset})`;
  } catch {
    return timeZone.replace(/_/g, ' ');
  }
}

export default function AttendanceSettingsPage() {
  const [activeTab, setActiveTab] = useState(TABS[0]);
  const [settings, setSettings] = useState<SettingsData>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    fetch('/api/hr/attendance/settings', { cache: 'no-store' })
      .then(readJson)
      .then((data) => {
        if (mounted) setSettings(mergeSettings(DEFAULT_SETTINGS, data || {}));
      })
      .catch((err) => mounted && setError(err.message || 'Failed to load attendance settings'))
      .finally(() => mounted && setLoading(false));
    return () => { mounted = false; };
  }, []);

  const updateSection = (section: string, key: string, value: any) => {
    setSettings((current) => ({
      ...current,
      [section]: {
        ...(current[section] || {}),
        [key]: value,
      },
    }));
  };

  const saveSettings = async () => {
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const saved = await fetch('/api/hr/attendance/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      }).then(readJson);
      setSettings(mergeSettings(DEFAULT_SETTINGS, saved || {}));
      setMessage('Attendance settings saved');
    } catch (err: any) {
      setError(err.message || 'Attendance settings save failed');
    } finally {
      setSaving(false);
    }
  };

  const addShift = () => {
    setSettings((current) => ({
      ...current,
      shifts: [
        ...(current.shifts || []),
        {
          id: `shift-${Date.now()}`,
          name: 'Custom Shift',
          shiftStart: '09:00',
          shiftEnd: '18:00',
          breakMinutes: 60,
          graceMinutes: 10,
          workingHours: 8,
          employeeIds: [],
          departmentIds: [],
          projectIds: [],
        },
      ],
    }));
  };

  const updateShift = (index: number, key: string, value: any) => {
    setSettings((current) => {
      const shifts = [...(current.shifts || [])];
      shifts[index] = { ...shifts[index], [key]: value };
      return { ...current, shifts };
    });
  };

  const deleteShift = (index: number) => {
    setSettings((current) => ({
      ...current,
      shifts: (current.shifts || []).filter((_: any, itemIndex: number) => itemIndex !== index),
    }));
  };

  const input = (section: string, key: string, label: string, type = 'text') => (
    <label className="space-y-1.5">
      <span className="block text-[10px] font-black uppercase tracking-wider text-muted-foreground">{label}</span>
      <input
        type={type}
        value={settings[section]?.[key] ?? ''}
        onChange={(event) => updateSection(section, key, type === 'number' ? Number(event.target.value) : event.target.value)}
        className="h-10 w-full rounded-md border border-input bg-background px-3 text-xs font-bold outline-none focus:ring-2 focus:ring-primary"
      />
    </label>
  );

  const timezoneSelect = () => (
    <label className="space-y-1.5">
      <span className="block text-[10px] font-black uppercase tracking-wider text-muted-foreground">Company Timezone</span>
      <select
        value={settings.general?.companyTimezone || 'Asia/Kolkata'}
        onChange={(event) => updateSection('general', 'companyTimezone', event.target.value)}
        className="h-10 w-full rounded-md border border-input bg-background px-3 text-xs font-bold outline-none focus:ring-2 focus:ring-primary"
      >
        {timeZoneOptions.map((timeZone) => (
          <option key={timeZone} value={timeZone}>
            {timeZoneLabel(timeZone)}
          </option>
        ))}
      </select>
    </label>
  );

  const toggle = (section: string, key: string, label: string) => (
    <label className="flex h-10 items-center justify-between gap-3 rounded-md border border-border bg-background px-3 text-xs font-bold">
      <span>{label}</span>
      <input
        type="checkbox"
        checked={Boolean(settings[section]?.[key])}
        onChange={(event) => updateSection(section, key, event.target.checked)}
        className="h-4 w-4 accent-teal-700"
      />
    </label>
  );

  const tabContent = () => {
    if (activeTab === 'General') {
      return (
        <div className="grid gap-4 md:grid-cols-3">
          {timezoneSelect()}
          {input('general', 'officeStartTime', 'Office Start Time', 'time')}
          {input('general', 'officeEndTime', 'Office End Time', 'time')}
          {input('general', 'workingHours', 'Working Hours', 'number')}
          {input('general', 'breakDurationMinutes', 'Break Duration', 'number')}
          <div className="space-y-1.5">
            <span className="block text-[10px] font-black uppercase tracking-wider text-muted-foreground">Weekly Off Days</span>
            <div className="flex flex-wrap gap-2">
              {dayOptions.map((day) => {
                const selected = settings.general.weeklyOffDays?.includes(day);
                return (
                  <button
                    type="button"
                    key={day}
                    onClick={() => {
                      const current = settings.general.weeklyOffDays || [];
                      updateSection('general', 'weeklyOffDays', selected ? current.filter((item: string) => item !== day) : [...current, day]);
                    }}
                    className={cn('h-9 rounded-md border px-3 text-xs font-black', selected ? 'border-teal-700 bg-teal-700 text-white' : 'border-border bg-background text-muted-foreground')}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>
          {toggle('general', 'multipleShiftSupport', 'Multiple Shift Support')}
          {toggle('general', 'nightShift', 'Night Shift')}
          {toggle('general', 'autoCheckout', 'Auto Checkout')}
        </div>
      );
    }

    if (activeTab === 'Attendance Rules') {
      return (
        <div className="grid gap-4 md:grid-cols-3">
          {input('rules', 'graceTimeMinutes', 'Grace Time', 'number')}
          {input('rules', 'lateAfterMinutes', 'Late After', 'number')}
          {input('rules', 'minimumWorkingHours', 'Minimum Working Hours', 'number')}
          {input('rules', 'halfDayHours', 'Half Day Rule', 'number')}
          {input('rules', 'absentBelowHours', 'Absent Rule', 'number')}
          {input('rules', 'attendanceLockDays', 'Attendance Lock', 'number')}
          {toggle('rules', 'manualAttendance', 'Manual Attendance')}
          {toggle('rules', 'backdatedAttendance', 'Backdated Attendance')}
          {toggle('rules', 'attendanceApprovalRequired', 'Attendance Approval Required')}
        </div>
      );
    }

    if (activeTab === 'GPS & Site') {
      return (
        <div className="grid gap-4 md:grid-cols-3">
          {toggle('gps', 'enabled', 'Enable GPS')}
          {toggle('gps', 'geoFence', 'Geo Fence')}
          {input('gps', 'latitude', 'Latitude', 'number')}
          {input('gps', 'longitude', 'Longitude', 'number')}
          {input('gps', 'radiusMeters', 'Radius', 'number')}
          {toggle('gps', 'qrAttendance', 'QR Attendance')}
          {toggle('gps', 'faceRecognition', 'Face Recognition')}
          {toggle('gps', 'biometric', 'Biometric')}
          {toggle('gps', 'rfid', 'RFID')}
          {toggle('gps', 'allowRemoteAttendance', 'Allow Remote Attendance')}
        </div>
      );
    }

    if (activeTab === 'Shift Management') {
      return (
        <div className="space-y-4">
          <button type="button" onClick={addShift} className="inline-flex h-9 items-center gap-2 rounded-md bg-teal-700 px-3 text-xs font-black text-white">
            <Plus className="h-4 w-4" />
            Add Shift
          </button>
          {(settings.shifts || []).map((shift: any, index: number) => (
            <div key={shift.id || index} className="grid gap-3 rounded-lg border border-border bg-background p-4 md:grid-cols-7">
              <input value={shift.name || ''} onChange={(event) => updateShift(index, 'name', event.target.value)} className="h-10 rounded-md border border-input bg-card px-3 text-xs font-bold outline-none md:col-span-2" />
              <input type="time" value={shift.shiftStart || '09:00'} onChange={(event) => updateShift(index, 'shiftStart', event.target.value)} className="h-10 rounded-md border border-input bg-card px-3 text-xs font-bold outline-none" />
              <input type="time" value={shift.shiftEnd || '18:00'} onChange={(event) => updateShift(index, 'shiftEnd', event.target.value)} className="h-10 rounded-md border border-input bg-card px-3 text-xs font-bold outline-none" />
              <input type="number" value={shift.breakMinutes || 0} onChange={(event) => updateShift(index, 'breakMinutes', Number(event.target.value))} className="h-10 rounded-md border border-input bg-card px-3 text-xs font-bold outline-none" />
              <input type="number" value={shift.workingHours || 8} onChange={(event) => updateShift(index, 'workingHours', Number(event.target.value))} className="h-10 rounded-md border border-input bg-card px-3 text-xs font-bold outline-none" />
              <button type="button" onClick={() => deleteShift(index)} className="inline-flex h-10 items-center justify-center rounded-md border border-rose-500/30 text-rose-600">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      );
    }

    if (activeTab === 'Overtime') {
      return (
        <div className="grid gap-4 md:grid-cols-3">
          {toggle('overtime', 'enabled', 'Enable Overtime')}
          {input('overtime', 'minimumMinutes', 'Minimum OT', 'number')}
          {input('overtime', 'startsAfterHours', 'OT Starts After', 'number')}
          {input('overtime', 'weekdayRate', 'Weekday Rate', 'number')}
          {input('overtime', 'weekendRate', 'Weekend Rate', 'number')}
          {input('overtime', 'holidayRate', 'Holiday Rate', 'number')}
          {toggle('overtime', 'managerApproval', 'Manager Approval')}
          {toggle('overtime', 'hrApproval', 'HR Approval')}
          {toggle('overtime', 'payrollIntegration', 'Payroll Integration')}
        </div>
      );
    }

    if (activeTab === 'Payroll Settings') {
      return (
        <div className="grid gap-4 md:grid-cols-3">
          {input('payroll', 'monthlyPayrollDate', 'Monthly Payroll Date', 'number')}
          {input('payroll', 'workingDaysMethod', 'Working Days Method')}
          {input('payroll', 'defaultAbsentDeductionAmount', 'Absent Deduction', 'number')}
          {input('payroll', 'defaultHalfDayDeductionAmount', 'Half Day Deduction', 'number')}
          {input('payroll', 'defaultUnpaidLeaveDeductionAmount', 'Unpaid Leave Deduction', 'number')}
          {['attendanceBasedPayroll', 'calendarBasedPayroll', 'overtimeIncluded', 'lateDeduction', 'halfDayDeduction', 'absentDeduction', 'pf', 'esi', 'professionalTax', 'tds', 'bonus', 'salaryAdvance', 'loanDeduction', 'bankTransfer', 'cash', 'upi', 'autoPayslip'].map((key) => toggle('payroll', key, key.replace(/([A-Z])/g, ' $1')))}
        </div>
      );
    }

    const section = activeTab === 'Leave Integration' ? 'leaveIntegration' : activeTab === 'Notifications' ? 'notifications' : 'advanced';
    return (
      <div className="grid gap-4 md:grid-cols-3">
        {Object.keys(settings[section] || {}).map((key) => toggle(section, key, key.replace(/([A-Z])/g, ' $1')))}
      </div>
    );
  };

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <HrSubmoduleNav />
      <PageHeader
        title="Attendance Settings"
        description="Configure tenant attendance, shift, overtime, payroll, and notification rules."
        actions={
          <button
            onClick={saveSettings}
            disabled={saving || loading}
            className="inline-flex h-10 items-center gap-2 rounded-md bg-teal-700 px-4 text-xs font-black text-white shadow-sm hover:bg-teal-800 disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save
          </button>
        }
      />

      <div className="flex flex-wrap gap-2 rounded-lg border border-border bg-muted/50 p-1.5">
        {TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={cn('inline-flex h-9 items-center gap-2 rounded-md px-3 text-xs font-black transition', activeTab === tab ? 'bg-teal-700 text-white shadow-sm' : 'text-muted-foreground hover:bg-background hover:text-foreground')}
          >
            <CalendarClock className="h-4 w-4" />
            {tab}
          </button>
        ))}
      </div>

      {(message || error) && (
        <div className={cn('rounded-md border px-4 py-3 text-xs font-bold', error ? 'border-rose-500/30 bg-rose-500/10 text-rose-600' : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600')}>
          {error || message}
        </div>
      )}

      <div className="rounded-lg border border-border bg-card p-5 shadow-sm">
        {loading ? (
          <div className="flex min-h-[260px] items-center justify-center text-xs font-bold text-muted-foreground">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Loading settings
          </div>
        ) : tabContent()}
      </div>
    </div>
  );
}
