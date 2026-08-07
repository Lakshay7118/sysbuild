'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { HrSubmoduleNav } from '@/components/hr/hr-submodule-nav';
import { cn } from '@/lib/utils';
import {
  ArrowLeft, ChevronLeft, ChevronRight, CreditCard, Download,
  ChevronDown, Plus, Settings, Loader2, AlertCircle, X, RefreshCw,
  MoreVertical, CheckCircle2, XCircle, Clock, Calendar, Users,
  Building, Phone, Mail, Briefcase, MapPin, User, Banknote, ShieldCheck,
  Search, ArrowDown
} from 'lucide-react';

// ─── Types ──────────────────────────────────────────────────────────────────

type Employee = {
  id: string;
  employeeCode: string;
  name: string;
  email: string;
  phone?: string | null;
  status: string;
  salary?: string | number | null;
  salaryBasis?: string | null;
  dailyWorkHours?: string | number | null;
  advanceBalance?: string | number | null;
  joiningDate?: string | null;
  address?: string | null;
  country?: string | null;
  state?: string | null;
  city?: string | null;
  bankName?: string | null;
  accountNumber?: string | null;
  ifscCode?: string | null;
  upiId?: string | null;
  department?: { id: string; name: string } | null;
  designation?: { id: string; title: string } | null;
  role?: { id: string; name: string } | null;
};

type AttendanceStatus =
  | 'PRESENT' | 'ABSENT' | 'HALF_DAY' | 'PAID_LEAVE' | 'CASUAL_LEAVE'
  | 'SICK_LEAVE' | 'SHORT_LEAVE' | 'WEEKLY_OFF' | 'HOLIDAY'
  | 'REMOTE' | 'WORK_FROM_HOME' | 'LATE' | 'OVERTIME';

type AttendanceRecord = {
  id: string;
  employeeId: string;
  date: string;
  status: AttendanceStatus;
  hoursWorked?: string | number | null;
  fineAmount?: string | number | null;
  notes?: string | null;
};

type Payroll = {
  id: string;
  employeeId: string;
  month: number;
  year: number;
  basicSalary: string | number;
  allowances: string | number;
  deductions: string | number;
  overtimeAmount: string | number;
  advanceDeducted: string | number;
  netSalary: string | number;
  status: string;
  paidAt?: string | null;
  presentDays?: number;
  absentDays?: number;
  halfDays?: number;
  weeklyOffs?: number;
  paidLeaves?: number;
};

type BankTransaction = {
  id: string;
  employeeId?: string | null;
  partyName: string;
  details: string;
  type: 'IN' | 'OUT';
  category?: string | null;
  amount: string | number;
  transactionDate: string;
};

type BankAccount = { id: string; accountName: string; bankName: string; balance: string | number };
type Department = { id: string; name: string; designations?: { id: string; title: string }[] };
type RoleOption = { id: string; name: string };

// ─── Constants ───────────────────────────────────────────────────────────────

const MONTH_NAMES = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December'
];

const STATUS_OPTS: { key: AttendanceStatus; label: string; short: string; colorClass: string }[] = [
  { key: 'PRESENT',       label: 'Present',      short: 'P',   colorClass: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30' },
  { key: 'ABSENT',        label: 'Absent',       short: 'A',   colorClass: 'bg-rose-500/10 text-rose-600 border-rose-500/30' },
  { key: 'HALF_DAY',      label: 'Half Day',     short: 'HD',  colorClass: 'bg-amber-500/10 text-amber-600 border-amber-500/30' },
  { key: 'PAID_LEAVE',    label: 'Paid Leave',   short: 'PL',  colorClass: 'bg-blue-500/10 text-blue-600 border-blue-500/30' },
  { key: 'CASUAL_LEAVE',  label: 'Casual Leave', short: 'CL',  colorClass: 'bg-sky-500/10 text-sky-600 border-sky-500/30' },
  { key: 'SICK_LEAVE',    label: 'Sick Leave',   short: 'SL',  colorClass: 'bg-violet-500/10 text-violet-600 border-violet-500/30' },
  { key: 'WEEKLY_OFF',    label: 'Weekly Off',   short: 'WO',  colorClass: 'bg-slate-500/10 text-slate-500 border-slate-400/30' },
  { key: 'HOLIDAY',       label: 'Holiday',      short: 'H',   colorClass: 'bg-cyan-500/10 text-cyan-600 border-cyan-500/30' },
  { key: 'REMOTE',        label: 'Remote',       short: 'RM',  colorClass: 'bg-indigo-500/10 text-indigo-600 border-indigo-500/30' },
  { key: 'WORK_FROM_HOME',label: 'WFH',          short: 'WFH', colorClass: 'bg-purple-500/10 text-purple-600 border-purple-500/30' },
  { key: 'LATE',          label: 'Late',         short: 'L',   colorClass: 'bg-orange-500/10 text-orange-600 border-orange-500/30' },
  { key: 'OVERTIME',      label: 'Overtime',     short: 'OT',  colorClass: 'bg-teal-500/10 text-teal-600 border-teal-500/30' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────

function todayDate() {
  const p = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date());
  const v = Object.fromEntries(p.map((x) => [x.type, x.value]));
  return `${v.year}-${v.month}-${v.day}`;
}

function getDaysInMonth(year: number, month: number): string[] {
  const days: string[] = [];
  const d = new Date(year, month - 1, 1);
  while (d.getMonth() === month - 1) {
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    days.push(`${d.getFullYear()}-${mm}-${dd}`);
    d.setDate(d.getDate() + 1);
  }
  return days.reverse();
}

function formatDay(dateStr: string) {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });
}

function fmt(v: string | number | null | undefined) {
  return Number(v ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

function fmtMoney(v: string | number | null | undefined) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(v ?? 0));
}

function getStatusInfo(status?: AttendanceStatus | null) {
  return STATUS_OPTS.find((s) => s.key === status) ?? null;
}

async function readJson(res: Response) {
  const p = await res.json().catch(() => null);
  if (!res.ok || p?.success === false) throw new Error(p?.error?.message ?? 'Request failed');
  return p?.data ?? p;
}

// ─── Component ───────────────────────────────────────────────────────────────

export default function StaffPayrollPage() {
  // ── Main data
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [todayMap, setTodayMap] = useState<Map<string, AttendanceRecord>>(new Map());
  const [lastMonthPayMap, setLastMonthPayMap] = useState<Map<string, Payroll>>(new Map());
  const [banks, setBanks] = useState<BankAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [staffSearch, setStaffSearch] = useState('');

  // ── Selection & Detail view state
  const [selectedEmp, setSelectedEmp] = useState<Employee | null>(null);
  const [detailTab, setDetailTab] = useState<'attendance' | 'payroll' | 'transactions' | 'details'>('attendance');
  const [detailYear, setDetailYear] = useState(new Date().getFullYear());
  const [detailMonth, setDetailMonth] = useState(new Date().getMonth() + 1);
  const [monthAttMap, setMonthAttMap] = useState<Map<string, AttendanceRecord>>(new Map());
  const [empPayrolls, setEmpPayrolls] = useState<Payroll[]>([]);
  const [empTransactions, setEmpTransactions] = useState<BankTransaction[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [generatingSalary, setGeneratingSalary] = useState(false);
  const [payingPayroll, setPayingPayroll] = useState(false);
  const [selectedPayBank, setSelectedPayBank] = useState('');
  const [showPayModal, setShowPayModal] = useState(false);

  // ── Marking & Popup Menu
  const [marking, setMarking] = useState<string | null>(null);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  // ── Add Staff modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [addStep, setAddStep] = useState<1 | 2>(1);
  const [formDepts, setFormDepts] = useState<Department[]>([]);
  const [formRoles, setFormRoles] = useState<RoleOption[]>([]);
  const [formDesigs, setFormDesigs] = useState<{ id: string; title: string }[]>([]);
  const [saving, setSaving] = useState(false);

  // Add staff form fields - Step 1
  const [fName, setFName] = useState('');
  const [fEmail, setFEmail] = useState('');
  const [fPhone, setFPhone] = useState('');
  const [fEmpCode, setFEmpCode] = useState('');
  const [fDeptId, setFDeptId] = useState('');
  const [fDesigId, setFDesigId] = useState('');
  const [fRoleId, setFRoleId] = useState('');
  const [fSalaryBasis, setFSalaryBasis] = useState<'MONTHLY' | 'DAILY' | 'HOURLY'>('MONTHLY');
  const [fSalary, setFSalary] = useState(0);
  const [fDailyHours, setFDailyHours] = useState(8);
  const [fJoiningDate, setFJoiningDate] = useState(todayDate());
  const [fStatus, setFStatus] = useState('ACTIVE');

  // Add staff form fields - Step 2
  const [fCountry, setFCountry] = useState('India');
  const [fState, setFState] = useState('');
  const [fCity, setFCity] = useState('');
  const [fAddress, setFAddress] = useState('');
  const [fBankName, setFBankName] = useState('');
  const [fAccNum, setFAccNum] = useState('');
  const [fIfsc, setFIfsc] = useState('');
  const [fUpi, setFUpi] = useState('');
  const [fPassword, setFPassword] = useState('');

  // ── Close menu on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // ── Load initial data
  const loadInitial = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const now = new Date();
      const prevMonth = now.getMonth() === 0 ? 12 : now.getMonth();
      const prevYear = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
      const today = todayDate();

      const [empData, attData, prevPayData, bankData] = await Promise.all([
        fetch('/api/hr/employees', { cache: 'no-store' }).then(readJson),
        fetch(`/api/hr/attendance?startDate=${today}&endDate=${today}`, { cache: 'no-store' }).then(readJson),
        fetch(`/api/hr/payroll?month=${prevMonth}&year=${prevYear}`, { cache: 'no-store' }).then(readJson),
        fetch('/api/hr/banks', { cache: 'no-store' }).then(readJson),
      ]);

      const empList: Employee[] = Array.isArray(empData) ? empData : [];
      setEmployees(empList);

      const tm = new Map<string, AttendanceRecord>();
      (Array.isArray(attData) ? attData : []).forEach((r: AttendanceRecord) => tm.set(r.employeeId, r));
      setTodayMap(tm);

      const pm = new Map<string, Payroll>();
      (Array.isArray(prevPayData) ? prevPayData : []).forEach((p: Payroll) => pm.set(p.employeeId, p));
      setLastMonthPayMap(pm);

      const bankList: BankAccount[] = Array.isArray(bankData?.banks) ? bankData.banks : [];
      setBanks(bankList);
      if (bankList.length > 0) setSelectedPayBank(bankList[0].id);

      // Auto-select first employee if none selected
      if (empList.length > 0 && !selectedEmp) {
        selectEmployee(empList[0]);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load HR data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadInitial(); }, [loadInitial]);

  // ── Load month attendance for detail view
  const loadMonthAtt = useCallback(async (empId: string, year: number, month: number) => {
    const start = `${year}-${String(month).padStart(2, '0')}-01`;
    const lastDay = new Date(year, month, 0).getDate();
    const end = `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
    try {
      const data = await fetch(`/api/hr/attendance?employeeId=${empId}&startDate=${start}&endDate=${end}`, { cache: 'no-store' }).then(readJson);
      const m = new Map<string, AttendanceRecord>();
      (Array.isArray(data) ? data : []).forEach((r: AttendanceRecord) => {
        const dateKey = r.date.slice(0, 10);
        m.set(dateKey, r);
      });
      setMonthAttMap(m);
    } catch { /* fail silently */ }
  }, []);

  // ── Load payrolls for employee
  const loadEmpPayrolls = useCallback(async (empId: string, year: number, month: number) => {
    try {
      const data = await fetch(`/api/hr/payroll?month=${month}&year=${year}`, { cache: 'no-store' }).then(readJson);
      const arr: Payroll[] = Array.isArray(data) ? data : [];
      setEmpPayrolls(arr.filter((p) => p.employeeId === empId));
    } catch { setEmpPayrolls([]); }
  }, []);

  // ── Load transactions for employee
  const loadEmpTransactions = useCallback(async (empId: string) => {
    try {
      const data = await fetch('/api/hr/transactions', { cache: 'no-store' }).then(readJson);
      const arr: BankTransaction[] = Array.isArray(data) ? data : [];
      setEmpTransactions(arr.filter((t) => t.employeeId === empId));
    } catch { setEmpTransactions([]); }
  }, []);

  // ── Select an employee
  const selectEmployee = async (emp: Employee) => {
    setSelectedEmp(emp);
    setDetailTab('attendance');
    setDetailLoading(true);
    const now = new Date();
    setDetailYear(now.getFullYear());
    setDetailMonth(now.getMonth() + 1);
    await Promise.all([
      loadMonthAtt(emp.id, now.getFullYear(), now.getMonth() + 1),
      loadEmpPayrolls(emp.id, now.getFullYear(), now.getMonth() + 1),
      loadEmpTransactions(emp.id),
    ]);
    setDetailLoading(false);
  };

  // ── Mark attendance
  const markAtt = async (empId: string, date: string, status: AttendanceStatus) => {
    const key = `${empId}-${date}`;
    setMarking(key);
    try {
      await fetch('/api/hr/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ employeeId: empId, date, status }),
      }).then(readJson);

      // Update monthAttMap for detail view
      setMonthAttMap((prev) => {
        const next = new Map(prev);
        const existing = next.get(date);
        next.set(date, { id: existing?.id ?? `att-${Date.now()}`, employeeId: empId, date, status });
        return next;
      });

      showSuccess('Attendance marked');
    } catch (err: any) {
      setError(err.message || 'Failed to mark attendance');
    } finally {
      setMarking(null);
      setOpenMenu(null);
    }
  };

  // ── Month navigation in detail view
  const changeDetailMonth = async (dir: 1 | -1) => {
    let m = detailMonth + dir;
    let y = detailYear;
    if (m > 12) { m = 1; y++; }
    if (m < 1) { m = 12; y--; }
    setDetailMonth(m);
    setDetailYear(y);
    if (selectedEmp) {
      await Promise.all([
        loadMonthAtt(selectedEmp.id, y, m),
        loadEmpPayrolls(selectedEmp.id, y, m),
      ]);
    }
  };

  // ── Generate payroll
  const generatePayroll = async () => {
    if (!selectedEmp) return;
    setGeneratingSalary(true);
    try {
      await fetch('/api/hr/payroll/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ employeeId: selectedEmp.id, month: detailMonth, year: detailYear }),
      }).then(readJson);
      await loadEmpPayrolls(selectedEmp.id, detailYear, detailMonth);
      showSuccess('Payroll generated successfully');
    } catch (err: any) {
      setError(err.message || 'Failed to generate payroll');
    } finally {
      setGeneratingSalary(false);
    }
  };

  // ── Pay payroll
  const payPayroll = async (payrollId: string) => {
    if (!selectedPayBank) { setError('Please select a bank account'); return; }
    setPayingPayroll(true);
    try {
      await fetch(`/api/hr/payroll/${payrollId}/pay`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bankAccountId: selectedPayBank }),
      }).then(readJson);
      if (selectedEmp) await loadEmpPayrolls(selectedEmp.id, detailYear, detailMonth);
      setShowPayModal(false);
      showSuccess('Salary paid successfully');
    } catch (err: any) {
      setError(err.message || 'Failed to process payment');
    } finally {
      setPayingPayroll(false);
    }
  };

  // ── Load form data
  const loadFormData = async () => {
    const [deptData, roleData] = await Promise.all([
      fetch('/api/hr/departments', { cache: 'no-store' }).then(readJson).catch(() => []),
      fetch('/api/hr/roles', { cache: 'no-store' }).then(readJson).catch(() => []),
    ]);
    const depts: Department[] = Array.isArray(deptData) ? deptData : [];
    setFormDepts(depts);
    setFormRoles(Array.isArray(roleData) ? roleData : []);
    if (depts.length > 0) {
      setFDeptId(depts[0].id);
      setFormDesigs(depts[0].designations ?? []);
    }
  };

  // ── Open Add Staff modal
  const openAddModal = async () => {
    setAddStep(1);
    setFName(''); setFEmail(''); setFPhone(''); setFEmpCode('');
    setFDeptId(''); setFDesigId(''); setFRoleId('');
    setFSalaryBasis('MONTHLY'); setFSalary(0); setFDailyHours(8);
    setFJoiningDate(todayDate()); setFStatus('ACTIVE');
    setFCountry('India'); setFState(''); setFCity(''); setFAddress('');
    setFBankName(''); setFAccNum(''); setFIfsc(''); setFUpi(''); setFPassword('');

    const maxSeq = employees.reduce((max, e) => {
      const m = /^EMP-(\d+)$/i.exec(e.employeeCode ?? '');
      return m ? Math.max(max, Number(m[1])) : max;
    }, 0);
    setFEmpCode(`EMP-${String(maxSeq + 1).padStart(3, '0')}`);
    await loadFormData();
    setShowAddModal(true);
  };

  // ── Save new employee
  const saveEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await fetch('/api/hr/employees', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employeeCode: fEmpCode || undefined,
          name: fName, email: fEmail, phone: fPhone || undefined,
          departmentId: fDeptId || undefined,
          designationId: fDesigId || undefined,
          roleId: fRoleId || undefined,
          salaryBasis: fSalaryBasis, salary: fSalary,
          dailyWorkHours: fDailyHours,
          joiningDate: fJoiningDate, status: fStatus,
          country: fCountry || undefined, state: fState || undefined,
          city: fCity || undefined, address: fAddress || undefined,
          bankName: fBankName || undefined, accountNumber: fAccNum || undefined,
          ifscCode: fIfsc || undefined, upiId: fUpi || undefined,
          password: fPassword || undefined,
        }),
      }).then(readJson);
      setShowAddModal(false);
      showSuccess(`Employee ${fName} added successfully`);
      await loadInitial();
    } catch (err: any) {
      setError(err.message || 'Failed to add employee');
    } finally {
      setSaving(false);
    }
  };

  const showSuccess = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(''), 3500);
  };

  const filteredEmployees = useMemo(() => {
    if (!staffSearch.trim()) return employees;
    const q = staffSearch.toLowerCase();
    return employees.filter((e) =>
      e.name.toLowerCase().includes(q) ||
      e.employeeCode.toLowerCase().includes(q) ||
      (e.phone && e.phone.includes(q))
    );
  }, [employees, staffSearch]);

  const monthAttList = useMemo(() => Array.from(monthAttMap.values()), [monthAttMap]);

  const monthStats = useMemo(() => {
    return {
      present: monthAttList.filter((r) => r.status === 'PRESENT' || r.status === 'REMOTE' || r.status === 'WORK_FROM_HOME' || r.status === 'LATE' || r.status === 'OVERTIME').length,
      absent: monthAttList.filter((r) => r.status === 'ABSENT').length,
      halfDay: monthAttList.filter((r) => r.status === 'HALF_DAY').length,
      paidLeave: monthAttList.filter((r) => r.status === 'PAID_LEAVE').length,
      weeklyOff: monthAttList.filter((r) => r.status === 'WEEKLY_OFF' || r.status === 'HOLIDAY').length,
    };
  }, [monthAttList]);

  const calendarDays = useMemo(() => getDaysInMonth(detailYear, detailMonth), [detailYear, detailMonth]);
  const currentPayroll = empPayrolls.find((p) => p.month === detailMonth && p.year === detailYear);

  const printSalarySlip = () => {
    if (!selectedEmp || !currentPayroll) {
      setError('Generate payroll for this month first to download salary slip');
      return;
    }
    const win = window.open('', '_blank', 'width=800,height=600');
    if (!win) return;
    win.document.write(`
      <html><head><title>Salary Slip - ${selectedEmp.name}</title>
      <style>body{font-family:sans-serif;padding:32px;max-width:700px;margin:auto}
      h2{color:#0f4c81;border-bottom:2px solid #0f4c81;padding-bottom:8px}
      .row{display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid #eee}
      .label{color:#555;font-size:13px}.value{font-weight:700;font-size:13px}
      .total{font-size:16px;font-weight:900;color:#0f4c81}
      </style></head><body>
      <h2>BuildFlow ERP — Salary Slip</h2>
      <div class="row"><span class="label">Employee</span><span class="value">${selectedEmp.name} (${selectedEmp.employeeCode})</span></div>
      <div class="row"><span class="label">Department</span><span class="value">${selectedEmp.department?.name ?? '—'}</span></div>
      <div class="row"><span class="label">Designation</span><span class="value">${selectedEmp.designation?.title ?? '—'}</span></div>
      <div class="row"><span class="label">Month</span><span class="value">${MONTH_NAMES[currentPayroll.month - 1]} ${currentPayroll.year}</span></div>
      <div class="row"><span class="label">Present Days</span><span class="value">${currentPayroll.presentDays ?? 0}</span></div>
      <div class="row"><span class="label">Absent Days</span><span class="value">${currentPayroll.absentDays ?? 0}</span></div>
      <div class="row"><span class="label">Basic Salary</span><span class="value">₹${fmt(currentPayroll.basicSalary)}</span></div>
      <div class="row"><span class="label">Allowances</span><span class="value">₹${fmt(currentPayroll.allowances)}</span></div>
      <div class="row"><span class="label">Deductions</span><span class="value">₹${fmt(currentPayroll.deductions)}</span></div>
      <div class="row"><span class="label">Advance Deducted</span><span class="value">₹${fmt(currentPayroll.advanceDeducted)}</span></div>
      <div class="row"><span class="label">Overtime</span><span class="value">₹${fmt(currentPayroll.overtimeAmount)}</span></div>
      <div class="row"><span class="label total">Net Salary</span><span class="value total">₹${fmt(currentPayroll.netSalary)}</span></div>
      <div class="row"><span class="label">Status</span><span class="value">${currentPayroll.status}</span></div>
      <p style="margin-top:32px;color:#aaa;font-size:11px">Generated by BuildFlow ERP · ${new Date().toLocaleString('en-IN')}</p>
      <script>window.print();</script></body></html>`);
    win.document.close();
  };

  const StatusBadge = ({ status }: { status?: AttendanceStatus | null }) => {
    const info = getStatusInfo(status);
    if (!info) return null;
    return (
      <span className={cn('px-2 py-0.5 rounded text-[10px] font-black border', info.colorClass)}>
        {info.short}
      </span>
    );
  };

  const MenuDropdown = ({ date, empId, onClose }: { date: string; empId: string; onClose: () => void }) => (
    <div
      ref={menuRef}
      className="absolute right-0 top-8 z-50 w-44 bg-card border border-border rounded-xl shadow-xl py-1 animate-in fade-in zoom-in-95 duration-100"
    >
      {STATUS_OPTS.map((opt) => (
        <button
          key={opt.key}
          onClick={() => { markAtt(empId, date, opt.key); onClose(); }}
          className="w-full text-left px-3 py-1.5 text-xs font-semibold hover:bg-muted flex items-center gap-2 cursor-pointer"
        >
          <span className={cn('px-1.5 py-0.5 rounded text-[10px] font-black border', opt.colorClass)}>{opt.short}</span>
          {opt.label}
        </button>
      ))}
    </div>
  );

  return (
    <div className="space-y-4 text-left animate-in fade-in duration-200">
      <HrSubmoduleNav />

      {/* Banner messages */}
      {error && (
        <div className="flex items-center gap-2 p-3 rounded-xl border border-rose-500/20 bg-rose-500/10 text-rose-600 text-xs font-semibold">
          <AlertCircle className="w-4 h-4 shrink-0" />{error}
          <button onClick={() => setError('')} className="ml-auto cursor-pointer"><X className="w-3.5 h-3.5" /></button>
        </div>
      )}
      {successMsg && (
        <div className="p-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-700 text-xs font-semibold">✓ {successMsg}</div>
      )}

      {/* Main Split Grid (Sidebar 3 cols, Detail 9 cols) matching Screenshot */}
      <div className="grid grid-cols-12 border border-border rounded-2xl bg-card overflow-hidden shadow-sm min-h-[600px]">
        {/* LEFT COLUMN: Staff List */}
        <div className="col-span-12 md:col-span-4 lg:col-span-3 border-r border-border flex flex-col bg-muted/20">
          <div className="p-4 border-b border-border flex items-center justify-between gap-2">
            <h3 className="text-base font-extrabold text-foreground">Staff</h3>
            <div className="flex items-center gap-1">
              <button onClick={loadInitial} disabled={loading} className="p-1.5 rounded-lg border border-border bg-card hover:bg-muted cursor-pointer">
                <RefreshCw className={cn('w-3.5 h-3.5', loading && 'animate-spin')} />
              </button>
              <button
                onClick={openAddModal}
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold rounded-lg bg-teal-700 text-white hover:bg-teal-800 transition-all shadow-xs cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>
          </div>

          {/* Search Bar */}
          <div className="p-2.5 border-b border-border bg-background/50">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-2.5" />
              <input
                type="text"
                placeholder="Search staff..."
                value={staffSearch}
                onChange={(e) => setStaffSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-input bg-background focus:outline-none focus:ring-1 focus:ring-teal-500"
              />
            </div>
          </div>

          {/* Employee List */}
          <div className="flex-1 overflow-y-auto divide-y divide-border/60">
            {loading ? (
              <div className="p-8 text-center text-muted-foreground">
                <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2" />
                <span className="text-xs">Loading staff...</span>
              </div>
            ) : filteredEmployees.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground text-xs italic">
                No staff found.
              </div>
            ) : (
              filteredEmployees.map((emp) => {
                const isSelected = selectedEmp?.id === emp.id;
                const advBal = Number(emp.advanceBalance ?? 0);
                return (
                  <div
                    key={emp.id}
                    onClick={() => selectEmployee(emp)}
                    className={cn(
                      'p-3.5 cursor-pointer transition-colors flex items-center justify-between border-l-4',
                      isSelected
                        ? 'bg-teal-500/15 border-teal-700 font-extrabold'
                        : 'border-transparent hover:bg-muted/40'
                    )}
                  >
                    <div>
                      <div className={cn('text-xs font-bold', isSelected ? 'text-teal-900 font-extrabold' : 'text-foreground')}>
                        {emp.name}
                      </div>
                      <div className="text-[10px] text-muted-foreground mt-0.5 flex items-center gap-1 font-semibold">
                        <span className="text-emerald-600 font-bold">↓</span> ₹{fmt(advBal)}
                      </div>
                    </div>
                    {isSelected && (
                      <span className="w-2 h-2 rounded-full bg-teal-600"></span>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Employee Detail & Attendance Panel */}
        <div className="col-span-12 md:col-span-8 lg:col-span-9 flex flex-col bg-card">
          {!selectedEmp ? (
            <div className="flex flex-col items-center justify-center h-full py-24 text-center text-muted-foreground space-y-3">
              <Users className="w-10 h-10 text-muted-foreground/60" />
              <p className="text-sm font-bold text-foreground">Select a staff member from the left panel</p>
            </div>
          ) : (
            <div className="flex flex-col h-full">
              {/* Detail Header Bar */}
              <div className="p-4 border-b border-border flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setSelectedEmp(null)}
                    className="p-1 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer"
                    title="Back"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <h3 className="text-base font-extrabold text-foreground">{selectedEmp.name}</h3>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={printSalarySlip}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold border border-border bg-card hover:bg-muted rounded-lg transition-all cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> Download Salary Slip
                  </button>
                  <button
                    onClick={() => setShowPayModal(true)}
                    className="flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold bg-teal-700 text-white hover:bg-teal-800 rounded-lg transition-all shadow-xs cursor-pointer"
                  >
                    <CreditCard className="w-3.5 h-3.5" /> Make Payment <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Detail Navigation Tabs */}
              <div className="flex border-b border-border px-4 bg-muted/10">
                {(['attendance', 'payroll', 'transactions', 'details'] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setDetailTab(tab)}
                    className={cn(
                      'px-5 py-3 text-xs font-bold border-b-2 transition-all capitalize cursor-pointer',
                      detailTab === tab
                        ? 'border-teal-700 text-teal-800 font-extrabold bg-teal-500/5'
                        : 'border-transparent text-muted-foreground hover:text-foreground'
                    )}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              {/* Detail Content Body */}
              <div className="p-5 flex-1 overflow-y-auto space-y-5">
                {detailLoading ? (
                  <div className="flex items-center justify-center py-16 text-muted-foreground">
                    <Loader2 className="w-6 h-6 animate-spin mr-2" /><span className="text-sm font-semibold">Loading details...</span>
                  </div>
                ) : (
                  <>
                    {/* TAB 1: ATTENDANCE */}
                    {detailTab === 'attendance' && (
                      <div className="space-y-4">
                        {/* Month Navigator Header */}
                        <div className="flex items-center justify-between flex-wrap gap-3">
                          <h4 className="text-base font-black text-foreground">
                            {MONTH_NAMES[detailMonth - 1]} {detailYear}
                          </h4>
                          <div className="flex items-center gap-2">
                            <button onClick={() => changeDetailMonth(-1)} className="p-1.5 rounded-lg border border-border hover:bg-muted cursor-pointer">
                              <ChevronLeft className="w-4 h-4" />
                            </button>
                            <div className="flex items-center gap-1.5 px-3 py-1 rounded-lg border border-border bg-card text-xs font-bold">
                              <span>{MONTH_NAMES[detailMonth - 1]}, {detailYear}</span>
                              <Calendar className="w-3.5 h-3.5 text-muted-foreground ml-1" />
                            </div>
                            <button onClick={() => changeDetailMonth(1)} className="p-1.5 rounded-lg border border-border hover:bg-muted cursor-pointer">
                              <ChevronRight className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {/* 5-Box Stats Bar matching Screenshot */}
                        <div className="grid grid-cols-5 border border-border rounded-xl overflow-hidden text-xs bg-card">
                          {[
                            { label: 'Present (P)', val: monthStats.present, color: 'text-emerald-600' },
                            { label: 'Absent (A)', val: monthStats.absent, color: 'text-rose-600' },
                            { label: 'Half day (HD)', val: monthStats.halfDay, color: 'text-amber-600' },
                            { label: 'Paid Leave (PL)', val: monthStats.paidLeave, color: 'text-blue-600' },
                            { label: 'Weekly off (WO)', val: monthStats.weeklyOff, color: 'text-slate-500' },
                          ].map(({ label, val, color }, i, arr) => (
                            <div key={label} className={cn('p-3.5 text-center', i < arr.length - 1 && 'border-r border-border')}>
                              <div className="text-[10px] text-muted-foreground font-semibold mb-1">{label}</div>
                              <div className={cn('text-xl font-black', color)}>{val}</div>
                            </div>
                          ))}
                        </div>

                        {/* Day-by-Day Table matching Screenshot */}
                        <div className="border border-border rounded-xl overflow-hidden bg-card">
                          <table className="w-full text-xs">
                            <thead className="bg-muted/50 border-b border-border text-muted-foreground font-bold uppercase text-[10px]">
                              <tr>
                                <th className="p-3.5 text-left">Date</th>
                                <th className="p-3.5 text-center">Attendance</th>
                                <th className="p-3.5 text-right">Menu</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                              {calendarDays.map((dateStr) => {
                                const record = monthAttMap.get(dateStr);
                                const curStatus = record?.status;
                                const menuId = `menu-${dateStr}`;
                                const dayKey = `${selectedEmp.id}-${dateStr}`;
                                const isMarking = marking === dayKey;

                                return (
                                  <tr key={dateStr} className="hover:bg-muted/30 transition-colors">
                                    <td className="p-3.5 font-semibold text-foreground">{formatDay(dateStr)}</td>
                                    <td className="p-3.5 text-center">
                                      <div className="flex items-center justify-center gap-2">
                                        {curStatus && <StatusBadge status={curStatus} />}
                                        <button
                                          onClick={() => markAtt(selectedEmp.id, dateStr, 'PRESENT')}
                                          disabled={!!marking}
                                          className={cn(
                                            'w-7 h-7 rounded-md text-xs font-black border transition-all cursor-pointer',
                                            curStatus === 'PRESENT'
                                              ? 'bg-emerald-600 text-white border-emerald-700'
                                              : 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30 hover:bg-emerald-600 hover:text-white'
                                          )}
                                        >
                                          {isMarking ? <Loader2 className="w-3 h-3 animate-spin mx-auto" /> : 'P'}
                                        </button>
                                        <button
                                          onClick={() => markAtt(selectedEmp.id, dateStr, 'ABSENT')}
                                          disabled={!!marking}
                                          className={cn(
                                            'w-7 h-7 rounded-md text-xs font-black border transition-all cursor-pointer',
                                            curStatus === 'ABSENT'
                                              ? 'bg-rose-600 text-white border-rose-700'
                                              : 'bg-rose-500/10 text-rose-600 border-rose-500/30 hover:bg-rose-600 hover:text-white'
                                          )}
                                        >
                                          A
                                        </button>
                                      </div>
                                    </td>
                                    <td className="p-3.5 text-right">
                                      <div className="relative inline-block">
                                        <button
                                          onClick={() => setOpenMenu(openMenu === menuId ? null : menuId)}
                                          className="w-7 h-7 rounded-md border border-border bg-card hover:bg-muted text-muted-foreground inline-flex items-center justify-center cursor-pointer"
                                        >
                                          <MoreVertical className="w-3.5 h-3.5" />
                                        </button>
                                        {openMenu === menuId && (
                                          <MenuDropdown date={dateStr} empId={selectedEmp.id} onClose={() => setOpenMenu(null)} />
                                        )}
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                    {/* TAB 2: PAYROLL */}
                    {detailTab === 'payroll' && (
                      <div className="space-y-4">
                        <div className="flex items-center justify-between flex-wrap gap-3">
                          <h4 className="text-base font-extrabold text-foreground">
                            Payroll — {MONTH_NAMES[detailMonth - 1]} {detailYear}
                          </h4>
                          <div className="flex items-center gap-2">
                            <button onClick={() => changeDetailMonth(-1)} className="p-1.5 rounded-lg border border-border hover:bg-muted cursor-pointer">
                              <ChevronLeft className="w-4 h-4" />
                            </button>
                            <span className="text-xs font-bold text-muted-foreground">{MONTH_NAMES[detailMonth - 1]} {detailYear}</span>
                            <button onClick={() => changeDetailMonth(1)} className="p-1.5 rounded-lg border border-border hover:bg-muted cursor-pointer">
                              <ChevronRight className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {!currentPayroll ? (
                          <div className="flex flex-col items-center justify-center py-12 border border-dashed border-border rounded-xl text-center space-y-3">
                            <Banknote className="w-8 h-8 text-muted-foreground" />
                            <p className="text-sm font-bold text-foreground">No payroll generated yet</p>
                            <p className="text-xs text-muted-foreground">Generate payroll for {MONTH_NAMES[detailMonth - 1]} {detailYear}</p>
                            <button
                              onClick={generatePayroll}
                              disabled={generatingSalary}
                              className="px-5 py-2 rounded-lg bg-teal-700 text-white text-xs font-bold hover:bg-teal-800 disabled:opacity-60 flex items-center gap-2 cursor-pointer"
                            >
                              {generatingSalary && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                              Generate Payroll
                            </button>
                          </div>
                        ) : (
                          <div className="space-y-4">
                            <div className="p-6 rounded-2xl border border-border bg-card shadow-sm space-y-4">
                              <div className="flex items-center justify-between">
                                <div>
                                  <span className="text-xs text-muted-foreground">Status</span>
                                  <div className={cn(
                                    'mt-1 text-xs font-black px-3 py-1 rounded-full border w-fit',
                                    currentPayroll.status === 'PAID' ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
                                      : currentPayroll.status === 'APPROVED' ? 'bg-blue-500/10 text-blue-600 border-blue-500/20'
                                      : 'bg-amber-500/10 text-amber-600 border-amber-500/20'
                                  )}>
                                    {currentPayroll.status}
                                  </div>
                                </div>
                                {currentPayroll.status !== 'PAID' && (
                                  <button
                                    onClick={() => setShowPayModal(true)}
                                    className="px-4 py-2 rounded-lg bg-teal-700 text-white text-xs font-bold hover:bg-teal-800 flex items-center gap-1.5 cursor-pointer"
                                  >
                                    <CreditCard className="w-3.5 h-3.5" /> Pay Salary
                                  </button>
                                )}
                              </div>

                              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-2 border-t border-border">
                                {[
                                  { label: 'Present Days', val: currentPayroll.presentDays ?? 0 },
                                  { label: 'Absent Days', val: currentPayroll.absentDays ?? 0 },
                                  { label: 'Half Days', val: currentPayroll.halfDays ?? 0 },
                                  { label: 'Basic Salary', val: `₹${fmt(currentPayroll.basicSalary)}` },
                                  { label: 'Allowances', val: `₹${fmt(currentPayroll.allowances)}` },
                                  { label: 'Deductions', val: `₹${fmt(currentPayroll.deductions)}` },
                                  { label: 'Overtime', val: `₹${fmt(currentPayroll.overtimeAmount)}` },
                                  { label: 'Advance Deducted', val: `₹${fmt(currentPayroll.advanceDeducted)}` },
                                  { label: 'Net Salary', val: `₹${fmt(currentPayroll.netSalary)}`, highlight: true },
                                ].map(({ label, val, highlight }) => (
                                  <div key={label} className="space-y-0.5">
                                    <span className="text-[10px] font-bold text-muted-foreground uppercase">{label}</span>
                                    <div className={cn('text-sm font-black', highlight ? 'text-teal-700' : 'text-foreground')}>{val}</div>
                                  </div>
                                ))}
                              </div>

                              {currentPayroll.paidAt && (
                                <div className="pt-2 border-t border-border text-xs text-muted-foreground">
                                  Paid on: <strong>{new Date(currentPayroll.paidAt).toLocaleDateString('en-IN')}</strong>
                                </div>
                              )}
                            </div>

                            <button
                              onClick={generatePayroll}
                              disabled={generatingSalary}
                              className="text-xs font-bold text-muted-foreground hover:text-foreground flex items-center gap-1 cursor-pointer"
                            >
                              <RefreshCw className="w-3.5 h-3.5" /> Recalculate Payroll
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* TAB 3: TRANSACTIONS */}
                    {detailTab === 'transactions' && (
                      <div className="space-y-3">
                        <h4 className="text-base font-extrabold text-foreground">Transaction History</h4>
                        {empTransactions.length === 0 ? (
                          <div className="py-12 text-center border border-dashed border-border rounded-xl text-xs text-muted-foreground italic">
                            No transactions found for this employee.
                          </div>
                        ) : (
                          <div className="border border-border rounded-xl overflow-hidden bg-card">
                            <table className="w-full text-xs">
                              <thead className="bg-muted/50 border-b border-border">
                                <tr>
                                  <th className="p-3.5 text-left font-bold uppercase text-muted-foreground">Date</th>
                                  <th className="p-3.5 text-left font-bold uppercase text-muted-foreground">Details</th>
                                  <th className="p-3.5 text-right font-bold uppercase text-muted-foreground">In</th>
                                  <th className="p-3.5 text-right font-bold uppercase text-muted-foreground">Out</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-border">
                                {empTransactions.map((tx) => (
                                  <tr key={tx.id} className="hover:bg-muted/30">
                                    <td className="p-3.5 font-semibold text-foreground whitespace-nowrap">
                                      {new Date(tx.transactionDate).toLocaleDateString('en-IN')}
                                    </td>
                                    <td className="p-3.5">
                                      <div className="font-semibold text-foreground">{tx.details}</div>
                                      {tx.category && <div className="text-muted-foreground text-[10px]">{tx.category}</div>}
                                    </td>
                                    <td className="p-3.5 text-right font-black text-emerald-600">
                                      {tx.type === 'IN' ? `₹${fmt(tx.amount)}` : '—'}
                                    </td>
                                    <td className="p-3.5 text-right font-black text-rose-600">
                                      {tx.type === 'OUT' ? `₹${fmt(tx.amount)}` : '—'}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    )}

                    {/* TAB 4: DETAILS */}
                    {detailTab === 'details' && (
                      <div className="grid gap-4 sm:grid-cols-2">
                        {[
                          { icon: User, label: 'Employee Code', val: selectedEmp.employeeCode },
                          { icon: Mail, label: 'Email', val: selectedEmp.email },
                          { icon: Phone, label: 'Phone', val: selectedEmp.phone ?? '—' },
                          { icon: Building, label: 'Department', val: selectedEmp.department?.name ?? '—' },
                          { icon: Briefcase, label: 'Designation', val: selectedEmp.designation?.title ?? '—' },
                          { icon: ShieldCheck, label: 'Role', val: selectedEmp.role?.name ?? '—' },
                          { icon: Calendar, label: 'Joining Date', val: selectedEmp.joiningDate ? new Date(selectedEmp.joiningDate).toLocaleDateString('en-IN') : '—' },
                          { icon: Banknote, label: 'Salary', val: `${fmtMoney(selectedEmp.salary)} / ${selectedEmp.salaryBasis?.toLowerCase() ?? 'month'}` },
                          { icon: MapPin, label: 'Address', val: [selectedEmp.address, selectedEmp.city, selectedEmp.state, selectedEmp.country].filter(Boolean).join(', ') || '—' },
                          { icon: CreditCard, label: 'Bank', val: selectedEmp.bankName ? `${selectedEmp.bankName} · ${selectedEmp.accountNumber}` : '—' },
                        ].map(({ icon: Icon, label, val }) => (
                          <div key={label} className="p-4 rounded-xl border border-border bg-card flex items-start gap-3">
                            <Icon className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
                            <div>
                              <div className="text-[10px] font-bold text-muted-foreground uppercase">{label}</div>
                              <div className="text-sm font-semibold text-foreground mt-0.5">{val}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* MAKE PAYMENT MODAL */}
      {showPayModal && selectedEmp && currentPayroll && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-card border border-border rounded-2xl p-6 space-y-5 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-sm font-extrabold text-foreground">Pay Salary — {selectedEmp.name}</h3>
              <button onClick={() => setShowPayModal(false)} className="text-muted-foreground hover:text-foreground cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-3 text-xs">
              <div className="flex justify-between p-3 bg-muted/40 rounded-lg">
                <span className="text-muted-foreground font-semibold">Net Salary</span>
                <span className="font-black text-foreground">₹{fmt(currentPayroll.netSalary)}</span>
              </div>
              <div>
                <label className="text-xs font-bold text-foreground block mb-1">Bank Account</label>
                <select value={selectedPayBank} onChange={(e) => setSelectedPayBank(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:outline-none">
                  {banks.length === 0 && <option value="">No bank accounts — create one in Banks &amp; Advances</option>}
                  {banks.map((b) => <option key={b.id} value={b.id}>{b.accountName} (₹{fmt(b.balance)})</option>)}
                </select>
              </div>
            </div>
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
              <button onClick={() => setShowPayModal(false)} className="px-4 py-2 rounded-lg border border-input text-xs font-bold hover:bg-muted cursor-pointer">Cancel</button>
              <button onClick={() => payPayroll(currentPayroll.id)} disabled={payingPayroll || !selectedPayBank}
                className="px-5 py-2 rounded-lg bg-teal-700 text-white text-xs font-bold hover:bg-teal-800 disabled:opacity-60 flex items-center gap-2 cursor-pointer">
                {payingPayroll && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Confirm Payment
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADD STAFF MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-xl bg-card border border-border rounded-2xl shadow-2xl animate-in zoom-in-95 duration-200 flex flex-col max-h-[92vh]">
            <div className="flex items-center justify-between p-5 border-b border-border shrink-0">
              <div>
                <h3 className="text-sm font-extrabold text-foreground">Add New Staff Member</h3>
                <div className="flex gap-3 mt-2">
                  {[1, 2].map((step) => (
                    <div key={step} className="flex items-center gap-1">
                      <div className={cn('w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black border',
                        addStep === step ? 'bg-teal-700 text-white border-teal-700'
                          : addStep > step ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'border-border text-muted-foreground'
                      )}>{step}</div>
                      <span className="text-[10px] text-muted-foreground">{step === 1 ? 'Profile & Salary' : 'Address & Bank'}</span>
                    </div>
                  ))}
                </div>
              </div>
              <button onClick={() => setShowAddModal(false)} className="text-muted-foreground hover:text-foreground cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={addStep === 1 ? (e) => { e.preventDefault(); setAddStep(2); } : saveEmployee} className="overflow-y-auto flex-1">
              <div className="p-5 space-y-4">
                {addStep === 1 && (
                  <div className="grid grid-cols-2 gap-3">
                    <div className="col-span-2">
                      <label className="text-xs font-bold text-foreground block mb-1">Full Name *</label>
                      <input value={fName} onChange={(e) => setFName(e.target.value)} required
                        placeholder="Rahul Kumar" className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:ring-2 focus:ring-teal-500 focus:outline-none" />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-foreground block mb-1">Email *</label>
                      <input type="email" value={fEmail} onChange={(e) => setFEmail(e.target.value)} required
                        placeholder="rahul@company.com" className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:ring-2 focus:ring-teal-500 focus:outline-none" />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-foreground block mb-1">Phone</label>
                      <input value={fPhone} onChange={(e) => setFPhone(e.target.value)}
                        placeholder="9876543210" className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:ring-2 focus:ring-teal-500 focus:outline-none" />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-foreground block mb-1">Employee Code</label>
                      <input value={fEmpCode} onChange={(e) => setFEmpCode(e.target.value)}
                        placeholder="EMP-001" className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-mono font-semibold focus:ring-2 focus:ring-teal-500 focus:outline-none" />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-foreground block mb-1">Department</label>
                      <select value={fDeptId} onChange={(e) => {
                        setFDeptId(e.target.value);
                        const dept = formDepts.find((d) => d.id === e.target.value);
                        setFormDesigs(dept?.designations ?? []);
                        setFDesigId('');
                      }} className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:outline-none">
                        <option value="">No Department</option>
                        {formDepts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-bold text-foreground block mb-1">Designation</label>
                      <select value={fDesigId} onChange={(e) => setFDesigId(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:outline-none">
                        <option value="">No Designation</option>
                        {formDesigs.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-bold text-foreground block mb-1">Role</label>
                      <select value={fRoleId} onChange={(e) => setFRoleId(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:outline-none">
                        <option value="">Default Employee</option>
                        {formRoles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-bold text-foreground block mb-1">Salary Basis</label>
                      <select value={fSalaryBasis} onChange={(e) => setFSalaryBasis(e.target.value as any)}
                        className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:outline-none">
                        <option value="MONTHLY">Monthly</option>
                        <option value="DAILY">Daily</option>
                        <option value="HOURLY">Hourly</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-bold text-foreground block mb-1">Salary (₹)</label>
                      <input type="number" value={fSalary} onChange={(e) => setFSalary(Number(e.target.value))} min="0"
                        className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:ring-2 focus:ring-teal-500 focus:outline-none" />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-foreground block mb-1">Daily Work Hours</label>
                      <input type="number" value={fDailyHours} onChange={(e) => setFDailyHours(Number(e.target.value))} min="1" max="24"
                        className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:ring-2 focus:ring-teal-500 focus:outline-none" />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-foreground block mb-1">Joining Date *</label>
                      <input type="date" value={fJoiningDate} onChange={(e) => setFJoiningDate(e.target.value)} required
                        className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:ring-2 focus:ring-teal-500 focus:outline-none" />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-foreground block mb-1">Status</label>
                      <select value={fStatus} onChange={(e) => setFStatus(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:outline-none">
                        <option value="ACTIVE">Active</option>
                        <option value="INACTIVE">Inactive</option>
                        <option value="ON_LEAVE">On Leave</option>
                      </select>
                    </div>
                  </div>
                )}

                {addStep === 2 && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-bold text-foreground block mb-1">Country</label>
                      <input value={fCountry} onChange={(e) => setFCountry(e.target.value)} placeholder="India"
                        className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:ring-2 focus:ring-teal-500 focus:outline-none" />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-foreground block mb-1">State</label>
                      <input value={fState} onChange={(e) => setFState(e.target.value)} placeholder="Maharashtra"
                        className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:ring-2 focus:ring-teal-500 focus:outline-none" />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-foreground block mb-1">City</label>
                      <input value={fCity} onChange={(e) => setFCity(e.target.value)} placeholder="Mumbai"
                        className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:ring-2 focus:ring-teal-500 focus:outline-none" />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-foreground block mb-1">Address</label>
                      <input value={fAddress} onChange={(e) => setFAddress(e.target.value)} placeholder="Plot 42, Sector 18"
                        className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:ring-2 focus:ring-teal-500 focus:outline-none" />
                    </div>
                    <div className="col-span-2 pt-2 border-t border-border">
                      <p className="text-xs font-bold text-muted-foreground mb-2">Bank Details</p>
                    </div>
                    <div>
                      <label className="text-xs font-bold text-foreground block mb-1">Bank Name</label>
                      <input value={fBankName} onChange={(e) => setFBankName(e.target.value)} placeholder="State Bank of India"
                        className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:ring-2 focus:ring-teal-500 focus:outline-none" />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-foreground block mb-1">Account Number</label>
                      <input value={fAccNum} onChange={(e) => setFAccNum(e.target.value)} placeholder="1020304050"
                        className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-mono font-semibold focus:ring-2 focus:ring-teal-500 focus:outline-none" />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-foreground block mb-1">IFSC Code</label>
                      <input value={fIfsc} onChange={(e) => setFIfsc(e.target.value)} placeholder="SBIN0004921"
                        className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-mono font-semibold focus:ring-2 focus:ring-teal-500 focus:outline-none" />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-foreground block mb-1">UPI ID</label>
                      <input value={fUpi} onChange={(e) => setFUpi(e.target.value)} placeholder="user@sbi"
                        className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:ring-2 focus:ring-teal-500 focus:outline-none" />
                    </div>
                    <div className="col-span-2 pt-2 border-t border-border">
                      <label className="text-xs font-bold text-foreground block mb-1">Login Password (optional — creates a login account)</label>
                      <input type="password" value={fPassword} onChange={(e) => setFPassword(e.target.value)} placeholder="Min 8 characters"
                        className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:ring-2 focus:ring-teal-500 focus:outline-none" />
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-3 p-5 border-t border-border shrink-0">
                {addStep === 2 ? (
                  <button type="button" onClick={() => setAddStep(1)} className="px-4 py-2 rounded-lg border border-input text-xs font-bold hover:bg-muted cursor-pointer">
                    ← Back
                  </button>
                ) : (
                  <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 rounded-lg border border-input text-xs font-bold hover:bg-muted cursor-pointer">
                    Cancel
                  </button>
                )}
                <button type="submit" disabled={saving}
                  className="px-5 py-2 rounded-lg bg-teal-700 text-white text-xs font-bold hover:bg-teal-800 disabled:opacity-60 flex items-center gap-2 cursor-pointer">
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {addStep === 1 ? 'Next: Address & Bank →' : 'Save Employee'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
