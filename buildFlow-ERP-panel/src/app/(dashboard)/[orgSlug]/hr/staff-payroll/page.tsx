'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { HrSubmoduleNav } from '@/components/hr/hr-submodule-nav';
import { 
  Users, ChevronLeft, ChevronRight, Settings, Download, ChevronDown, MoreVertical, X, Plus, Search,
  CheckCircle2, AlertCircle, Clock, Calendar, Landmark, CreditCard, FileText, ArrowUpRight, ShieldCheck, DollarSign
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface StaffMember {
  id: string;
  empCode: string;
  name: string;
  designation: string;
  department: string;
  phone: string;
  email: string;
  salaryBasis: 'MONTHLY' | 'DAILY' | 'HOURLY';
  monthlySalary: number;
  dailyWorkHours: number;
  lastMonthDue: number;
  balance: number; // Balance payable
  advanceBalance: number; // Active advance outstanding
  statusToday: 'P' | 'A' | 'HD' | 'PL' | 'SL' | 'WO';
  attendanceHistory: Record<string, { status: 'P' | 'A' | 'HD' | 'PL' | 'SL' | 'WO'; overtimeHours?: number; fineAmount?: number }>;
  joiningDate: string;
  country: string;
  state: string;
  city: string;
  address: string;
  bankName: string;
  accountNumber: string;
  ifscCode: string;
  upiId: string;
}

const INITIAL_STAFF: StaffMember[] = [
  {
    id: 'st-1',
    empCode: 'EMP-001',
    name: 'Sneha',
    designation: 'Frontend developer',
    department: 'Development Department',
    phone: '6958473698',
    email: 'sneha@buildflow.io',
    salaryBasis: 'MONTHLY',
    monthlySalary: 65000,
    dailyWorkHours: 8,
    lastMonthDue: 0,
    balance: 19032.22,
    advanceBalance: 0,
    statusToday: 'P',
    attendanceHistory: {
      '2026-07-31': { status: 'A' },
      '2026-07-30': { status: 'P', overtimeHours: 2 },
      '2026-07-29': { status: 'P' },
      '2026-07-28': { status: 'HD' },
      '2026-07-27': { status: 'PL' },
      '2026-07-26': { status: 'WO' },
      '2026-07-25': { status: 'P' },
      '2026-07-24': { status: 'P' },
    },
    joiningDate: '2024-02-15',
    country: 'India',
    state: 'Maharashtra',
    city: 'Mumbai',
    address: 'B-402 Silicon Heights, Andheri West',
    bankName: 'State Bank of India',
    accountNumber: '1020304050',
    ifscCode: 'SBIN0004921',
    upiId: 'sneha@sbi'
  },
  {
    id: 'st-2',
    empCode: 'EMP-002',
    name: 'Manish Kumar Bachgaiya',
    designation: 'Marketing Specialist',
    department: 'Marketing',
    phone: '8094083700',
    email: 'manish@buildflow.io',
    salaryBasis: 'MONTHLY',
    monthlySalary: 45000,
    dailyWorkHours: 7.5,
    lastMonthDue: 0,
    balance: 859.50,
    advanceBalance: 5000,
    statusToday: 'P',
    attendanceHistory: {
      '2026-07-31': { status: 'P' },
      '2026-07-30': { status: 'P' },
      '2026-07-29': { status: 'P' },
      '2026-07-28': { status: 'P' },
    },
    joiningDate: '2024-05-10',
    country: 'India',
    state: 'Delhi',
    city: 'New Delhi',
    address: '12 Commercial Street, Connaught Place',
    bankName: 'HDFC Bank',
    accountNumber: '5010023491',
    ifscCode: 'HDFC0000124',
    upiId: 'manish@hdfc'
  },
  {
    id: 'st-3',
    empCode: 'EMP-003',
    name: 'Mohan Lal Satwaniya',
    designation: 'Marketing Lead',
    department: 'Marketing',
    phone: '7014931197',
    email: 'mohan@buildflow.io',
    salaryBasis: 'MONTHLY',
    monthlySalary: 52000,
    dailyWorkHours: 8,
    lastMonthDue: 0,
    balance: 818.85,
    advanceBalance: 0,
    statusToday: 'P',
    attendanceHistory: {
      '2026-07-31': { status: 'P' },
      '2026-07-30': { status: 'P' },
      '2026-07-29': { status: 'P' },
    },
    joiningDate: '2023-11-01',
    country: 'India',
    state: 'Karnataka',
    city: 'Bengaluru',
    address: '88 Harbour View Rd, Indiranagar',
    bankName: 'ICICI Bank',
    accountNumber: '0012059312',
    ifscCode: 'ICIC0000912',
    upiId: 'mohan@icici'
  },
  {
    id: 'st-4',
    empCode: 'EMP-004',
    name: 'Mukesh Kumar',
    designation: 'Site Operations Lead',
    department: 'Operations',
    phone: '7665657313',
    email: 'mukesh@buildflow.io',
    salaryBasis: 'MONTHLY',
    monthlySalary: 58000,
    dailyWorkHours: 8,
    lastMonthDue: 0,
    balance: 6415.67,
    advanceBalance: 10000,
    statusToday: 'A',
    attendanceHistory: {
      '2026-07-31': { status: 'P' },
      '2026-07-30': { status: 'A' },
      '2026-07-29': { status: 'A' },
    },
    joiningDate: '2024-01-20',
    country: 'India',
    state: 'Telangana',
    city: 'Hyderabad',
    address: '55 Station Rd, HITECH City',
    bankName: 'Axis Bank',
    accountNumber: '91201004921',
    ifscCode: 'UTIB0000310',
    upiId: 'mukesh@axis'
  },
  {
    id: 'st-5',
    empCode: 'EMP-005',
    name: 'Tanisha Joram',
    designation: 'HR Coordinator',
    department: 'Human Resources',
    phone: '9024990979',
    email: 'tanisha@buildflow.io',
    salaryBasis: 'MONTHLY',
    monthlySalary: 48000,
    dailyWorkHours: 8,
    lastMonthDue: 0,
    balance: 250.83,
    advanceBalance: 0,
    statusToday: 'P',
    attendanceHistory: {
      '2026-07-31': { status: 'P' },
      '2026-07-30': { status: 'P' },
      '2026-07-29': { status: 'P' },
    },
    joiningDate: '2024-04-01',
    country: 'India',
    state: 'Delhi',
    city: 'New Delhi',
    address: '109 Park Avenue, Vasant Vihar',
    bankName: 'Kotak Mahindra Bank',
    accountNumber: '8812003912',
    ifscCode: 'KKBK0000812',
    upiId: 'tanisha@kotak'
  },
];

export default function StaffPayrollSubmodulePage() {
  const [staffList, setStaffList] = useState<StaffMember[]>(INITIAL_STAFF);
  const [selectedStaff, setSelectedStaff] = useState<StaffMember | null>(null);
  const [staffSubTab, setStaffSubTab] = useState<'attendance' | 'payroll' | 'transactions' | 'details'>('attendance');
  const [selectedDateStr, setSelectedDateStr] = useState('2026-07-29');

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState('');

  // Payment Modal State
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentType, setPaymentType] = useState<'SALARY' | 'ADVANCE'>('SALARY');
  const [selectedBankAcc, setSelectedBankAcc] = useState('sbi');
  const [paymentAmount, setPaymentAmount] = useState<number>(0);
  const [paymentDetails, setPaymentDetails] = useState('');
  const [paymentSuccessMsg, setPaymentSuccessMsg] = useState('');

  // Overtime / Fine Modal State
  const [showOtModal, setShowOtModal] = useState(false);
  const [otTargetStaff, setOtTargetStaff] = useState<StaffMember | null>(null);
  const [overtimeHours, setOvertimeHours] = useState<number>(0);
  const [fineAmount, setFineAmount] = useState<number>(0);

  // Month selector for single staff detail
  const [selectedMonthYear, setSelectedMonthYear] = useState('July 2026');

  // Attendance summary counts for selected date
  const countsToday = staffList.reduce(
    (acc, st) => {
      const status = st.attendanceHistory[selectedDateStr]?.status || st.statusToday;
      if (status === 'P') acc.present++;
      else if (status === 'A') acc.absent++;
      else if (status === 'HD') acc.halfDay++;
      else if (status === 'PL') acc.paidLeave++;
      else if (status === 'WO') acc.weeklyOff++;
      return acc;
    },
    { present: 0, absent: 0, halfDay: 0, paidLeave: 0, weeklyOff: 0 }
  );

  // Mark Daily Attendance
  const markAttendance = (staffId: string, status: 'P' | 'A' | 'HD' | 'PL' | 'SL' | 'WO') => {
    setStaffList((prev) =>
      prev.map((s) => {
        if (s.id === staffId) {
          const currentEntry = s.attendanceHistory[selectedDateStr] || {};
          return {
            ...s,
            statusToday: status,
            attendanceHistory: {
              ...s.attendanceHistory,
              [selectedDateStr]: { ...currentEntry, status },
            },
          };
        }
        return s;
      })
    );
  };

  // Handle Overtime/Fine Submit
  const handleOtFineSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!otTargetStaff) return;

    setStaffList((prev) =>
      prev.map((s) => {
        if (s.id === otTargetStaff.id) {
          const currentEntry = s.attendanceHistory[selectedDateStr] || { status: 'P' };
          return {
            ...s,
            attendanceHistory: {
              ...s.attendanceHistory,
              [selectedDateStr]: {
                ...currentEntry,
                overtimeHours,
                fineAmount,
              },
            },
          };
        }
        return s;
      })
    );

    setShowOtModal(false);
    setOtTargetStaff(null);
    setOvertimeHours(0);
    setFineAmount(0);
  };

  // Open Payment Modal for selected user
  const handleOpenPayment = (staff: StaffMember) => {
    setSelectedStaff(staff);
    setPaymentAmount(staff.balance > 0 ? staff.balance : staff.monthlySalary);
    setPaymentDetails(`Salary payment July 2026 for ${staff.name}`);
    setShowPaymentModal(true);
  };

  // Submit Payment
  const handlePaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStaff) return;

    if (paymentType === 'ADVANCE') {
      // Increase advance balance
      setStaffList((prev) =>
        prev.map((s) => {
          if (s.id === selectedStaff.id) {
            return {
              ...s,
              advanceBalance: s.advanceBalance + paymentAmount,
            };
          }
          return s;
        })
      );
      setPaymentSuccessMsg(`₹${paymentAmount.toLocaleString()} Advance issued to ${selectedStaff.name}! Updated Advance Outstanding: ₹${(selectedStaff.advanceBalance + paymentAmount).toLocaleString()}`);
    } else {
      // Salary payment -> clear balance or deduct advance
      setStaffList((prev) =>
        prev.map((s) => {
          if (s.id === selectedStaff.id) {
            const advDeducted = Math.min(s.advanceBalance, paymentAmount);
            return {
              ...s,
              balance: 0,
              advanceBalance: Math.max(0, s.advanceBalance - advDeducted),
            };
          }
          return s;
        })
      );
      setPaymentSuccessMsg(`₹${paymentAmount.toLocaleString()} Salary paid successfully to ${selectedStaff.name} via SBI Bank Account! OUT transaction recorded in Cash & Bank.`);
    }

    setTimeout(() => {
      setPaymentSuccessMsg('');
      setShowPaymentModal(false);
    }, 3000);
  };

  const filteredStaff = staffList.filter((s) =>
    s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.department.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.phone.includes(searchQuery)
  );

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <HrSubmoduleNav />
      {!selectedStaff ? (
        // MAIN STAFF ATTENDANCE & PAYROLL TABLE VIEW (Screenshot 1)
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-extrabold text-foreground">Staff Attendance & Payroll</h2>
              <p className="text-xs text-muted-foreground">Track daily staff presence, mark leaves, calculate overtime rates, and disburse monthly payroll.</p>
            </div>
            <button className="px-4 py-2 rounded-xl border border-input bg-card text-foreground text-xs font-bold hover:bg-muted transition-colors flex items-center gap-2">
              <Settings className="w-4 h-4 text-muted-foreground" />
              Attendance Settings
            </button>
          </div>

          {/* DATE SELECTOR & COUNTERS BAR */}
          <div className="p-4 rounded-2xl border border-border bg-card shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-3">
              <div className="flex items-center gap-2 font-bold text-sm text-foreground">
                <span>Wed, 29 Jul, 2026</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex items-center rounded-lg border border-border bg-background p-1 text-xs">
                  <button onClick={() => setSelectedDateStr('2026-07-28')} className="p-1 hover:bg-muted rounded">
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="px-3 font-semibold text-foreground">{selectedDateStr}</span>
                  <button onClick={() => setSelectedDateStr('2026-07-30')} className="p-1 hover:bg-muted rounded">
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
                <button
                  onClick={() => setSelectedDateStr('2026-07-29')}
                  className="px-3 py-1.5 rounded-lg bg-primary/10 text-primary text-xs font-bold hover:bg-primary/20"
                >
                  Today
                </button>
              </div>
            </div>

            {/* Attendance Status Counter Badges */}
            <div className="grid gap-3 grid-cols-2 sm:grid-cols-5">
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600">
                <span className="text-[10px] font-bold uppercase tracking-wider block">Present (P)</span>
                <span className="text-2xl font-black">{countsToday.present}</span>
              </div>
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600">
                <span className="text-[10px] font-bold uppercase tracking-wider block">Absent (A)</span>
                <span className="text-2xl font-black">{countsToday.absent}</span>
              </div>
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-600">
                <span className="text-[10px] font-bold uppercase tracking-wider block">Half day (HD)</span>
                <span className="text-2xl font-black">{countsToday.halfDay}</span>
              </div>
              <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-600">
                <span className="text-[10px] font-bold uppercase tracking-wider block">Paid Leave (PL)</span>
                <span className="text-2xl font-black">{countsToday.paidLeave}</span>
              </div>
              <div className="p-3 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-600">
                <span className="text-[10px] font-bold uppercase tracking-wider block">Weekly off (WO)</span>
                <span className="text-2xl font-black">{countsToday.weeklyOff}</span>
              </div>
            </div>
          </div>

          {/* SEARCH BAR */}
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-3 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search staff by name, phone, or department..."
              className="w-full h-10 pl-9 pr-4 rounded-xl border border-input bg-card text-xs font-medium focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          {/* STAFF TABLE */}
          <div className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-muted/60 text-muted-foreground font-bold uppercase text-[10px] border-b border-border">
                  <tr>
                    <th className="p-4">Staff Name</th>
                    <th className="p-4">Mobile Number</th>
                    <th className="p-4">Last Month Due</th>
                    <th className="p-4">Balance Payable</th>
                    <th className="p-4 text-center">Mark Attendance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredStaff.map((staff) => {
                    const status = staff.attendanceHistory[selectedDateStr]?.status || staff.statusToday;
                    return (
                      <tr
                        key={staff.id}
                        className="hover:bg-muted/40 transition-colors cursor-pointer"
                        onClick={() => setSelectedStaff(staff)}
                      >
                        <td className="p-4">
                          <div className="font-extrabold text-foreground text-sm hover:text-primary transition-colors">
                            {staff.name}
                          </div>
                          <div className="text-[11px] text-muted-foreground font-medium">
                            {staff.designation}
                          </div>
                        </td>
                        <td className="p-4 font-semibold text-foreground">{staff.phone}</td>
                        <td className="p-4 text-muted-foreground">{staff.lastMonthDue ? `₹ ${staff.lastMonthDue.toFixed(2)}` : '-'}</td>
                        <td className="p-4 font-bold text-rose-600">
                          ↑ ₹ {staff.balance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          {staff.advanceBalance > 0 && (
                            <span className="block text-[10px] text-amber-600 font-semibold">
                              (Advance: ₹{staff.advanceBalance.toLocaleString()})
                            </span>
                          )}
                        </td>
                        <td className="p-4 text-center" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => markAttendance(staff.id, 'P')}
                              className={cn(
                                "w-8 h-8 rounded-lg text-xs font-bold transition-all shadow-xs",
                                status === 'P'
                                  ? "bg-emerald-600 text-white shadow-emerald-500/20"
                                  : "bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20"
                              )}
                            >
                              P
                            </button>
                            <button
                              onClick={() => markAttendance(staff.id, 'A')}
                              className={cn(
                                "w-8 h-8 rounded-lg text-xs font-bold transition-all shadow-xs",
                                status === 'A'
                                  ? "bg-rose-600 text-white shadow-rose-500/20"
                                  : "bg-rose-500/10 text-rose-600 hover:bg-rose-500/20"
                              )}
                            >
                              A
                            </button>
                            
                            {/* Actions Dropdown Button */}
                            <div className="relative group">
                              <button className="w-8 h-8 rounded-lg border border-input bg-background flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted">
                                <MoreVertical className="w-4 h-4" />
                              </button>
                              <div className="hidden group-hover:block absolute right-0 top-9 z-20 w-44 bg-card border border-border rounded-xl shadow-xl p-1.5 space-y-1 text-left">
                                <button onClick={() => markAttendance(staff.id, 'HD')} className="w-full text-left px-3 py-1.5 rounded text-xs font-medium hover:bg-muted text-amber-600">
                                  Half Day (HD)
                                </button>
                                <button onClick={() => markAttendance(staff.id, 'PL')} className="w-full text-left px-3 py-1.5 rounded text-xs font-medium hover:bg-muted text-blue-600">
                                  Paid Leave (PL)
                                </button>
                                <button onClick={() => markAttendance(staff.id, 'SL')} className="w-full text-left px-3 py-1.5 rounded text-xs font-medium hover:bg-muted text-cyan-600">
                                  Short Leave (SL)
                                </button>
                                <button onClick={() => markAttendance(staff.id, 'WO')} className="w-full text-left px-3 py-1.5 rounded text-xs font-medium hover:bg-muted text-purple-600">
                                  Weekly Off (WO)
                                </button>
                                <button
                                  onClick={() => {
                                    setOtTargetStaff(staff);
                                    setShowOtModal(true);
                                  }}
                                  className="w-full text-left px-3 py-1.5 rounded text-xs font-bold hover:bg-muted text-primary border-t border-border mt-1"
                                >
                                  + Overtime / Fine
                                </button>
                              </div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        // SINGLE STAFF DETAIL PAGE VIEW (Screenshot 2)
        <div className="space-y-6">
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSelectedStaff(null)}
                className="p-2 rounded-xl border border-input bg-card hover:bg-muted text-foreground"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <div>
                <h2 className="text-xl font-black text-foreground">{selectedStaff.name}</h2>
                <p className="text-xs text-muted-foreground">{selectedStaff.designation} • {selectedStaff.department}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button className="px-4 py-2 rounded-xl border border-input bg-card text-foreground text-xs font-bold hover:bg-muted transition-colors flex items-center gap-2">
                <Download className="w-4 h-4 text-muted-foreground" />
                Download Salary Slip
              </button>
              <button
                onClick={() => handleOpenPayment(selectedStaff)}
                className="px-5 py-2.5 rounded-xl bg-teal-600 text-white text-xs font-bold hover:bg-teal-700 transition-all shadow-md flex items-center gap-2"
              >
                <CreditCard className="w-4 h-4" />
                Make Payment
              </button>
            </div>
          </div>

          {/* TWO COLUMN LAYOUT: Left Staff Selector, Right Submodules */}
          <div className="grid gap-6 lg:grid-cols-4">
            {/* Left Staff List Sidebar */}
            <div className="lg:col-span-1 rounded-2xl border border-border bg-card p-3 space-y-2 max-h-[600px] overflow-y-auto">
              <h4 className="text-xs font-bold text-muted-foreground uppercase px-2 mb-2">Staff Members</h4>
              {staffList.map((st) => (
                <div
                  key={st.id}
                  onClick={() => setSelectedStaff(st)}
                  className={cn(
                    "p-3 rounded-xl cursor-pointer transition-all border",
                    selectedStaff.id === st.id
                      ? "bg-teal-500/10 border-teal-500/40 font-bold"
                      : "bg-background border-border hover:border-muted-foreground/30"
                  )}
                >
                  <div className="text-xs font-extrabold text-foreground">{st.name}</div>
                  <div className="text-[11px] text-rose-600 font-semibold mt-0.5">
                    ↑ ₹ {st.balance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </div>
                </div>
              ))}
            </div>

            {/* Right Main Sub-tabs Content */}
            <div className="lg:col-span-3 space-y-6">
              {/* Sub-tab buttons */}
              <div className="flex items-center gap-2 bg-muted/60 p-1.5 rounded-xl border border-border w-fit">
                <button
                  onClick={() => setStaffSubTab('attendance')}
                  className={cn(
                    "px-4 py-2 text-xs font-bold rounded-lg transition-all",
                    staffSubTab === 'attendance'
                      ? "bg-card text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  Attendance
                </button>
                <button
                  onClick={() => setStaffSubTab('payroll')}
                  className={cn(
                    "px-4 py-2 text-xs font-bold rounded-lg transition-all",
                    staffSubTab === 'payroll'
                      ? "bg-card text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  Payroll
                </button>
                <button
                  onClick={() => setStaffSubTab('transactions')}
                  className={cn(
                    "px-4 py-2 text-xs font-bold rounded-lg transition-all",
                    staffSubTab === 'transactions'
                      ? "bg-card text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  Transactions
                </button>
                <button
                  onClick={() => setStaffSubTab('details')}
                  className={cn(
                    "px-4 py-2 text-xs font-bold rounded-lg transition-all",
                    staffSubTab === 'details'
                      ? "bg-card text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  Details
                </button>
              </div>

              {/* SUB-TAB 1: ATTENDANCE (Screenshot 2) */}
              {staffSubTab === 'attendance' && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between p-4 rounded-2xl border border-border bg-card">
                    <div className="text-base font-extrabold text-foreground">{selectedMonthYear}</div>
                    <div className="flex items-center gap-2">
                      <select
                        value={selectedMonthYear}
                        onChange={(e) => setSelectedMonthYear(e.target.value)}
                        className="h-9 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:outline-none"
                      >
                        <option value="July 2026">July 2026</option>
                        <option value="June 2026">June 2026</option>
                        <option value="May 2026">May 2026</option>
                      </select>
                    </div>
                  </div>

                  {/* Monthly summary statistics */}
                  <div className="grid gap-3 grid-cols-2 sm:grid-cols-5">
                    <div className="p-3 rounded-xl bg-card border border-border space-y-1">
                      <span className="text-[10px] font-bold text-muted-foreground uppercase">Present (P)</span>
                      <div className="text-xl font-black text-foreground">19</div>
                    </div>
                    <div className="p-3 rounded-xl bg-card border border-border space-y-1">
                      <span className="text-[10px] font-bold text-muted-foreground uppercase">Absent (A)</span>
                      <div className="text-xl font-black text-rose-600">1</div>
                    </div>
                    <div className="p-3 rounded-xl bg-card border border-border space-y-1">
                      <span className="text-[10px] font-bold text-muted-foreground uppercase">Half day (HD)</span>
                      <div className="text-xl font-black text-amber-600">1</div>
                    </div>
                    <div className="p-3 rounded-xl bg-card border border-border space-y-1">
                      <span className="text-[10px] font-bold text-muted-foreground uppercase">Paid Leave (PL)</span>
                      <div className="text-xl font-black text-blue-600">1</div>
                    </div>
                    <div className="p-3 rounded-xl bg-card border border-border space-y-1">
                      <span className="text-[10px] font-bold text-muted-foreground uppercase">Weekly off (WO)</span>
                      <div className="text-xl font-black text-purple-600">8</div>
                    </div>
                  </div>

                  {/* Date-wise Attendance log table */}
                  <div className="rounded-2xl border border-border bg-card overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-muted/60 text-muted-foreground font-bold uppercase text-[10px] border-b border-border">
                        <tr>
                          <th className="p-4">Date</th>
                          <th className="p-4 text-center">Attendance</th>
                          <th className="p-4 text-right">Menu</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {[
                          { date: 'Fri, 31 Jul, 2026', status: 'A' },
                          { date: 'Thu, 30 Jul, 2026', status: 'P', ot: 2 },
                          { date: 'Wed, 29 Jul, 2026', status: 'P' },
                          { date: 'Tue, 28 Jul, 2026', status: 'HD' },
                          { date: 'Mon, 27 Jul, 2026', status: 'PL' },
                          { date: 'Sun, 26 Jul, 2026', status: 'WO' },
                        ].map((row) => (
                          <tr key={row.date} className="hover:bg-muted/40 transition-colors">
                            <td className="p-4 font-bold text-foreground">
                              {row.date}
                              {row.ot && (
                                <span className="ml-2 px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-600">
                                  +{row.ot} hrs overtime
                                </span>
                              )}
                            </td>
                            <td className="p-4 text-center">
                              <span
                                className={cn(
                                  "px-3 py-1 rounded-md text-xs font-extrabold uppercase inline-block shadow-xs",
                                  row.status === 'P' && "bg-emerald-600 text-white",
                                  row.status === 'A' && "bg-rose-600 text-white",
                                  row.status === 'HD' && "bg-amber-500 text-white",
                                  row.status === 'PL' && "bg-blue-600 text-white",
                                  row.status === 'WO' && "bg-purple-600 text-white"
                                )}
                              >
                                {row.status === 'P' ? 'P' : row.status === 'A' ? 'A' : row.status === 'HD' ? 'HD' : row.status === 'PL' ? 'PL' : 'WO'}
                              </span>
                            </td>
                            <td className="p-4 text-right">
                              <button className="p-1 text-muted-foreground hover:text-foreground rounded">
                                <MoreVertical className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* SUB-TAB 2: PAYROLL */}
              {staffSubTab === 'payroll' && (
                <div className="space-y-6">
                  <div className="p-6 rounded-2xl border border-border bg-card shadow-sm space-y-6">
                    <div className="flex items-center justify-between border-b border-border pb-4">
                      <div>
                        <h3 className="text-base font-extrabold text-foreground">Monthly Payroll Calculation ({selectedMonthYear})</h3>
                        <p className="text-xs text-muted-foreground">Automated salary calculation accounting for attendance, overtime rate, fines, and advance deductions.</p>
                      </div>
                      <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-500/10 text-amber-600 border border-amber-500/30">
                        PAYROLL PENDING
                      </span>
                    </div>

                    {/* Salary Computation Breakdown */}
                    <div className="space-y-3 text-xs">
                      <div className="flex items-center justify-between py-2 border-b border-border">
                        <span className="text-muted-foreground font-semibold">Configured Monthly Base Salary</span>
                        <span className="font-bold text-foreground">₹ {selectedStaff.monthlySalary.toLocaleString('en-IN')}</span>
                      </div>

                      <div className="flex items-center justify-between py-2 border-b border-border">
                        <span className="text-emerald-600 font-semibold flex items-center gap-1.5">
                          <Plus className="w-3.5 h-3.5" /> Overtime Earnings (2 hrs @ ₹{(selectedStaff.monthlySalary / (30 * selectedStaff.dailyWorkHours)).toFixed(2)}/hr)
                        </span>
                        <span className="font-bold text-emerald-600">+ ₹ {((selectedStaff.monthlySalary / (30 * selectedStaff.dailyWorkHours)) * 2).toFixed(2)}</span>
                      </div>

                      <div className="flex items-center justify-between py-2 border-b border-border">
                        <span className="text-rose-600 font-semibold flex items-center gap-1.5">
                          Absent / Half-Day Deductions (1.5 days)
                        </span>
                        <span className="font-bold text-rose-600">- ₹ {((selectedStaff.monthlySalary / 30) * 1.5).toFixed(2)}</span>
                      </div>

                      {selectedStaff.advanceBalance > 0 && (
                        <div className="flex items-center justify-between py-2 border-b border-border bg-amber-500/10 p-3 rounded-lg border border-amber-500/20">
                          <span className="text-amber-600 font-extrabold flex items-center gap-1.5">
                            <AlertCircle className="w-4 h-4" /> Active Advance Balance Cut from Salary
                          </span>
                          <span className="font-extrabold text-amber-600">- ₹ {selectedStaff.advanceBalance.toLocaleString()}</span>
                        </div>
                      )}

                      <div className="flex items-center justify-between py-3 pt-4 border-t-2 border-border text-sm">
                        <span className="font-extrabold text-foreground">Net Salary Payable</span>
                        <span className="font-black text-primary text-base">
                          ₹ {(selectedStaff.monthlySalary - ((selectedStaff.monthlySalary / 30) * 1.5) - selectedStaff.advanceBalance).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-3 pt-2">
                      <button
                        onClick={() => handleOpenPayment(selectedStaff)}
                        className="px-6 py-2.5 rounded-xl bg-teal-600 text-white text-xs font-bold hover:bg-teal-700 transition-all shadow-md flex items-center gap-2"
                      >
                        <CreditCard className="w-4 h-4" />
                        Disburse Salary & Make Payment
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* SUB-TAB 3: TRANSACTIONS */}
              {staffSubTab === 'transactions' && (
                <div className="space-y-4">
                  <div className="rounded-2xl border border-border bg-card overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-muted/60 text-muted-foreground font-bold uppercase text-[10px] border-b border-border">
                        <tr>
                          <th className="p-4">Transaction Date</th>
                          <th className="p-4">Type</th>
                          <th className="p-4">Details</th>
                          <th className="p-4 text-right">Amount</th>
                          <th className="p-4 text-center">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        <tr className="hover:bg-muted/40">
                          <td className="p-4 font-bold text-foreground">7/29/2026</td>
                          <td className="p-4 font-bold text-emerald-600">Salary Payment</td>
                          <td className="p-4 text-muted-foreground">Salary payment 1 May - 31 May 2026</td>
                          <td className="p-4 text-right font-extrabold text-foreground">₹ 19,032.22</td>
                          <td className="p-4 text-center">
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600">PAID</span>
                          </td>
                        </tr>
                        {selectedStaff.advanceBalance > 0 && (
                          <tr className="hover:bg-muted/40">
                            <td className="p-4 font-bold text-foreground">7/15/2026</td>
                            <td className="p-4 font-bold text-amber-600">Advance Issued</td>
                            <td className="p-4 text-muted-foreground">Emergency advance disburse</td>
                            <td className="p-4 text-right font-extrabold text-amber-600">₹ {selectedStaff.advanceBalance.toLocaleString()}</td>
                            <td className="p-4 text-center">
                              <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-600">OUTSTANDING</span>
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* SUB-TAB 4: DETAILS */}
              {staffSubTab === 'details' && (
                <div className="p-6 rounded-2xl border border-border bg-card shadow-sm space-y-6 text-xs">
                  <h3 className="text-base font-extrabold text-foreground border-b border-border pb-3">Complete Profile & Bank Routing Information</h3>
                  
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <span className="text-muted-foreground font-semibold block">Employee Code</span>
                      <span className="font-extrabold text-foreground">{selectedStaff.empCode}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground font-semibold block">Joining Date</span>
                      <span className="font-bold text-foreground">{selectedStaff.joiningDate}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground font-semibold block">Address Location</span>
                      <span className="font-semibold text-foreground">{selectedStaff.address}, {selectedStaff.city}, {selectedStaff.state}, {selectedStaff.country}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground font-semibold block">Bank Account Routing</span>
                      <span className="font-semibold text-foreground">{selectedStaff.bankName} • A/C: {selectedStaff.accountNumber} ({selectedStaff.ifscCode})</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MAKE PAYMENT MODAL */}
      {showPaymentModal && selectedStaff && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-card border border-border rounded-2xl p-6 space-y-5 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="text-base font-extrabold text-foreground">Make Employee Payment</h3>
                <p className="text-xs text-muted-foreground">Disburse salary or issue advance to {selectedStaff.name}.</p>
              </div>
              <button onClick={() => setShowPaymentModal(false)} className="text-muted-foreground hover:text-foreground font-bold">✕</button>
            </div>

            {paymentSuccessMsg ? (
              <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 text-xs font-bold space-y-2 text-center animate-in fade-in">
                <CheckCircle2 className="w-8 h-8 mx-auto" />
                <p>{paymentSuccessMsg}</p>
              </div>
            ) : (
              <form onSubmit={handlePaymentSubmit} className="space-y-4">
                <div>
                  <label className="text-xs font-bold text-foreground block mb-1">Payment Mode</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setPaymentType('SALARY');
                        setPaymentAmount(selectedStaff.balance > 0 ? selectedStaff.balance : selectedStaff.monthlySalary);
                      }}
                      className={cn(
                        "py-2 px-3 rounded-lg text-xs font-bold border transition-all",
                        paymentType === 'SALARY' ? "bg-teal-600 text-white border-teal-600 shadow-sm" : "border-input hover:bg-muted"
                      )}
                    >
                      Salary Payment
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPaymentType('ADVANCE');
                        setPaymentAmount(5000);
                      }}
                      className={cn(
                        "py-2 px-3 rounded-lg text-xs font-bold border transition-all",
                        paymentType === 'ADVANCE' ? "bg-amber-600 text-white border-amber-600 shadow-sm" : "border-input hover:bg-muted"
                      )}
                    >
                      Issue Advance
                    </button>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-foreground block mb-1">Select Bank Account</label>
                  <select
                    value={selectedBankAcc}
                    onChange={(e) => setSelectedBankAcc(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:outline-none"
                  >
                    <option value="sbi">State Bank of India (sbi) - ₹49,86,027.31 available</option>
                    <option value="hdfc">HDFC Corporate Bank - ₹12,50,000.00 available</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-foreground block mb-1">Payment Amount (₹)</label>
                  <input
                    type="number"
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:ring-2 focus:ring-primary focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-foreground block mb-1">Notes / Transaction Details</label>
                  <input
                    type="text"
                    value={paymentDetails}
                    onChange={(e) => setPaymentDetails(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-medium focus:ring-2 focus:ring-primary focus:outline-none"
                    placeholder="Salary payment July 2026"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
                  <button
                    type="button"
                    onClick={() => setShowPaymentModal(false)}
                    className="px-4 py-2 rounded-lg border border-input text-xs font-bold hover:bg-muted"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-lg bg-teal-600 text-white text-xs font-bold hover:bg-teal-700"
                  >
                    Confirm & Execute Transaction
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* OVERTIME / FINE MODAL */}
      {showOtModal && otTargetStaff && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-card border border-border rounded-2xl p-6 space-y-5 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-base font-extrabold text-foreground">Log Overtime / Fine - {otTargetStaff.name}</h3>
              <button onClick={() => setShowOtModal(false)} className="text-muted-foreground hover:text-foreground font-bold">✕</button>
            </div>

            <form onSubmit={handleOtFineSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-foreground block mb-1">Overtime Hours (hrs)</label>
                <input
                  type="number"
                  value={overtimeHours}
                  onChange={(e) => setOvertimeHours(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:ring-2 focus:ring-primary focus:outline-none"
                  min="0"
                  max="12"
                  step="0.5"
                />
                <span className="text-[11px] text-muted-foreground mt-1 block">
                  Hourly Rate: ₹{(otTargetStaff.monthlySalary / (30 * otTargetStaff.dailyWorkHours)).toFixed(2)}/hr. Estimated Addition: <strong className="text-emerald-600">₹{((otTargetStaff.monthlySalary / (30 * otTargetStaff.dailyWorkHours)) * overtimeHours).toFixed(2)}</strong>
                </span>
              </div>

              <div>
                <label className="text-xs font-bold text-foreground block mb-1">Fine Deduction Amount (₹)</label>
                <input
                  type="number"
                  value={fineAmount}
                  onChange={(e) => setFineAmount(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:ring-2 focus:ring-primary focus:outline-none"
                  min="0"
                  step="50"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setShowOtModal(false)}
                  className="px-4 py-2 rounded-lg border border-input text-xs font-bold hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90"
                >
                  Save Overtime / Fine
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
