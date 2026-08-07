'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { HrSubmoduleNav } from '@/components/hr/hr-submodule-nav';
import { cn } from '@/lib/utils';
import {
  ChevronLeft, ChevronRight, CreditCard, Download,
  ChevronDown, Plus, Settings, Loader2, AlertCircle, X, RefreshCw,
  MoreVertical, Calendar, Users,
  Building, Phone, Mail, Briefcase, MapPin, User, Banknote, ShieldCheck,
  Search, Save, ArrowDown, ArrowUp, KeyRound, Trash2
} from 'lucide-react';

// â”€â”€â”€ Types â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

type Employee = {
  id: string;
  employeeCode: string;
  name: string;
  email: string;
  phone?: string | null;
  status: string;
  salary?: string | number | null;
  monthlySalary?: string | number | null;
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
  user?: { id: string; email: string; status: string } | null;
};

type AttendanceStatus =
  | 'PRESENT' | 'ABSENT' | 'HALF_DAY' | 'PAID_LEAVE' | 'CASUAL_LEAVE'
  | 'SICK_LEAVE' | 'SHORT_LEAVE' | 'WEEKLY_OFF' | 'HOLIDAY'
  | 'REMOTE' | 'WORK_FROM_HOME' | 'LATE' | 'OVERTIME' | 'UNPAID_LEAVE';

type AttendanceRecord = {
  id: string;
  employeeId: string;
  date: string;
  status: AttendanceStatus;
  hoursWorked?: string | number | null;
  overtimeHours?: string | number | null;
  overtimeAmount?: string | number | null;
  fineHours?: string | number | null;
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
  netPay?: string | number;
  balanceDue?: string | number;
  fineDeductions?: string | number;
  paidOffDays?: number;
  payableDays?: string | number;
  shortLeaves?: number;
  unpaidLeaves?: number;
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
  type: string;
  direction?: 'IN' | 'OUT' | string;
  category?: string | null;
  amount: string | number;
  grossSalary?: string | number | null;
  netPay?: string | number | null;
  balanceAfter?: string | number | null;
  bankBalanceAfter?: string | number | null;
  payrollPeriodLabel?: string | null;
  transactionDate: string;
  bankAccount?: BankAccount | null;
};

type BankAccount = { id: string; accountName: string; bankName: string; balance: string | number };
type Department = { id: string; name: string; designations?: { id: string; title: string }[] };
type RoleOption = { id: string; name: string };

// â”€â”€â”€ Constants â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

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
  { key: 'UNPAID_LEAVE',  label: 'Unpaid Leave', short: 'UL',  colorClass: 'bg-rose-500/10 text-rose-600 border-rose-500/30' },
];

const MENU_STATUS_OPTS = STATUS_OPTS.filter((opt) =>
  ['HALF_DAY', 'PAID_LEAVE', 'CASUAL_LEAVE', 'SICK_LEAVE', 'WEEKLY_OFF', 'LATE', 'OVERTIME'].includes(opt.key)
);

type AdjustmentKind = 'OVERTIME' | 'FINE';
type AdjustmentMode = 'HOURS' | 'AMOUNT';
type StaffPaymentDirection = 'OUT' | 'IN';
type StaffPaymentType = 'SALARY' | 'ADVANCE' | 'OTHER';
type AttendanceMenuOption = typeof STATUS_OPTS[number] | {
  key: 'FINE';
  label: string;
  short: string;
  colorClass: string;
};

const MENU_OPTS: AttendanceMenuOption[] = [
  ...MENU_STATUS_OPTS,
  { key: 'FINE', label: 'Fine', short: 'F', colorClass: 'bg-rose-500/10 text-rose-600 border-rose-500/30' },
];

// â”€â”€â”€ Helpers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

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

function getAttendancePayUnits(status?: AttendanceStatus | null) {
  if (!status || status === 'ABSENT' || status === 'UNPAID_LEAVE') return 0;
  if (status === 'HALF_DAY') return 0.5;
  return 1;
}

function getDailyRate(emp: Employee) {
  const rawSalary = Number(emp.monthlySalary ?? emp.salary ?? 0);
  const salary = rawSalary > 0 ? rawSalary : 15000;
  const dailyHours = Number(emp.dailyWorkHours || 8);
  if (emp.salaryBasis === 'HOURLY') return salary * dailyHours;
  if (emp.salaryBasis === 'DAILY') return salary;
  return salary / 30;
}

function getHourlyRate(emp: Employee) {
  const dailyHours = Number(emp.dailyWorkHours || 8);
  return dailyHours > 0 ? getDailyRate(emp) / dailyHours : 0;
}

function getProjectedDayPay(emp: Employee, record?: AttendanceRecord) {
  if (!record) return 0;
  const basePay = getDailyRate(emp) * getAttendancePayUnits(record.status);
  const overtimePay = Number(record.overtimeAmount || 0) || Number(record.overtimeHours || 0) * getHourlyRate(emp);
  const finePay = Number(record.fineAmount || 0) || Number(record.fineHours || 0) * getHourlyRate(emp);
  return Math.max(0, basePay + overtimePay - finePay);
}

function getPayrollBalance(payroll?: Payroll) {
  if (!payroll) return 0;
  if ((payroll.status || '').toLowerCase() === 'paid' && Number(payroll.balanceDue ?? 0) <= 0) return 0;
  return Number(payroll.balanceDue ?? payroll.netPay ?? payroll.netSalary ?? 0);
}

function formatPayrollOption(payroll: Payroll) {
  const monthLabel = MONTH_NAMES[payroll.month - 1] || `Month ${payroll.month}`;
  return `${monthLabel} ${payroll.year} - ${payroll.status} - Due INR ${fmt(getPayrollBalance(payroll))}`;
}

function isPresentLike(status?: AttendanceStatus | null) {
  return status === 'PRESENT' || status === 'REMOTE' || status === 'WORK_FROM_HOME' || status === 'LATE' || status === 'OVERTIME';
}

function getDisplayBalance(emp: Employee, payroll?: Payroll, record?: AttendanceRecord) {
  if ((payroll?.status || '').toLowerCase() === 'paid' && Number(payroll?.balanceDue ?? 0) <= 0) return 0;
  return Math.max(getPayrollBalance(payroll), getProjectedDayPay(emp, record));
}

function getProjectedAttendanceBalance(emp: Employee, records: AttendanceRecord[]) {
  return records.reduce((sum, record) => sum + getProjectedDayPay(emp, record), 0);
}

function getStaffBalanceInfo(emp: Employee, payroll?: Payroll, record?: AttendanceRecord, records?: AttendanceRecord[]) {
  const projectedSalary = records ? getProjectedAttendanceBalance(emp, records) : getProjectedDayPay(emp, record);
  const salaryDue = (payroll?.status || '').toLowerCase() === 'paid' && Number(payroll?.balanceDue ?? 0) <= 0
    ? 0
    : Math.max(getPayrollBalance(payroll), projectedSalary);
  const advanceBalance = Number(emp.advanceBalance || 0);

  if (salaryDue > 0) {
    return { amount: salaryDue, kind: 'salary' as const, label: 'Salary due', color: 'text-rose-600', bg: 'bg-rose-500/10', Icon: ArrowUp };
  }

  if (advanceBalance > 0) {
    return { amount: advanceBalance, kind: 'advance' as const, label: 'Advance balance', color: 'text-emerald-600', bg: 'bg-emerald-500/10', Icon: ArrowDown };
  }

  return { amount: 0, kind: 'clear' as const, label: 'Balance clear', color: 'text-emerald-600', bg: 'bg-emerald-500/10', Icon: ArrowDown };
}

async function readJson(res: Response) {
  const p = await res.json().catch(() => null);
  if (!res.ok || p?.success === false) throw new Error(p?.error?.message ?? 'Request failed');
  return p?.data ?? p;
}

// â”€â”€â”€ Component â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

export default function StaffPayrollPage() {
  // â”€â”€ Main data
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [todayMap, setTodayMap] = useState<Map<string, AttendanceRecord>>(new Map());
  const [currentMonthPayMap, setCurrentMonthPayMap] = useState<Map<string, Payroll>>(new Map());
  const [lastMonthPayMap, setLastMonthPayMap] = useState<Map<string, Payroll>>(new Map());
  const [banks, setBanks] = useState<BankAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [staffSearch, setStaffSearch] = useState('');

  // â”€â”€ List view state
  const [currentDate, setCurrentDate] = useState(todayDate);

  // â”€â”€ Selected Employee for Detail View (null = Main List View)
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
  const [staffPaymentDirection, setStaffPaymentDirection] = useState<StaffPaymentDirection>('OUT');
  const [staffPaymentType, setStaffPaymentType] = useState<StaffPaymentType>('SALARY');
  const [staffPaymentAmount, setStaffPaymentAmount] = useState(0);
  const [staffPaymentNote, setStaffPaymentNote] = useState('');
  const [paymentPayrolls, setPaymentPayrolls] = useState<Payroll[]>([]);
  const [selectedPaymentPayrollId, setSelectedPaymentPayrollId] = useState('');
  const [loadingPaymentPayrolls, setLoadingPaymentPayrolls] = useState(false);

  const [editingSalary, setEditingSalary] = useState(false);
  const [newSalaryVal, setNewSalaryVal] = useState(0);
  const [detailEditMode, setDetailEditMode] = useState(false);
  const [extraDate, setExtraDate] = useState(todayDate());
  const [extraStatus, setExtraStatus] = useState<AttendanceStatus>('OVERTIME');
  const [extraOvertimeHours, setExtraOvertimeHours] = useState(0);
  const [extraFineHours, setExtraFineHours] = useState(0);
  const [extraFineAmount, setExtraFineAmount] = useState(0);

  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editEmpCode, setEditEmpCode] = useState('');
  const [editDeptId, setEditDeptId] = useState('');
  const [editDesigId, setEditDesigId] = useState('');
  const [editRoleId, setEditRoleId] = useState('');
  const [editSalaryBasis, setEditSalaryBasis] = useState<'MONTHLY' | 'DAILY' | 'HOURLY'>('MONTHLY');
  const [editSalary, setEditSalary] = useState(0);
  const [editDailyHours, setEditDailyHours] = useState(8);
  const [editJoiningDate, setEditJoiningDate] = useState(todayDate());
  const [editStatus, setEditStatus] = useState('ACTIVE');
  const [editCountry, setEditCountry] = useState('');
  const [editState, setEditState] = useState('');
  const [editCity, setEditCity] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editBankName, setEditBankName] = useState('');
  const [editAccNum, setEditAccNum] = useState('');
  const [editIfsc, setEditIfsc] = useState('');
  const [editUpi, setEditUpi] = useState('');

  // â”€â”€ Marking & Popup Menu
  const [marking, setMarking] = useState<string | null>(null);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [adjustmentModal, setAdjustmentModal] = useState<{
    kind: AdjustmentKind;
    empId: string;
    date: string;
    status: AttendanceStatus;
  } | null>(null);
  const [adjustmentMode, setAdjustmentMode] = useState<AdjustmentMode>('HOURS');
  const [adjustmentValue, setAdjustmentValue] = useState(0);

  // â”€â”€ Add Staff modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [addStep, setAddStep] = useState<1 | 2>(1);
  const [formDepts, setFormDepts] = useState<Department[]>([]);
  const [formRoles, setFormRoles] = useState<RoleOption[]>([]);
  const [formDesigs, setFormDesigs] = useState<{ id: string; title: string }[]>([]);
  const [saving, setSaving] = useState(false);
  const [credentialNotice, setCredentialNotice] = useState<{
    email: string;
    temporaryPassword: string;
    loginUrl: string;
    emailSent?: boolean;
  } | null>(null);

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

  // â”€â”€ Close menu on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // â”€â”€ Load initial data for main view
  const loadInitial = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const today = currentDate;
      const selectedDate = new Date(`${today}T00:00:00`);
      const currentMonth = selectedDate.getMonth() + 1;
      const currentYear = selectedDate.getFullYear();
      const prevMonth = selectedDate.getMonth() === 0 ? 12 : selectedDate.getMonth();
      const prevYear = selectedDate.getMonth() === 0 ? selectedDate.getFullYear() - 1 : selectedDate.getFullYear();

      const [empData, attData, currentPayData, prevPayData, bankData] = await Promise.all([
        fetch('/api/hr/employees', { cache: 'no-store' }).then(readJson),
        fetch(`/api/hr/attendance?startDate=${today}&endDate=${today}`, { cache: 'no-store' }).then(readJson),
        fetch(`/api/hr/payroll?month=${currentMonth}&year=${currentYear}`, { cache: 'no-store' }).then(readJson),
        fetch(`/api/hr/payroll?month=${prevMonth}&year=${prevYear}`, { cache: 'no-store' }).then(readJson),
        fetch('/api/hr/banks', { cache: 'no-store' }).then(readJson),
      ]);

      const empList: Employee[] = Array.isArray(empData) ? empData : [];
      setEmployees(empList);

      const tm = new Map<string, AttendanceRecord>();
      (Array.isArray(attData) ? attData : []).forEach((r: AttendanceRecord) => tm.set(r.employeeId, r));
      setTodayMap(tm);

      const cm = new Map<string, Payroll>();
      (Array.isArray(currentPayData) ? currentPayData : []).forEach((p: Payroll) => cm.set(p.employeeId, p));
      setCurrentMonthPayMap(cm);

      const pm = new Map<string, Payroll>();
      (Array.isArray(prevPayData) ? prevPayData : []).forEach((p: Payroll) => pm.set(p.employeeId, p));
      setLastMonthPayMap(pm);

      const bankList: BankAccount[] = Array.isArray(bankData?.banks) ? bankData.banks : [];
      setBanks(bankList);
      if (bankList.length > 0) setSelectedPayBank(bankList[0].id);
    } catch (err: any) {
      setError(err.message || 'Failed to load HR data');
    } finally {
      setLoading(false);
    }
  }, [currentDate]);

  useEffect(() => { loadInitial(); }, [loadInitial]);

  // â”€â”€ Load month attendance for detail view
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

  // â”€â”€ Load payrolls for employee
  const loadEmpPayrolls = useCallback(async (empId: string, year: number, month: number) => {
    try {
      const data = await fetch(`/api/hr/payroll?month=${month}&year=${year}`, { cache: 'no-store' }).then(readJson);
      const arr: Payroll[] = Array.isArray(data) ? data : [];
      setEmpPayrolls(arr.filter((p) => p.employeeId === empId));
    } catch { setEmpPayrolls([]); }
  }, []);

  const loadPaymentPayrolls = useCallback(async (empId: string, preferredPayrollId?: string) => {
    setLoadingPaymentPayrolls(true);
    try {
      const data = await fetch('/api/hr/payroll', { cache: 'no-store' }).then(readJson);
      const payrolls: Payroll[] = (Array.isArray(data) ? data : [])
        .filter((payroll: Payroll) => payroll.employeeId === empId)
        .sort((a: Payroll, b: Payroll) => (b.year - a.year) || (b.month - a.month));
      const preferredPayroll = preferredPayrollId ? payrolls.find((payroll) => payroll.id === preferredPayrollId && getPayrollBalance(payroll) > 0) : null;
      const defaultPayroll = preferredPayroll ?? payrolls.find((payroll) => getPayrollBalance(payroll) > 0) ?? payrolls[0];

      setPaymentPayrolls(payrolls);
      setSelectedPaymentPayrollId(defaultPayroll?.id ?? '');
      setStaffPaymentAmount(defaultPayroll ? getPayrollBalance(defaultPayroll) : 0);
    } catch (err: any) {
      setPaymentPayrolls([]);
      setSelectedPaymentPayrollId('');
      setStaffPaymentAmount(0);
      setError(err.message || 'Failed to load payrolls');
    } finally {
      setLoadingPaymentPayrolls(false);
    }
  }, []);

  // â”€â”€ Load transactions for employee
  const loadEmpTransactions = useCallback(async (empId: string) => {
    try {
      const data = await fetch(`/api/hr/transactions?employeeId=${empId}`, { cache: 'no-store' }).then(readJson);
      const arr: BankTransaction[] = Array.isArray(data) ? data : [];
      setEmpTransactions(arr.filter((t) => t.employeeId === empId));
    } catch { setEmpTransactions([]); }
  }, []);

  const refreshEmployees = useCallback(async () => {
    const data = await fetch('/api/hr/employees', { cache: 'no-store' }).then(readJson);
    const empList: Employee[] = Array.isArray(data) ? data : [];
    setEmployees(empList);
    setSelectedEmp((prev) => prev ? empList.find((emp) => emp.id === prev.id) ?? prev : prev);
  }, []);

  const syncPayrollForDate = async (empId: string, date: string) => {
    const [year, month] = date.split('-').map(Number);
    const generatedResponse = await fetch('/api/hr/payroll/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ employeeId: empId, month, year }),
    }).then(readJson);
    const generated = generatedResponse?.payroll || generatedResponse;

    if (generated?.employeeId) {
      setCurrentMonthPayMap((prev) => {
        const next = new Map(prev);
        next.set(empId, generated);
        return next;
      });
    }

    if (selectedEmp?.id === empId && detailMonth === month && detailYear === year) {
      setEmpPayrolls((prev) => {
        const rest = prev.filter((payroll) => !(payroll.employeeId === empId && payroll.month === month && payroll.year === year));
        return generated?.employeeId ? [generated, ...rest] : rest;
      });
    }

    return generated;
  };

  // â”€â”€ Select an employee (opens detail view)
  const selectEmployee = async (emp: Employee) => {
    setSelectedEmp(emp);
    setDetailTab('attendance');
    setDetailEditMode(false);
    setEditingSalary(false);
    setDetailLoading(true);
    const now = new Date();
    setDetailYear(now.getFullYear());
    setDetailMonth(now.getMonth() + 1);
    setExtraDate(todayDate());
    await Promise.all([
      loadMonthAtt(emp.id, now.getFullYear(), now.getMonth() + 1),
      loadEmpPayrolls(emp.id, now.getFullYear(), now.getMonth() + 1),
      loadEmpTransactions(emp.id),
    ]);
    setDetailLoading(false);
  };

  useEffect(() => {
    if (!selectedEmp) return;
    setEditName(selectedEmp.name || '');
    setEditEmail(selectedEmp.email || '');
    setEditPhone(selectedEmp.phone || '');
    setEditEmpCode(selectedEmp.employeeCode || '');
    setEditDeptId(selectedEmp.department?.id || '');
    setEditDesigId(selectedEmp.designation?.id || '');
    setEditRoleId(selectedEmp.role?.id || '');
    setEditSalaryBasis((selectedEmp.salaryBasis as 'MONTHLY' | 'DAILY' | 'HOURLY') || 'MONTHLY');
    setEditSalary(Number(selectedEmp.salary || 0));
    setEditDailyHours(Number(selectedEmp.dailyWorkHours || 8));
    setEditJoiningDate(selectedEmp.joiningDate ? selectedEmp.joiningDate.slice(0, 10) : todayDate());
    setEditStatus(selectedEmp.status || 'ACTIVE');
    setEditCountry(selectedEmp.country || '');
    setEditState(selectedEmp.state || '');
    setEditCity(selectedEmp.city || '');
    setEditAddress(selectedEmp.address || '');
    setEditBankName(selectedEmp.bankName || '');
    setEditAccNum(selectedEmp.accountNumber || '');
    setEditIfsc(selectedEmp.ifscCode || '');
    setEditUpi(selectedEmp.upiId || '');
  }, [selectedEmp]);


  // â”€â”€ Mark attendance
  const markAtt = async (
    empId: string,
    date: string,
    status: AttendanceStatus,
    extras: { overtimeHours?: number; overtimeAmount?: number; fineHours?: number; fineAmount?: number; notes?: string } = {}
  ) => {
    const key = `${empId}-${date}`;
    setMarking(key);
    const optimisticRecord: AttendanceRecord = {
      id: `att-${Date.now()}`,
      employeeId: empId,
      date,
      status,
      overtimeHours: extras.overtimeHours ?? 0,
      overtimeAmount: extras.overtimeAmount ?? 0,
      fineHours: extras.fineHours ?? 0,
      fineAmount: extras.fineAmount ?? 0,
      notes: extras.notes,
    };
    const previousTodayRecord = todayMap.get(empId);
    const previousMonthRecord = monthAttMap.get(date);

    if (date === currentDate) {
      setTodayMap((prev) => {
        const next = new Map(prev);
        const existing = next.get(empId);
        next.set(empId, { ...optimisticRecord, id: existing?.id ?? optimisticRecord.id });
        return next;
      });
    }

    if (selectedEmp?.id === empId) {
      setMonthAttMap((prev) => {
        const next = new Map(prev);
        const existing = next.get(date);
        next.set(date, { ...optimisticRecord, id: existing?.id ?? optimisticRecord.id });
        return next;
      });
    }

    try {
      const savedRecord = await fetch('/api/hr/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employeeId: empId,
          date,
          status,
          overtimeHours: Number(extras.overtimeHours || 0),
          overtimeAmount: Number(extras.overtimeAmount || 0),
          fineHours: Number(extras.fineHours || 0),
          fineAmount: Number(extras.fineAmount || 0),
          notes: extras.notes,
        }),
      }).then(readJson);
      const savedAttendance = savedRecord?.attendance || savedRecord;

      if (savedAttendance?.id && date === currentDate) {
        setTodayMap((prev) => {
          const next = new Map(prev);
          next.set(empId, { ...optimisticRecord, ...savedAttendance, date: savedAttendance.date?.slice(0, 10) ?? date });
          return next;
        });
      }

      if (savedAttendance?.id && selectedEmp?.id === empId) {
        setMonthAttMap((prev) => {
          const next = new Map(prev);
          next.set(date, { ...optimisticRecord, ...savedAttendance, date: savedAttendance.date?.slice(0, 10) ?? date });
          return next;
        });
      }

      void syncPayrollForDate(empId, date).catch((syncErr: any) => {
        setError(syncErr.message || 'Attendance saved, but payroll refresh failed');
      });

      showSuccess('Attendance marked');
    } catch (err: any) {
      if (date === currentDate) {
        setTodayMap((prev) => {
          const next = new Map(prev);
          if (previousTodayRecord) next.set(empId, previousTodayRecord);
          else next.delete(empId);
          return next;
        });
      }
      if (selectedEmp?.id === empId) {
        setMonthAttMap((prev) => {
          const next = new Map(prev);
          if (previousMonthRecord) next.set(date, previousMonthRecord);
          else next.delete(date);
          return next;
        });
      }
      setError(err.message || 'Failed to mark attendance');
    } finally {
      setMarking(null);
      setOpenMenu(null);
    }
  };

  const saveAttendanceExtras = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedEmp) return;
    await markAtt(selectedEmp.id, extraDate, extraStatus, {
      overtimeHours: extraOvertimeHours,
      fineHours: extraFineHours,
      fineAmount: extraFineAmount,
      notes: 'Attendance adjustment from staff payroll details',
    });
    setExtraOvertimeHours(0);
    setExtraFineHours(0);
    setExtraFineAmount(0);
  };

  const openAdjustmentModal = (kind: AdjustmentKind, empId: string, date: string, currentStatus?: AttendanceStatus | null) => {
    setAdjustmentModal({
      kind,
      empId,
      date,
      status: currentStatus || (kind === 'OVERTIME' ? 'OVERTIME' : 'PRESENT'),
    });
    setAdjustmentMode('HOURS');
    setAdjustmentValue(0);
    setOpenMenu(null);
  };

  const adjustmentEmployee = useMemo(
    () => employees.find((emp) => emp.id === adjustmentModal?.empId) ?? null,
    [employees, adjustmentModal?.empId]
  );
  const adjustmentHourlyRate = adjustmentEmployee ? getHourlyRate(adjustmentEmployee) : 0;
  const adjustmentAmountPreview = adjustmentMode === 'HOURS'
    ? adjustmentValue * adjustmentHourlyRate
    : adjustmentValue;

  const saveAdjustment = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!adjustmentModal || adjustmentValue <= 0) {
      setError('Enter a valid overtime/fine value');
      return;
    }

    const isHours = adjustmentMode === 'HOURS';
    const extras = adjustmentModal.kind === 'OVERTIME'
      ? {
          overtimeHours: isHours ? adjustmentValue : 0,
          overtimeAmount: isHours ? 0 : adjustmentValue,
          notes: isHours ? 'Overtime hours adjustment' : 'Fixed overtime amount adjustment',
        }
      : {
          fineHours: isHours ? adjustmentValue : 0,
          fineAmount: isHours ? 0 : adjustmentValue,
          notes: isHours ? 'Fine hours adjustment' : 'Fixed fine amount adjustment',
        };

    await markAtt(adjustmentModal.empId, adjustmentModal.date, adjustmentModal.status, extras);
    setAdjustmentModal(null);
    setAdjustmentValue(0);
  };

  // â”€â”€ Date Navigation for Main List View
  const prevDay = () => {
    const d = new Date(currentDate);
    d.setDate(d.getDate() - 1);
    const s = d.toISOString().slice(0, 10);
    setCurrentDate(s);
  };

  const nextDay = () => {
    const d = new Date(currentDate);
    d.setDate(d.getDate() + 1);
    const s = d.toISOString().slice(0, 10);
    setCurrentDate(s);
  };

  const goToToday = () => {
    setCurrentDate(todayDate());
  };

  const displayDate = (() => {
    const d = new Date(currentDate + 'T00:00:00');
    return d.toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });
  })();

  // â”€â”€ Month navigation in detail view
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

  // â”€â”€ Generate payroll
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

  const openStaffPaymentModal = () => {
    if (!selectedEmp) return;
    setStaffPaymentDirection('OUT');
    setStaffPaymentType('SALARY');
    setSelectedPaymentPayrollId('');
    setPaymentPayrolls([]);
    setStaffPaymentAmount(0);
    setStaffPaymentNote('');
    setShowPayModal(true);
    void loadPaymentPayrolls(selectedEmp.id, currentPayroll?.id);
  };

  // â”€â”€ Pay payroll
  const payPayroll = async (payrollId: string, amount?: number, details?: string) => {
    if (!selectedPayBank) { setError('Please select a bank account'); return; }
    setPayingPayroll(true);
    try {
      const result = await fetch(`/api/hr/payroll/${payrollId}/pay`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bankAccountId: selectedPayBank, amount, details }),
      }).then(readJson);
      const paidPayroll = result?.payroll || result;
      const targetMonth = Number(paidPayroll?.month || detailMonth);
      const targetYear = Number(paidPayroll?.year || detailYear);
      if (paidPayroll?.employeeId) {
        setCurrentMonthPayMap((prev) => {
          const next = new Map(prev);
          next.set(paidPayroll.employeeId, paidPayroll);
          return next;
        });
        setDetailMonth(targetMonth);
        setDetailYear(targetYear);
      }
      if (selectedEmp) await loadEmpPayrolls(selectedEmp.id, targetYear, targetMonth);
      if (selectedEmp) await loadEmpTransactions(selectedEmp.id);
      await refreshEmployees();
      const bankData = await fetch('/api/hr/banks', { cache: 'no-store' }).then(readJson).catch(() => null);
      if (Array.isArray(bankData?.banks)) setBanks(bankData.banks);
      setDetailTab('payroll');
      setShowPayModal(false);
      showSuccess('Salary paid successfully');
    } catch (err: any) {
      setError(err.message || 'Failed to process payment');
    } finally {
      setPayingPayroll(false);
    }
  };

  const handleStaffPayment = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedEmp) return;
    if (!selectedPayBank) { setError('Please select a bank account'); return; }
    if (staffPaymentAmount <= 0) { setError('Enter a valid payment amount'); return; }

    setPayingPayroll(true);
    try {
      if (staffPaymentDirection === 'OUT' && staffPaymentType === 'SALARY') {
        if (!selectedPaymentPayrollId) {
          setError('Please select a payroll to pay');
          return;
        }
        await payPayroll(selectedPaymentPayrollId, staffPaymentAmount, staffPaymentNote || undefined);
        return;
      }

      const paymentType =
        staffPaymentDirection === 'IN'
          ? 'MANUAL_IN'
          : staffPaymentType === 'ADVANCE'
            ? 'ADVANCE'
            : staffPaymentType === 'SALARY'
              ? 'SALARY'
              : 'MANUAL_OUT';

      const paymentResult = await fetch('/api/hr/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employeeId: selectedEmp.id,
          bankAccountId: selectedPayBank,
          paymentType,
          amount: staffPaymentAmount,
          month: detailMonth,
          year: detailYear,
          details: staffPaymentNote || (staffPaymentDirection === 'IN' ? 'Payment in' : 'Payment out'),
        }),
      }).then(readJson);
      const paidPayroll = paymentResult?.payroll || paymentResult;

      await Promise.all([
        loadEmpPayrolls(selectedEmp.id, detailYear, detailMonth),
        loadEmpTransactions(selectedEmp.id),
        refreshEmployees(),
      ]);
      const bankData = await fetch('/api/hr/banks', { cache: 'no-store' }).then(readJson).catch(() => null);
      if (Array.isArray(bankData?.banks)) setBanks(bankData.banks);

      setShowPayModal(false);
      setStaffPaymentAmount(0);
      setStaffPaymentNote('');
      if (paymentType === 'SALARY' && paidPayroll?.employeeId) {
        setEmpPayrolls((prev) => {
          const rest = prev.filter((payroll) => !(payroll.employeeId === paidPayroll.employeeId && payroll.month === paidPayroll.month && payroll.year === paidPayroll.year));
          return [paidPayroll, ...rest];
        });
        setCurrentMonthPayMap((prev) => {
          const next = new Map(prev);
          next.set(paidPayroll.employeeId, paidPayroll);
          return next;
        });
      }
      setDetailTab(paymentType === 'SALARY' ? 'payroll' : 'transactions');
      showSuccess(`${staffPaymentDirection === 'IN' ? 'Payment in' : 'Payment out'} recorded successfully`);
    } catch (err: any) {
      setError(err.message || 'Failed to process payment');
    } finally {
      setPayingPayroll(false);
    }
  };

  // â”€â”€ Update staff salary
  const updateStaffSalary = async () => {
    if (!selectedEmp || newSalaryVal <= 0) return;
    setSaving(true);
    try {
      await fetch(`/api/hr/employees/${selectedEmp.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ salary: newSalaryVal, monthlySalary: newSalaryVal }),
      }).then(readJson);

      await fetch('/api/hr/payroll/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ employeeId: selectedEmp.id, month: detailMonth, year: detailYear }),
      }).catch(() => {});

      setSelectedEmp((prev) => prev ? { ...prev, salary: newSalaryVal } : null);
      setEmployees((prev) => prev.map((e) => e.id === selectedEmp.id ? { ...e, salary: newSalaryVal } : e));
      setEditingSalary(false);
      showSuccess(`Updated salary for ${selectedEmp.name} to INR ${fmt(newSalaryVal)}`);

      // Re-fetch current month payroll to update BALANCE column instantly
      const now = new Date();
      const currentMonth = now.getMonth() + 1;
      const currentYear = now.getFullYear();
      fetch(`/api/hr/payroll?month=${currentMonth}&year=${currentYear}`, { cache: 'no-store' })
        .then(readJson)
        .then((data) => {
          const cm = new Map<string, Payroll>();
          (Array.isArray(data) ? data : []).forEach((p: Payroll) => cm.set(p.employeeId, p));
          setCurrentMonthPayMap(cm);
        });
    } catch (err: any) {
      setError(err.message || 'Failed to update salary');
    } finally {
      setSaving(false);
    }
  };

  // â”€â”€ Load form data for Add Staff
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
    return { depts, roles: Array.isArray(roleData) ? roleData : [] };
  };

  const startDetailEdit = async () => {
    if (formDepts.length === 0 || formRoles.length === 0) {
      const { depts } = await loadFormData();
      const dept = depts.find((d) => d.id === editDeptId);
      setFormDesigs(dept?.designations ?? []);
    } else {
      const dept = formDepts.find((d) => d.id === editDeptId);
      setFormDesigs(dept?.designations ?? []);
    }
    setDetailEditMode(true);
  };

  const saveEmployeeDetails = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedEmp) return;
    setSaving(true);
    try {
      const updated: Employee = await fetch(`/api/hr/employees/${selectedEmp.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employeeCode: editEmpCode || undefined,
          name: editName,
          email: editEmail,
          phone: editPhone || undefined,
          departmentId: editDeptId || undefined,
          designationId: editDesigId || undefined,
          roleId: editRoleId || undefined,
          salaryBasis: editSalaryBasis,
          salary: editSalary,
          monthlySalary: editSalary,
          dailyWorkHours: editDailyHours,
          joiningDate: editJoiningDate,
          status: editStatus,
          country: editCountry || undefined,
          state: editState || undefined,
          city: editCity || undefined,
          address: editAddress || undefined,
          bankName: editBankName || undefined,
          accountNumber: editAccNum || undefined,
          ifscCode: editIfsc || undefined,
          upiId: editUpi || undefined,
        }),
      }).then(readJson);

      await fetch('/api/hr/payroll/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ employeeId: selectedEmp.id, month: detailMonth, year: detailYear }),
      }).catch(() => {});

      setSelectedEmp(updated);
      setEmployees((prev) => prev.map((emp) => emp.id === selectedEmp.id ? updated : emp));
      await loadEmpPayrolls(selectedEmp.id, detailYear, detailMonth);
      setDetailEditMode(false);
      showSuccess('Employee details updated and payroll recalculated');
    } catch (err: any) {
      setError(err.message || 'Failed to update employee details');
    } finally {
      setSaving(false);
    }
  };

  const resetEmployeeCredentials = async () => {
    if (!selectedEmp) return;
    if (!confirm(`Generate a new login password and email it to ${selectedEmp.email}?`)) return;
    setSaving(true);
    try {
      const credentials = await fetch(`/api/hr/employees/${selectedEmp.id}/reset-credentials`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      }).then(readJson);
      setCredentialNotice(credentials);
      await refreshEmployees();
      showSuccess(`New login credentials sent to ${credentials.email}`);
    } catch (err: any) {
      setError(err.message || 'Failed to reset login credentials');
    } finally {
      setSaving(false);
    }
  };

  const deleteSelectedEmployee = async () => {
    if (!selectedEmp) return;
    if (!confirm(`Delete ${selectedEmp.name}? Their employee record will be removed and panel access will be suspended.`)) return;
    setSaving(true);
    try {
      await fetch(`/api/hr/employees/${selectedEmp.id}`, { method: 'DELETE' }).then(readJson);
      setSelectedEmp(null);
      setDetailEditMode(false);
      await loadInitial();
      showSuccess('Employee deleted and panel access suspended');
    } catch (err: any) {
      setError(err.message || 'Failed to delete employee');
    } finally {
      setSaving(false);
    }
  };

  // â”€â”€ Open Add Staff modal
  const openAddModal = async () => {
    setAddStep(1);
    setFName(''); setFEmail(''); setFPhone(''); setFEmpCode('');
    setFDeptId(''); setFDesigId(''); setFRoleId('');
    setFSalaryBasis('MONTHLY'); setFSalary(15000); setFDailyHours(8);
    setFJoiningDate(todayDate()); setFStatus('ACTIVE');
    setFCountry('India'); setFState(''); setFCity(''); setFAddress('');
    setFBankName(''); setFAccNum(''); setFIfsc(''); setFUpi('');

    const maxSeq = employees.reduce((max, e) => {
      const m = /^EMP-(\d+)$/i.exec(e.employeeCode ?? '');
      return m ? Math.max(max, Number(m[1])) : max;
    }, 0);
    setFEmpCode(`EMP-${String(maxSeq + 1).padStart(3, '0')}`);
    await loadFormData();
    setShowAddModal(true);
  };

  // â”€â”€ Save new employee
  const saveEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const createdEmployee = await fetch('/api/hr/employees', {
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
          createLogin: true,
        }),
      }).then(readJson);
      setShowAddModal(false);
      const credentials = createdEmployee?.loginCredentials;
      if (credentials?.temporaryPassword) {
        setCredentialNotice(credentials);
        showSuccess(`Employee ${fName} added. Credentials sent to ${credentials.email}.`);
      } else {
        showSuccess(`Employee ${fName} added successfully. Existing login was linked.`);
      }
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

  const computeStats = (attArr: AttendanceRecord[]) => ({
    present: attArr.filter((r) => r.status === 'PRESENT' || r.status === 'REMOTE' || r.status === 'WORK_FROM_HOME' || r.status === 'LATE' || r.status === 'OVERTIME').length,
    absent: attArr.filter((r) => r.status === 'ABSENT').length,
    halfDay: attArr.filter((r) => r.status === 'HALF_DAY').length,
    paidLeave: attArr.filter((r) => r.status === 'PAID_LEAVE' || r.status === 'CASUAL_LEAVE' || r.status === 'SICK_LEAVE' || r.status === 'SHORT_LEAVE').length,
    weeklyOff: attArr.filter((r) => r.status === 'WEEKLY_OFF' || r.status === 'HOLIDAY').length,
  });

  const todayStats = useMemo(() => computeStats(Array.from(todayMap.values())), [todayMap]);
  const monthAttList = useMemo(() => Array.from(monthAttMap.values()), [monthAttMap]);
  const monthStats = useMemo(() => computeStats(monthAttList), [monthAttList]);

  const pendingAmount = useMemo(() =>
    employees.reduce((s, e) => {
      const lmp = lastMonthPayMap.get(e.id);
      return s + (lmp && (lmp.status || '').toLowerCase() !== 'paid' ? Number(lmp.balanceDue ?? lmp.netPay ?? lmp.netSalary ?? 0) : 0);
    }, 0), [employees, lastMonthPayMap]);

  const totalAccruedBalance = useMemo(() =>
    employees.reduce((s, e) => {
      const cmp = currentMonthPayMap.get(e.id);
      const record = todayMap.get(e.id);
      const balance = getStaffBalanceInfo(e, cmp, record);
      return s + (balance.kind === 'salary' ? balance.amount : 0);
    }, 0), [employees, currentMonthPayMap, todayMap]);

  const totalAdvance = useMemo(() =>
    employees.reduce((s, e) => s + Number(e.advanceBalance ?? 0), 0), [employees]);

  const calendarDays = useMemo(() => getDaysInMonth(detailYear, detailMonth), [detailYear, detailMonth]);
  const currentPayroll = empPayrolls.find((p) => p.month === detailMonth && p.year === detailYear);
  const selectedPaymentPayroll = paymentPayrolls.find((payroll) => payroll.id === selectedPaymentPayrollId) ?? null;
  const selectedBalance = selectedEmp ? getStaffBalanceInfo(selectedEmp, currentPayroll, undefined, monthAttList) : null;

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
      <h2>BuildFlow ERP - Salary Slip</h2>   
      <div class="row"><span class="label">Employee</span><span class="value">${selectedEmp.name} (${selectedEmp.employeeCode})</span></div>
      <div class="row"><span class="label">Department</span><span class="value">${selectedEmp.department?.name ?? '-'}</span></div>
      <div class="row"><span class="label">Designation</span><span class="value">${selectedEmp.designation?.title ?? '-'}</span></div>
      <div class="row"><span class="label">Month</span><span class="value">${MONTH_NAMES[currentPayroll.month - 1]} ${currentPayroll.year}</span></div>
      <div class="row"><span class="label">Present Days</span><span class="value">${currentPayroll.presentDays ?? 0}</span></div>
      <div class="row"><span class="label">Absent Days</span><span class="value">${currentPayroll.absentDays ?? 0}</span></div>
      <div class="row"><span class="label">Basic Salary</span><span class="value">INR ${fmt(currentPayroll.basicSalary)}</span></div>
      <div class="row"><span class="label">Allowances</span><span class="value">INR ${fmt(currentPayroll.allowances)}</span></div>
      <div class="row"><span class="label">Deductions</span><span class="value">INR ${fmt(currentPayroll.deductions)}</span></div>
      <div class="row"><span class="label">Advance Deducted</span><span class="value">INR ${fmt(currentPayroll.advanceDeducted)}</span></div>
      <div class="row"><span class="label">Overtime</span><span class="value">INR ${fmt(currentPayroll.overtimeAmount)}</span></div>
      <div class="row"><span class="label total">Net Salary</span><span class="value total">INR ${fmt(currentPayroll.netSalary)}</span></div>
      <div class="row"><span class="label">Status</span><span class="value">${currentPayroll.status}</span></div>
      <p style="margin-top:32px;color:#aaa;font-size:11px">Generated by BuildFlow ERP - ${new Date().toLocaleString('en-IN')}</p>
      <script>window.print();</script></body></html>`);
    win.document.close();
  };

  const MenuDropdown = ({ date, empId, currentStatus, onClose }: { date: string; empId: string; currentStatus?: AttendanceStatus | null; onClose: () => void }) => (
    <div
      ref={menuRef}
      className="absolute right-0 top-8 z-50 w-48 bg-card border border-border rounded-xl shadow-xl py-1 animate-in fade-in zoom-in-95 duration-100 text-left"
    >
      {MENU_OPTS.map((opt) => (
        <button
          key={opt.key}
          onClick={() => {
            if (opt.key === 'OVERTIME') {
              openAdjustmentModal('OVERTIME', empId, date, currentStatus || 'OVERTIME');
              return;
            }
            if (opt.key === 'FINE') {
              openAdjustmentModal('FINE', empId, date, currentStatus || 'PRESENT');
              return;
            }
            markAtt(empId, date, opt.key);
            onClose();
          }}
          className="w-full text-left px-3 py-1.5 text-xs font-semibold hover:bg-muted flex items-center gap-2 cursor-pointer"
        >
          <span className={cn('px-1.5 py-0.5 rounded text-[10px] font-black border', opt.colorClass)}>{opt.short}</span>
          {opt.label}
        </button>
      ))}
    </div>
  );

  const StatsBar = ({ stats }: { stats: ReturnType<typeof computeStats> }) => (
    <div className="grid grid-cols-5 border border-border rounded-xl overflow-hidden text-xs bg-card">
      {[
        { label: 'Present (P)', val: stats.present, color: 'text-emerald-600' },
        { label: 'Absent (A)', val: stats.absent, color: 'text-rose-600' },
        { label: 'Half day (HD)', val: stats.halfDay, color: 'text-amber-600' },
        { label: 'Paid Leave (PL)', val: stats.paidLeave, color: 'text-blue-600' },
        { label: 'Weekly off (WO)', val: stats.weeklyOff, color: 'text-slate-500' },
      ].map(({ label, val, color }, i, arr) => (
        <div key={label} className={cn('p-3.5 text-center', i < arr.length - 1 && 'border-r border-border')}>
          <div className="text-[10px] text-muted-foreground font-semibold mb-1">{label}</div>
          <div className={cn('text-xl font-black', color)}>{val}</div>
        </div>
      ))}
    </div>
  );

  // â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
  // RENDER
  // â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•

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
        <div className="p-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-700 text-xs font-semibold">OK {successMsg}</div>
      )}

      {/* â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
          MODE 1: MAIN ALL EMPLOYEES ATTENDANCE & PAYROLL TABLE (selectedEmp === null)
         â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      {!selectedEmp ? (
        <div className="space-y-4">
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-xl font-extrabold text-foreground">Staff Attendance &amp; Payroll</h2>
            <div className="flex items-center gap-2">
              <button onClick={loadInitial} disabled={loading} className="p-2 rounded-xl border border-border bg-card hover:bg-muted cursor-pointer" title="Refresh">
                <RefreshCw className={cn('w-4 h-4', loading && 'animate-spin')} />
              </button>
              <button className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-xl border border-border bg-card hover:bg-muted text-foreground cursor-pointer" title="Attendance Settings">
                <Settings className="w-3.5 h-3.5 text-muted-foreground" /> Attendance Settings
              </button>
              <button
                onClick={openAddModal}
                className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl bg-teal-700 text-white hover:bg-teal-800 transition-all shadow-xs cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Add Staff
              </button>
            </div>
          </div>

          {/* Date Navigation */}
          <div className="flex items-center justify-between gap-3 flex-wrap bg-card p-3 rounded-xl border border-border">
            <span className="text-base font-extrabold text-foreground">{displayDate}</span>
            <div className="flex items-center gap-1.5">
              <button onClick={prevDay} className="p-1.5 rounded-lg border border-border hover:bg-muted cursor-pointer"><ChevronLeft className="w-4 h-4" /></button>
              <input
                type="date"
                value={currentDate}
                onChange={(e) => { if (e.target.value) setCurrentDate(e.target.value); }}
                className="h-8 px-2 text-xs rounded-lg border border-border bg-background font-semibold focus:outline-none"
              />
              <button onClick={nextDay} className="p-1.5 rounded-lg border border-border hover:bg-muted cursor-pointer"><ChevronRight className="w-4 h-4" /></button>
              <button onClick={goToToday} className="px-3 h-8 text-xs font-bold rounded-lg border border-border bg-card hover:bg-muted cursor-pointer">Today</button>
            </div>
          </div>

          {/* 5-Box Today Stats Bar */}
          <StatsBar stats={todayStats} />

          {/* Full Width Staff Table (matching SS 2) */}
          {loading ? (
            <div className="flex items-center justify-center py-16 text-muted-foreground border border-border rounded-xl bg-card">
              <Loader2 className="w-6 h-6 animate-spin mr-2" /><span className="text-sm font-medium">Loading staff...</span>
            </div>
          ) : employees.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 border border-dashed border-border rounded-2xl text-center space-y-3 bg-card">
              <Users className="w-8 h-8 text-muted-foreground" />
              <p className="text-sm font-bold text-foreground">No staff yet</p>
              <p className="text-xs text-muted-foreground">Add your first employee to get started.</p>
              <button onClick={openAddModal} className="mt-2 px-5 py-2 rounded-xl bg-teal-700 text-white text-xs font-bold hover:bg-teal-800 cursor-pointer">
                + Add Staff
              </button>
            </div>
          ) : (
            <div className="border border-border rounded-xl overflow-hidden bg-card shadow-sm">
              <table className="w-full text-xs">
                <thead className="bg-muted/50 border-b border-border text-muted-foreground font-bold uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="p-4 text-left">STAFF NAME</th>
                    <th className="p-4 text-left">MOBILE NUMBER</th>
                    <th className="p-4 text-left">LAST MONTH DUE</th>
                    <th className="p-4 text-left">BALANCE</th>
                    <th className="p-4 text-left">MARK ATTENDANCE</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {employees.map((emp) => {
                    const lmp = lastMonthPayMap.get(emp.id);
                    const lastDue = lmp && (lmp.status || '').toLowerCase() !== 'paid'
                      ? Number(lmp.balanceDue ?? lmp.netPay ?? lmp.netSalary ?? 0)
                      : null;
                    const cmp = currentMonthPayMap.get(emp.id);
                    const record = todayMap.get(emp.id);
                    const balance = getStaffBalanceInfo(emp, cmp, record);
                    const BalanceIcon = balance.Icon;
                    const presentDays = Math.max(Number(cmp?.presentDays ?? 0), isPresentLike(record?.status) ? 1 : 0);
                    const curStatus = record?.status;
                    const menuId = `main-${emp.id}`;
                    const dayKey = `${emp.id}-${currentDate}`;
                    const isMarking = marking === dayKey;

                    return (
                      <tr
                        key={emp.id}
                        onClick={() => selectEmployee(emp)}
                        className="hover:bg-muted/20 transition-colors cursor-pointer"
                      >
                        <td className="p-4">
                          <div className="text-left font-extrabold text-foreground group-hover:text-teal-700 text-sm">{emp.name}</div>
                          <div className="text-muted-foreground text-[10px]">{emp.designation?.title ?? emp.employeeCode}</div>
                        </td>
                        <td className="p-4 text-muted-foreground font-mono font-semibold">
                          {emp.phone ?? '-'}
                        </td>
                        <td className="p-4">
                          {lastDue != null ? (
                            <span className="font-black text-rose-600">INR {fmt(lastDue)}</span>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </td>
                        <td className="p-4">
                          <div className={cn('flex items-center gap-1 font-black', balance.color)}>
                            <BalanceIcon className="w-4 h-4" />
                            <span>INR {fmt(balance.amount)}</span>
                          </div>
                          {(cmp || record || balance.kind !== 'clear') && (
                            <div className="text-[10px] text-muted-foreground font-semibold mt-0.5">
                              {balance.label}{balance.kind === 'salary' ? ` - ${presentDays} days present this month` : ''}
                            </div>
                          )}
                        </td>
                        <td className="p-4" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center gap-1.5 relative">
                            <button
                              onClick={(e) => { e.stopPropagation(); if (curStatus !== 'PRESENT') markAtt(emp.id, currentDate, 'PRESENT'); }}
                              disabled={isMarking}
                              className={cn(
                                'w-8 h-8 rounded-lg text-xs font-black border transition-all cursor-pointer',
                                curStatus === 'PRESENT'
                                  ? 'bg-emerald-600 text-white border-emerald-700'
                                  : 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30 hover:bg-emerald-600 hover:text-white'
                              )}
                            >
                              {isMarking ? <Loader2 className="w-3 h-3 animate-spin mx-auto" /> : 'P'}
                            </button>
                            <button
                              onClick={(e) => { e.stopPropagation(); if (curStatus !== 'ABSENT') markAtt(emp.id, currentDate, 'ABSENT'); }}
                              disabled={isMarking}
                              className={cn(
                                'w-8 h-8 rounded-lg text-xs font-black border transition-all cursor-pointer',
                                curStatus === 'ABSENT'
                                  ? 'bg-rose-600 text-white border-rose-700'
                                  : 'bg-rose-500/10 text-rose-600 border-rose-500/30 hover:bg-rose-600 hover:text-white'
                              )}
                            >
                              A
                            </button>
                            <div className="relative">
                              <button
                                onClick={(e) => { e.stopPropagation(); setOpenMenu(openMenu === menuId ? null : menuId); }}
                                className="w-8 h-8 rounded-lg border border-border bg-card hover:bg-muted text-muted-foreground flex items-center justify-center cursor-pointer"
                              >
                                <MoreVertical className="w-3.5 h-3.5" />
                              </button>
                              {openMenu === menuId && (
                                <MenuDropdown date={currentDate} empId={emp.id} currentStatus={curStatus} onClose={() => setOpenMenu(null)} />
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot className="border-t border-border bg-muted/30 font-extrabold text-xs">
                  <tr>
                    <td className="p-4 text-foreground">Pending amount</td>
                    <td className="p-4" />
                    <td className="p-4 font-black text-rose-600">
                      {pendingAmount > 0 ? `INR ${fmt(pendingAmount)}` : <span className="text-muted-foreground">INR 0</span>}
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-1 font-black">
                        <span className="text-foreground">INR {fmt(totalAccruedBalance)}</span>
                      </div>
                    </td>
                    <td className="p-4" />
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </div>
      ) : (
        /* â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
            MODE 2: INDIVIDUAL EMPLOYEE DETAIL VIEW (matching SS 1)
           â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
        <div className="grid grid-cols-12 border border-border rounded-2xl bg-card overflow-hidden shadow-sm min-h-[620px]">
          {/* LEFT SIDEBAR: Staff List */}
          <div className="col-span-12 md:col-span-4 lg:col-span-3 border-r border-border flex flex-col bg-muted/10">
            <div className="p-4 border-b border-border flex items-center justify-between gap-2 bg-card">
              <h3 className="text-base font-extrabold text-foreground">Staff</h3>
              <button
                onClick={openAddModal}
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold rounded-lg bg-teal-700 text-white hover:bg-teal-800 transition-all shadow-xs cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>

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

            <div className="flex-1 overflow-y-auto divide-y divide-border/60">
              {filteredEmployees.map((emp) => {
                const isSelected = selectedEmp.id === emp.id;
                const cmp = currentMonthPayMap.get(emp.id);
                const record = todayMap.get(emp.id);
                const balance = getStaffBalanceInfo(emp, cmp, record, isSelected ? monthAttList : undefined);
                const BalanceIcon = balance.Icon;
                return (
                  <div
                    key={emp.id}
                    onClick={() => selectEmployee(emp)}
                    className={cn(
                      'p-3.5 cursor-pointer transition-all flex items-center justify-between border-l-4',
                      isSelected
                        ? 'bg-emerald-500/10 border-emerald-600 font-extrabold'
                        : 'border-transparent hover:bg-muted/40'
                    )}
                  >
                    <div>
                      <div className={cn('text-xs font-bold', isSelected ? 'text-foreground font-extrabold' : 'text-foreground')}>
                        {emp.name}
                      </div>
                      <div className="text-[10px] text-muted-foreground mt-0.5 flex items-center gap-1 font-semibold">
                        <span className={cn('flex items-center gap-1 font-black', balance.color)}>
                          <BalanceIcon className="w-3.5 h-3.5" />
                          INR {fmt(balance.amount)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* RIGHT DETAIL PANEL */}
          <div className="col-span-12 md:col-span-8 lg:col-span-9 flex flex-col bg-card">
            <div className="flex flex-col h-full">
              {/* Header Bar with Back Button */}
              <div className="p-4 border-b border-border flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setSelectedEmp(null)}
                    className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer flex items-center gap-1 text-xs font-bold"
                    title="Back to all staff"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <div>
                    <h3 className="text-lg font-extrabold text-foreground">{selectedEmp.name}</h3>
                    {selectedBalance && (
                      <div className={cn('mt-0.5 flex items-center gap-1 text-xs font-black', selectedBalance.color)}>
                        {React.createElement(selectedBalance.Icon, { className: 'w-3.5 h-3.5' })}
                        <span>{selectedBalance.label}: INR {fmt(selectedBalance.amount)}</span>
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={printSalarySlip}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold border border-border bg-card hover:bg-muted rounded-lg transition-all cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> Download Salary Slip
                  </button>
                  <button
                    onClick={openStaffPaymentModal}
                    className="flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold bg-teal-700 text-white hover:bg-teal-800 rounded-lg transition-all shadow-xs cursor-pointer"
                  >
                    <CreditCard className="w-3.5 h-3.5" /> Make Payment <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Sub Tabs */}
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

              {/* Detail Body */}
              <div className="p-5 flex-1 overflow-y-auto space-y-5">
                {detailLoading ? (
                  <div className="flex items-center justify-center py-16 text-muted-foreground">
                    <Loader2 className="w-6 h-6 animate-spin mr-2" /><span className="text-sm font-semibold">Loading details...</span>
                  </div>
                ) : (
                  <>
                    {/* TAB 1: MONTH ATTENDANCE */}
                    {detailTab === 'attendance' && (
                      <div className="space-y-4">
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

                        {/* 5-Box Stats Bar */}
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

                        <form onSubmit={saveAttendanceExtras} className="grid gap-3 rounded-xl border border-border bg-muted/20 p-4 md:grid-cols-[160px_1fr_120px_120px_120px_auto]">
                          <input
                            type="date"
                            value={extraDate}
                            onChange={(e) => setExtraDate(e.target.value)}
                            className="h-9 rounded-lg border border-input bg-background px-3 text-xs font-semibold focus:outline-none"
                          />
                          <select
                            value={extraStatus}
                            onChange={(e) => setExtraStatus(e.target.value as AttendanceStatus)}
                            className="h-9 rounded-lg border border-input bg-background px-3 text-xs font-semibold focus:outline-none"
                          >
                            {STATUS_OPTS.map((opt) => (
                              <option key={opt.key} value={opt.key}>{opt.label}</option>
                            ))}
                          </select>
                          <input
                            type="number"
                            min="0"
                            step="0.25"
                            value={extraOvertimeHours}
                            onChange={(e) => setExtraOvertimeHours(Number(e.target.value))}
                            placeholder="OT hrs"
                            className="h-9 rounded-lg border border-input bg-background px-3 text-xs font-semibold focus:outline-none"
                          />
                          <input
                            type="number"
                            min="0"
                            step="0.25"
                            value={extraFineHours}
                            onChange={(e) => setExtraFineHours(Number(e.target.value))}
                            placeholder="Fine hrs"
                            className="h-9 rounded-lg border border-input bg-background px-3 text-xs font-semibold focus:outline-none"
                          />
                          <input
                            type="number"
                            min="0"
                            step="1"
                            value={extraFineAmount}
                            onChange={(e) => setExtraFineAmount(Number(e.target.value))}
                            placeholder="Fine INR"
                            className="h-9 rounded-lg border border-input bg-background px-3 text-xs font-semibold focus:outline-none"
                          />
                          <button
                            type="submit"
                            disabled={!!marking}
                            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-teal-700 px-4 text-xs font-bold text-white hover:bg-teal-800 disabled:opacity-60"
                          >
                            {marking ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                            Save
                          </button>
                        </form>

                        {/* Month Attendance Table */}
                        <div className="border border-border rounded-xl overflow-hidden bg-card">
                          <table className="w-full text-xs">
                            <thead className="bg-muted/50 border-b border-border text-muted-foreground font-bold uppercase text-[10px]">
                              <tr>
                                <th className="p-3.5 text-left">DATE</th>
                                <th className="p-3.5 text-center">ATTENDANCE</th>
                                <th className="p-3.5 text-right">OVERTIME</th>
                                <th className="p-3.5 text-right">FINE</th>
                                <th className="p-3.5 text-right">MENU</th>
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
                                        <button
                                          onClick={() => { if (curStatus !== 'PRESENT') markAtt(selectedEmp.id, dateStr, 'PRESENT'); }}
                                          disabled={isMarking}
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
                                          onClick={() => { if (curStatus !== 'ABSENT') markAtt(selectedEmp.id, dateStr, 'ABSENT'); }}
                                          disabled={isMarking}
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
                                    <td className="p-3.5 text-right font-bold text-emerald-600">
                                      {Number(record?.overtimeHours || record?.overtimeAmount || 0) > 0
                                        ? `${Number(record?.overtimeHours || 0) > 0 ? `${Number(record?.overtimeHours).toFixed(2)} h ` : ''}${Number(record?.overtimeAmount || 0) > 0 ? `INR ${fmt(record?.overtimeAmount)}` : ''}`
                                        : '-'}
                                    </td>
                                    <td className="p-3.5 text-right font-bold text-rose-600">
                                      {Number(record?.fineAmount || record?.fineHours || 0) > 0
                                        ? `${Number(record?.fineHours || 0) > 0 ? `${Number(record?.fineHours).toFixed(2)} h ` : ''}${Number(record?.fineAmount || 0) > 0 ? `INR ${fmt(record?.fineAmount)}` : ''}`
                                        : '-'}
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
                                          <MenuDropdown date={dateStr} empId={selectedEmp.id} currentStatus={curStatus} onClose={() => setOpenMenu(null)} />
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
                            Payroll - {MONTH_NAMES[detailMonth - 1]} {detailYear}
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
                                    (currentPayroll.status || '').toLowerCase() === 'paid' ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
                                      : (currentPayroll.status || '').toLowerCase() === 'approved' ? 'bg-blue-500/10 text-blue-600 border-blue-500/20'
                                      : 'bg-amber-500/10 text-amber-600 border-amber-500/20'
                                  )}>
                                    {currentPayroll.status}
                                  </div>
                                </div>
                                {(currentPayroll.status || '').toLowerCase() !== 'paid' && (
                                  <button
                                    onClick={openStaffPaymentModal}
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
                                  { label: 'Paid Off / Holiday', val: currentPayroll.weeklyOffs ?? currentPayroll.paidOffDays ?? 0 },
                                  { label: 'Paid Leaves', val: currentPayroll.paidLeaves ?? 0 },
                                  { label: 'Unpaid Leaves', val: currentPayroll.unpaidLeaves ?? 0 },
                                  { label: 'Payable Days', val: Number(currentPayroll.payableDays ?? 0).toFixed(2) },
                                  { label: 'Basic Salary', val: `INR ${fmt(currentPayroll.basicSalary)}` },
                                  { label: 'Allowances', val: `INR ${fmt(currentPayroll.allowances)}` },
                                  { label: 'Deductions', val: `INR ${fmt(currentPayroll.deductions)}` },
                                  { label: 'Overtime', val: `INR ${fmt(currentPayroll.overtimeAmount)}` },
                                  { label: 'Fine', val: `INR ${fmt(currentPayroll.fineDeductions ?? 0)}` },
                                  { label: 'Advance Deducted', val: `INR ${fmt(currentPayroll.advanceDeducted)}` },
                                  { label: 'Net Salary', val: `INR ${fmt(currentPayroll.netPay ?? currentPayroll.netSalary)}`, highlight: true },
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
                    {detailTab === 'transactions' && (() => {
                      const totalIn = empTransactions
                        .filter((tx) => tx.direction === 'IN')
                        .reduce((sum, tx) => sum + Number(tx.amount || 0), 0);
                      const totalOut = empTransactions
                        .filter((tx) => tx.direction !== 'IN')
                        .reduce((sum, tx) => sum + Number(tx.amount || 0), 0);

                      return (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between gap-3">
                            <h4 className="text-base font-extrabold text-foreground">Transactions</h4>
                            <div className="flex items-center gap-2 text-xs font-black">
                              <span className="rounded-full bg-emerald-500/10 text-emerald-700 px-3 py-1">In INR {fmt(totalIn)}</span>
                              <span className="rounded-full bg-rose-500/10 text-rose-700 px-3 py-1">Out INR {fmt(totalOut)}</span>
                            </div>
                          </div>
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
                                    <th className="p-3.5 text-left font-bold uppercase text-muted-foreground">Bank</th>
                                    <th className="p-3.5 text-left font-bold uppercase text-muted-foreground">Type</th>
                                    <th className="p-3.5 text-left font-bold uppercase text-muted-foreground">Details</th>
                                    <th className="p-3.5 text-right font-bold uppercase text-muted-foreground">Amount</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                  {empTransactions.map((tx) => {
                                    const isIn = tx.direction === 'IN';
                                    const typeLabel = tx.category === 'SALARY_PAYMENT'
                                      ? 'Salary received'
                                      : tx.category === 'ADVANCE_PAYMENT'
                                        ? 'Advance paid'
                                        : isIn ? 'Payment in' : 'Payment out';
                                    return (
                                      <tr key={tx.id} className="hover:bg-muted/30">
                                        <td className="p-3.5 font-semibold text-foreground whitespace-nowrap">
                                          {new Date(tx.transactionDate).toLocaleDateString('en-IN')}
                                        </td>
                                        <td className="p-3.5 font-semibold text-foreground">
                                          {tx.bankAccount?.bankName || tx.bankAccount?.accountName || '-'}
                                        </td>
                                        <td className="p-3.5">
                                          <span className={cn(
                                            'inline-flex rounded-full px-2.5 py-1 text-[10px] font-black',
                                            isIn ? 'bg-emerald-500/10 text-emerald-700' : 'bg-rose-500/10 text-rose-700'
                                          )}>
                                            {typeLabel}
                                          </span>
                                        </td>
                                        <td className="p-3.5">
                                          <div className="font-semibold text-foreground">{tx.details}</div>
                                          {tx.payrollPeriodLabel && <div className="text-muted-foreground text-[10px]">{tx.payrollPeriodLabel}</div>}
                                          {(tx.grossSalary || tx.netPay) && (
                                            <div className="text-muted-foreground text-[10px]">
                                              Gross INR {fmt(tx.grossSalary)} | Net INR {fmt(tx.netPay)}
                                            </div>
                                          )}
                                          {(tx.bankBalanceAfter || tx.balanceAfter) && (
                                            <div className="text-muted-foreground text-[10px]">
                                              Bank balance INR {fmt(tx.bankBalanceAfter ?? tx.balanceAfter)}
                                            </div>
                                          )}
                                        </td>
                                        <td className={cn('p-3.5 text-right font-black', isIn ? 'text-emerald-600' : 'text-rose-600')}>
                                          {isIn ? '+' : '-'} INR {fmt(tx.amount)}
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>
                      );
                    })()}
                    {false && detailTab === 'transactions' && (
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
                                      {tx.type === 'IN' ? `INR ${fmt(tx.amount)}` : '-'}
                                    </td>
                                    <td className="p-3.5 text-right font-black text-rose-600">
                                      {tx.type === 'OUT' ? `INR ${fmt(tx.amount)}` : '-'}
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
                      <div className="space-y-4">
                        <div className="flex items-center justify-between gap-3">
                          <h4 className="text-base font-extrabold text-foreground">Employee Details</h4>
                          {!detailEditMode && (
                            <div className="flex items-center gap-2">
                              <button
                                onClick={startDetailEdit}
                                className="px-4 py-2 rounded-lg bg-teal-700 text-white text-xs font-bold hover:bg-teal-800 cursor-pointer"
                              >
                                Edit Details
                              </button>
                              <button
                                onClick={deleteSelectedEmployee}
                                disabled={saving}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-500/20 disabled:opacity-60"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                Delete
                              </button>
                            </div>
                          )}
                        </div>

                        {detailEditMode ? (
                          <form onSubmit={saveEmployeeDetails} className="space-y-4 rounded-xl border border-border bg-card p-4">
                            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                              <input value={editName} onChange={(e) => setEditName(e.target.value)} required placeholder="Full name" className="h-10 rounded-lg border border-input bg-background px-3 text-xs font-semibold focus:outline-none" />
                              <input type="email" value={editEmail} onChange={(e) => setEditEmail(e.target.value)} required placeholder="Email" className="h-10 rounded-lg border border-input bg-background px-3 text-xs font-semibold focus:outline-none" />
                              <input value={editPhone} onChange={(e) => setEditPhone(e.target.value)} placeholder="Phone" className="h-10 rounded-lg border border-input bg-background px-3 text-xs font-semibold focus:outline-none" />
                              <input value={editEmpCode} onChange={(e) => setEditEmpCode(e.target.value)} placeholder="Employee code" className="h-10 rounded-lg border border-input bg-background px-3 text-xs font-mono font-semibold focus:outline-none" />
                              <select value={editDeptId} onChange={(e) => {
                                const nextDeptId = e.target.value;
                                setEditDeptId(nextDeptId);
                                const dept = formDepts.find((d) => d.id === nextDeptId);
                                setFormDesigs(dept?.designations ?? []);
                                setEditDesigId('');
                              }} className="h-10 rounded-lg border border-input bg-background px-3 text-xs font-semibold focus:outline-none">
                                <option value="">Department</option>
                                {formDepts.map((dept) => <option key={dept.id} value={dept.id}>{dept.name}</option>)}
                              </select>
                              <select value={editDesigId} onChange={(e) => setEditDesigId(e.target.value)} className="h-10 rounded-lg border border-input bg-background px-3 text-xs font-semibold focus:outline-none">
                                <option value="">Designation</option>
                                {formDesigs.map((desig) => <option key={desig.id} value={desig.id}>{desig.title}</option>)}
                              </select>
                              <select value={editRoleId} onChange={(e) => setEditRoleId(e.target.value)} className="h-10 rounded-lg border border-input bg-background px-3 text-xs font-semibold focus:outline-none">
                                <option value="">Default role</option>
                                {formRoles.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}
                              </select>
                              <select value={editSalaryBasis} onChange={(e) => setEditSalaryBasis(e.target.value as 'MONTHLY' | 'DAILY' | 'HOURLY')} className="h-10 rounded-lg border border-input bg-background px-3 text-xs font-semibold focus:outline-none">
                                <option value="MONTHLY">Monthly</option>
                                <option value="DAILY">Daily</option>
                                <option value="HOURLY">Hourly</option>
                              </select>
                              <input type="number" min="0" value={editSalary} onChange={(e) => setEditSalary(Number(e.target.value))} placeholder="Salary" className="h-10 rounded-lg border border-input bg-background px-3 text-xs font-semibold focus:outline-none" />
                              <input type="number" min="1" max="24" value={editDailyHours} onChange={(e) => setEditDailyHours(Number(e.target.value))} placeholder="Daily hours" className="h-10 rounded-lg border border-input bg-background px-3 text-xs font-semibold focus:outline-none" />
                              <input type="date" value={editJoiningDate} onChange={(e) => setEditJoiningDate(e.target.value)} className="h-10 rounded-lg border border-input bg-background px-3 text-xs font-semibold focus:outline-none" />
                              <select value={editStatus} onChange={(e) => setEditStatus(e.target.value)} className="h-10 rounded-lg border border-input bg-background px-3 text-xs font-semibold focus:outline-none">
                                <option value="ACTIVE">Active</option>
                                <option value="INACTIVE">Inactive</option>
                                <option value="ON_LEAVE">On Leave</option>
                                <option value="TERMINATED">Terminated</option>
                              </select>
                              <input value={editCountry} onChange={(e) => setEditCountry(e.target.value)} placeholder="Country" className="h-10 rounded-lg border border-input bg-background px-3 text-xs font-semibold focus:outline-none" />
                              <input value={editState} onChange={(e) => setEditState(e.target.value)} placeholder="State" className="h-10 rounded-lg border border-input bg-background px-3 text-xs font-semibold focus:outline-none" />
                              <input value={editCity} onChange={(e) => setEditCity(e.target.value)} placeholder="City" className="h-10 rounded-lg border border-input bg-background px-3 text-xs font-semibold focus:outline-none" />
                              <input value={editAddress} onChange={(e) => setEditAddress(e.target.value)} placeholder="Address" className="h-10 rounded-lg border border-input bg-background px-3 text-xs font-semibold focus:outline-none lg:col-span-3" />
                              <input value={editBankName} onChange={(e) => setEditBankName(e.target.value)} placeholder="Bank name" className="h-10 rounded-lg border border-input bg-background px-3 text-xs font-semibold focus:outline-none" />
                              <input value={editAccNum} onChange={(e) => setEditAccNum(e.target.value)} placeholder="Account number" className="h-10 rounded-lg border border-input bg-background px-3 text-xs font-mono font-semibold focus:outline-none" />
                              <input value={editIfsc} onChange={(e) => setEditIfsc(e.target.value)} placeholder="IFSC" className="h-10 rounded-lg border border-input bg-background px-3 text-xs font-mono font-semibold focus:outline-none" />
                              <input value={editUpi} onChange={(e) => setEditUpi(e.target.value)} placeholder="UPI ID" className="h-10 rounded-lg border border-input bg-background px-3 text-xs font-semibold focus:outline-none" />
                            </div>
                            <div className="flex justify-end gap-2 border-t border-border pt-4">
                              <button type="button" onClick={() => setDetailEditMode(false)} className="px-4 py-2 rounded-lg border border-border text-xs font-bold hover:bg-muted cursor-pointer">Cancel</button>
                              <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-5 py-2 text-xs font-bold text-white hover:bg-teal-800 disabled:opacity-60">
                                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                                Save Details
                              </button>
                            </div>
                          </form>
                        ) : (
                          <>
                        <div className="grid gap-4 sm:grid-cols-2">
                          {[
                            { icon: User, label: 'Employee Code', val: selectedEmp.employeeCode },
                            { icon: Mail, label: 'Email', val: selectedEmp.email },
                            { icon: Phone, label: 'Phone', val: selectedEmp.phone ?? '-' },
                            { icon: Building, label: 'Department', val: selectedEmp.department?.name ?? '-' },
                            { icon: Briefcase, label: 'Designation', val: selectedEmp.designation?.title ?? '-' },
                            { icon: ShieldCheck, label: 'Role', val: selectedEmp.role?.name ?? '-' },
                            { icon: Calendar, label: 'Joining Date', val: selectedEmp.joiningDate ? new Date(selectedEmp.joiningDate).toLocaleDateString('en-IN') : '-' },
                            { icon: Banknote, label: 'Salary', val: `${fmtMoney(selectedEmp.salary)} / ${selectedEmp.salaryBasis?.toLowerCase() ?? 'month'}` },
                            { icon: MapPin, label: 'Address', val: [selectedEmp.address, selectedEmp.city, selectedEmp.state, selectedEmp.country].filter(Boolean).join(', ') || '-' },
                            { icon: CreditCard, label: 'Bank', val: selectedEmp.bankName ? `${selectedEmp.bankName} - ${selectedEmp.accountNumber}` : '-' },
                          ].map(({ icon: Icon, label, val }) => (
                            <div key={label} className="p-4 rounded-xl border border-border bg-card flex items-start justify-between gap-3">
                              <div className="flex items-start gap-3">
                                <Icon className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
                                <div>
                                  <div className="text-[10px] font-bold text-muted-foreground uppercase">{label}</div>
                                  <div className="text-sm font-semibold text-foreground mt-0.5">{val}</div>
                                </div>
                              </div>
                              {label === 'Salary' && (
                                <button
                                  onClick={() => { setNewSalaryVal(Number(selectedEmp.salary || 15000)); setEditingSalary(true); }}
                                  className="px-2.5 py-1 text-[10px] font-bold rounded-lg border border-teal-500/30 text-teal-700 bg-teal-500/10 hover:bg-teal-500/20 cursor-pointer shrink-0"
                                >
                                  Edit Salary
                                </button>
                              )}
                            </div>
                          ))}
                        </div>

                        <div className="rounded-xl border border-teal-500/25 bg-teal-500/5 p-4">
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-start gap-3">
                              <KeyRound className="mt-0.5 h-4 w-4 text-teal-700 shrink-0" />
                              <div>
                                <div className="text-[10px] font-bold uppercase text-muted-foreground">Panel Login Access</div>
                                <div className="mt-0.5 text-sm font-bold text-foreground">{selectedEmp.email}</div>
                                <div className="mt-1 text-[11px] font-semibold text-muted-foreground">
                                  Role-based module access is controlled from this employee role.
                                </div>
                              </div>
                            </div>
                            <button
                              onClick={resetEmployeeCredentials}
                              disabled={saving}
                              className="inline-flex items-center gap-2 rounded-lg border border-teal-500/30 bg-teal-600 px-3 py-2 text-xs font-bold text-white hover:bg-teal-700 disabled:opacity-60"
                            >
                              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Mail className="h-3.5 w-3.5" />}
                              Reset & Send Login
                            </button>
                          </div>
                        </div>

                        {editingSalary && (
                          <div className="p-4 rounded-xl border border-teal-500/30 bg-teal-500/5 space-y-3">
                            <h4 className="text-xs font-black text-foreground uppercase">Update Monthly Salary for {selectedEmp.name}</h4>
                            <div className="flex items-center gap-3">
                              <div className="relative flex-1">
                                <span className="absolute left-3 top-2 text-xs font-bold text-muted-foreground">INR </span>
                                <input
                                  type="number"
                                  value={newSalaryVal}
                                  onChange={(e) => setNewSalaryVal(Number(e.target.value))}
                                  className="w-full pl-7 pr-3 py-1.5 text-xs rounded-lg border border-input bg-background font-bold focus:outline-none focus:ring-1 focus:ring-teal-500"
                                  placeholder="e.g. 15000"
                                />
                              </div>
                              <button
                                onClick={updateStaffSalary}
                                disabled={saving}
                                className="px-4 py-1.5 text-xs font-bold rounded-lg bg-teal-700 text-white hover:bg-teal-800 flex items-center gap-1 cursor-pointer"
                              >
                                {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />} Save &amp; Recalculate
                              </button>
                              <button
                                onClick={() => setEditingSalary(false)}
                                className="px-3 py-1.5 text-xs font-bold rounded-lg border border-border hover:bg-muted cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        )}
                          </>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CREDENTIAL RESULT MODAL */}
      {credentialNotice && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-start justify-between gap-3 border-b border-border pb-4">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-500/10 text-teal-700">
                  <KeyRound className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-foreground">Employee Login Credentials</h3>
                  <p className="mt-1 text-[11px] font-semibold text-muted-foreground">
                    Share only if email delivery fails. This password is shown here once.
                  </p>
                </div>
              </div>
              <button onClick={() => setCredentialNotice(null)} className="rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-foreground">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div className="rounded-lg border border-border bg-muted/30 p-3">
                <div className="text-[10px] font-bold uppercase text-muted-foreground">Login Email</div>
                <div className="mt-1 break-all font-black text-foreground">{credentialNotice.email}</div>
              </div>
              <div className="rounded-lg border border-teal-500/25 bg-teal-500/10 p-3">
                <div className="text-[10px] font-bold uppercase text-teal-700">Temporary Password</div>
                <div className="mt-1 font-mono text-base font-black text-teal-800">{credentialNotice.temporaryPassword}</div>
              </div>
              <div className="rounded-lg border border-border bg-muted/30 p-3">
                <div className="text-[10px] font-bold uppercase text-muted-foreground">Login Link</div>
                <div className="mt-1 break-all font-bold text-foreground">{credentialNotice.loginUrl}</div>
              </div>
              <div className={cn(
                'rounded-lg border p-3 font-bold',
                credentialNotice.emailSent
                  ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700'
                  : 'border-amber-500/25 bg-amber-500/10 text-amber-700'
              )}>
                {credentialNotice.emailSent ? 'Email job queued for delivery.' : 'Email was not queued. Check SMTP settings and share manually.'}
              </div>
            </div>

            <div className="mt-5 flex justify-end">
              <button onClick={() => setCredentialNotice(null)} className="rounded-lg bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-800">
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* OVERTIME / FINE MODAL */}
      {adjustmentModal && adjustmentEmployee && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={saveAdjustment}
            className="w-full max-w-md bg-card border border-border rounded-2xl p-6 space-y-5 shadow-2xl animate-in zoom-in-95 duration-200"
          >
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="text-sm font-extrabold text-foreground">
                  {adjustmentModal.kind === 'OVERTIME' ? 'Add Overtime' : 'Add Fine'}
                </h3>
                <p className="text-[11px] font-semibold text-muted-foreground mt-0.5">
                  {adjustmentEmployee.name} - {formatDay(adjustmentModal.date)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAdjustmentModal(null)}
                className="text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 rounded-xl border border-border bg-muted/20 p-1">
              {[
                { key: 'HOURS' as AdjustmentMode, label: 'Hours' },
                { key: 'AMOUNT' as AdjustmentMode, label: 'Fixed Amount' },
              ].map((mode) => (
                <button
                  key={mode.key}
                  type="button"
                  onClick={() => setAdjustmentMode(mode.key)}
                  className={cn(
                    'h-9 rounded-lg text-xs font-black transition-colors cursor-pointer',
                    adjustmentMode === mode.key
                      ? adjustmentModal.kind === 'OVERTIME'
                        ? 'bg-teal-700 text-white'
                        : 'bg-rose-600 text-white'
                      : 'text-muted-foreground hover:bg-background'
                  )}
                >
                  {mode.label}
                </button>
              ))}
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-foreground block">
                {adjustmentMode === 'HOURS'
                  ? `${adjustmentModal.kind === 'OVERTIME' ? 'Overtime' : 'Fine'} Hours`
                  : 'Fixed Amount'}
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                autoFocus
                value={adjustmentValue}
                onChange={(e) => setAdjustmentValue(Number(e.target.value))}
                placeholder={adjustmentMode === 'HOURS' ? 'e.g. 2.5' : 'e.g. 500'}
                className="w-full h-11 px-3 rounded-lg border border-input bg-background text-sm font-bold focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div className="rounded-xl border border-border bg-muted/30 p-4 text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-muted-foreground">Hourly salary rate</span>
                <span className="font-black text-foreground">INR {fmt(adjustmentHourlyRate)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-semibold text-muted-foreground">
                  {adjustmentModal.kind === 'OVERTIME' ? 'Will add in salary' : 'Will deduct from salary'}
                </span>
                <span className={cn('font-black', adjustmentModal.kind === 'OVERTIME' ? 'text-emerald-600' : 'text-rose-600')}>
                  INR {fmt(adjustmentAmountPreview)}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-border">
              <button
                type="button"
                onClick={() => setAdjustmentModal(null)}
                className="px-4 py-2 rounded-lg border border-input text-xs font-bold hover:bg-muted cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!!marking || adjustmentValue <= 0}
                className={cn(
                  'px-5 py-2 rounded-lg text-white text-xs font-bold disabled:opacity-60 flex items-center gap-2 cursor-pointer',
                  adjustmentModal.kind === 'OVERTIME' ? 'bg-teal-700 hover:bg-teal-800' : 'bg-rose-600 hover:bg-rose-700'
                )}
              >
                {!!marking && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <Save className="w-3.5 h-3.5" />
                Save
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MAKE PAYMENT MODAL */}
      {showPayModal && selectedEmp && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleStaffPayment} className="w-full max-w-2xl bg-card border border-border rounded-2xl p-6 space-y-5 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-foreground">Make Payment</h3>
              <button type="button" onClick={() => setShowPayModal(false)} className="w-9 h-9 rounded-lg border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground inline-flex items-center justify-center cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {([
                { key: 'OUT' as StaffPaymentDirection, label: 'Payment Out', icon: 'up' },
                { key: 'IN' as StaffPaymentDirection, label: 'Payment In', icon: 'down' },
              ]).map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => {
                    setStaffPaymentDirection(opt.key);
                    if (opt.key === 'IN') {
                      setStaffPaymentType('OTHER');
                      setSelectedPaymentPayrollId('');
                    } else if (staffPaymentType === 'SALARY' && selectedEmp) {
                      void loadPaymentPayrolls(selectedEmp.id, currentPayroll?.id);
                    }
                  }}
                  className={cn(
                    'px-3 py-2 rounded-lg border text-xs font-black inline-flex items-center gap-2 cursor-pointer transition-colors',
                    staffPaymentDirection === opt.key
                      ? opt.key === 'OUT'
                        ? 'bg-teal-500/10 text-teal-700 border-teal-500/30'
                        : 'bg-emerald-500/10 text-emerald-700 border-emerald-500/30'
                      : 'border-input bg-card text-muted-foreground hover:bg-muted'
                  )}
                >
                  <span className="w-4 h-4 rounded-full border flex items-center justify-center">{staffPaymentDirection === opt.key ? 'x' : ''}</span>
                  <span>{opt.key === 'OUT' ? 'OUT' : 'IN'}</span>
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-bold text-muted-foreground block mb-1">Bank Account</label>
                <select value={selectedPayBank} onChange={(e) => setSelectedPayBank(e.target.value)} className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:outline-none" required>
                  {banks.length === 0 && <option value="">No bank accounts</option>}
                  {banks.map((b) => <option key={b.id} value={b.id}>{b.accountName} - INR {fmt(b.balance)}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-muted-foreground block mb-1">Employee</label>
                <select value={selectedEmp.id} disabled className="w-full h-10 px-3 rounded-lg border border-input bg-muted/40 text-xs font-semibold focus:outline-none">
                  <option value={selectedEmp.id}>{selectedEmp.name}</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-muted-foreground block mb-1">Payment Type</label>
                <select
                  value={staffPaymentDirection === 'IN' ? 'OTHER' : staffPaymentType}
                  onChange={(e) => {
                    const nextType = e.target.value as StaffPaymentType;
                    setStaffPaymentType(nextType);
                    if (nextType === 'SALARY' && selectedEmp) {
                      void loadPaymentPayrolls(selectedEmp.id, currentPayroll?.id);
                    } else {
                      setSelectedPaymentPayrollId('');
                      setPaymentPayrolls([]);
                      setStaffPaymentAmount(0);
                    }
                  }}
                  disabled={staffPaymentDirection === 'IN'}
                  className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:outline-none disabled:bg-muted/40"
                >
                  {staffPaymentDirection === 'OUT' && <option value="SALARY">Salary</option>}
                  {staffPaymentDirection === 'OUT' && <option value="ADVANCE">Advance / Loan</option>}
                  <option value="OTHER">Other</option>
                </select>
              </div>
              {staffPaymentDirection === 'OUT' && staffPaymentType === 'SALARY' && (
                <div>
                  <label className="text-xs font-bold text-muted-foreground block mb-1">Payroll</label>
                  <select
                    value={selectedPaymentPayrollId}
                    onChange={(e) => {
                      const payrollId = e.target.value;
                      const payroll = paymentPayrolls.find((item) => item.id === payrollId);
                      setSelectedPaymentPayrollId(payrollId);
                      setStaffPaymentAmount(payroll ? getPayrollBalance(payroll) : 0);
                    }}
                    disabled={loadingPaymentPayrolls || paymentPayrolls.length === 0}
                    className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:outline-none disabled:bg-muted/40"
                    required
                  >
                    {loadingPaymentPayrolls && <option value="">Loading payrolls...</option>}
                    {!loadingPaymentPayrolls && paymentPayrolls.length === 0 && <option value="">No payroll found</option>}
                    {paymentPayrolls.map((payroll) => (
                      <option key={payroll.id} value={payroll.id} disabled={getPayrollBalance(payroll) <= 0}>
                        {formatPayrollOption(payroll)}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className="text-xs font-bold text-muted-foreground block mb-1">
                  {staffPaymentType === 'SALARY' && staffPaymentDirection === 'OUT' ? 'Salary Amount' : 'Amount'}
                </label>
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  value={staffPaymentAmount || ''}
                  onChange={(e) => setStaffPaymentAmount(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:outline-none"
                  placeholder="Amount"
                  required
                />
              </div>
              {selectedPaymentPayroll && staffPaymentDirection === 'OUT' && staffPaymentType === 'SALARY' && (
                <div className="sm:col-span-2 rounded-lg border border-border bg-muted/30 p-3 text-xs flex items-center justify-between">
                  <span className="font-semibold text-muted-foreground">Outstanding salary</span>
                  <span className="font-black text-foreground">INR {fmt(getPayrollBalance(selectedPaymentPayroll))}</span>
                </div>
              )}
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-muted-foreground block mb-1">Note</label>
                <input value={staffPaymentNote} onChange={(e) => setStaffPaymentNote(e.target.value)} className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-medium focus:outline-none" placeholder="Optional" />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
              <button type="button" onClick={() => setShowPayModal(false)} className="px-4 py-2 rounded-lg border border-input text-xs font-bold hover:bg-muted cursor-pointer">Cancel</button>
              <button
                type="submit"
                disabled={payingPayroll || !selectedPayBank || staffPaymentAmount <= 0 || (staffPaymentDirection === 'OUT' && staffPaymentType === 'SALARY' && !selectedPaymentPayrollId)}
                className="px-5 py-2 rounded-lg bg-teal-700 text-white text-xs font-bold hover:bg-teal-800 disabled:opacity-60 flex items-center gap-2 cursor-pointer"
              >
                {payingPayroll && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <CreditCard className="w-3.5 h-3.5" /> Save Payment
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ADD STAFF MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-3xl bg-card border border-border rounded-2xl shadow-2xl animate-in zoom-in-95 duration-200 flex flex-col max-h-[92vh]">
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
                  <div className="grid grid-cols-3 gap-3">
                    <div>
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
                      <label className="text-xs font-bold text-foreground block mb-1">Salary (INR)</label>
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
                  <div className="grid grid-cols-3 gap-3">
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
                    <div className="col-span-3">
                      <label className="text-xs font-bold text-foreground block mb-1">Address</label>
                      <input value={fAddress} onChange={(e) => setFAddress(e.target.value)} placeholder="Plot 42, Sector 18"
                        className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:ring-2 focus:ring-teal-500 focus:outline-none" />
                    </div>
                    <div className="col-span-3 pt-2 border-t border-border">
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
                    <div className="col-span-2">
                      <label className="text-xs font-bold text-foreground block mb-1">Panel Login</label>
                      <div className="min-h-10 rounded-lg border border-teal-500/25 bg-teal-500/10 px-3 py-2 text-xs font-semibold text-teal-700">
                        A random temporary password will be generated and sent to the employee email after save.
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-3 p-5 border-t border-border shrink-0">
                {addStep === 2 ? (
                  <button type="button" onClick={() => setAddStep(1)} className="px-4 py-2 rounded-lg border border-input text-xs font-bold hover:bg-muted cursor-pointer">
                    Back
                  </button>
                ) : (
                  <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 rounded-lg border border-input text-xs font-bold hover:bg-muted cursor-pointer">
                    Cancel
                  </button>
                )}
                <button type="submit" disabled={saving}
                  className="px-5 py-2 rounded-lg bg-teal-700 text-white text-xs font-bold hover:bg-teal-800 disabled:opacity-60 flex items-center gap-2 cursor-pointer">
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {addStep === 1 ? 'Next: Address & Bank ->' : 'Save Employee'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}


