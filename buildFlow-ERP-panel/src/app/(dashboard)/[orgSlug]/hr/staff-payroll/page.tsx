'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { HrSubmoduleNav } from '@/components/hr/hr-submodule-nav';
import {
  BadgeIndianRupee,
  Banknote,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  Download,
  FileText,
  Loader2,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { cn } from '@/lib/utils';

type Employee = {
  id: string;
  employeeCode: string;
  name: string;
  email: string;
  phone?: string | null;
  salary?: string | number;
  salaryBasis?: string;
  joiningDate?: string;
  status?: string;
  advanceBalance?: string | number;
  department?: { name: string } | null;
  designation?: { title: string } | null;
  role?: { name: string } | null;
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
  employee?: Employee;
  presentDays?: number;
  absentDays?: number;
  halfDays?: number;
  paidLeaves?: number;
  weeklyOffs?: number;
  fineDeductions?: string | number;
  absentDeductionTotal?: string | number;
  halfDayDeductionTotal?: string | number;
  paidLeaveDeductions?: string | number;
  otherDeductions?: string | number;
};

type Loan = {
  id: string;
  employeeId: string;
  totalAmount: string | number;
  outstandingBalance: string | number;
  monthlyEmi: string | number;
  status: string;
  employee?: Employee;
};

type BankAccount = {
  id: string;
  accountName: string;
  bankName: string;
  balance: string | number;
};

type BankTransaction = {
  id: string;
  partyName: string;
  details: string;
  type: string;
  category?: string | null;
  amount: string | number;
  transactionDate: string;
  employee?: Employee | null;
  payroll?: Payroll | null;
};

type AttendanceSettings = {
  general?: { companyTimezone?: string };
  payroll?: Record<string, any>;
};

const tabs = [
  'Overview',
  'Employees',
  'Payroll Runs',
  'Salary Components',
  'Loans',
  'Salary Advances',
  'Bonuses',
  'Deductions',
  'Payslips',
  'Payment History',
  'Reports',
  'Payroll Settings',
];

const monthName = new Intl.DateTimeFormat('en-US', { month: 'long' });

function money(value: string | number | null | undefined) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(Number(value || 0));
}

function getCompanyDate(timeZone = 'Asia/Kolkata') {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return {
    year: Number(values.year),
    month: Number(values.month),
    date: `${values.year}-${values.month}-${values.day}`,
  };
}

function statusClass(status?: string) {
  switch (status) {
    case 'PAID': return 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20';
    case 'APPROVED': return 'bg-blue-500/10 text-blue-600 border-blue-500/20';
    case 'GENERATED': return 'bg-amber-500/10 text-amber-600 border-amber-500/20';
    case 'DRAFT': return 'bg-slate-500/10 text-slate-600 border-slate-500/20';
    default: return 'bg-muted text-muted-foreground border-border';
  }
}

async function readJson(response: Response) {
  const payload = await response.json().catch(() => null);
  if (!response.ok || payload?.success === false) {
    throw new Error(payload?.error?.message || payload?.message || 'Request failed');
  }
  return payload?.data ?? payload;
}

export default function StaffPayrollSubmodulePage() {
  const [activeTab, setActiveTab] = useState('Overview');
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [payrolls, setPayrolls] = useState<Payroll[]>([]);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [banks, setBanks] = useState<BankAccount[]>([]);
  const [transactions, setTransactions] = useState<BankTransaction[]>([]);
  const [settings, setSettings] = useState<AttendanceSettings>({});
  const [selectedBankId, setSelectedBankId] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const companyDate = getCompanyDate(settings.general?.companyTimezone || 'Asia/Kolkata');
  const payrollByEmployee = useMemo(() => new Map(payrolls.map((payroll) => [payroll.employeeId, payroll])), [payrolls]);
  const filteredEmployees = employees.filter((employee) => {
    const term = searchQuery.trim().toLowerCase();
    if (!term) return true;
    return [
      employee.employeeCode,
      employee.name,
      employee.email,
      employee.phone || '',
      employee.department?.name || '',
      employee.designation?.title || '',
      employee.role?.name || '',
    ].some((value) => value.toLowerCase().includes(term));
  });

  const summary = useMemo(() => {
    const grossSalary = payrolls.reduce((sum, payroll) => sum + Number(payroll.basicSalary || 0) + Number(payroll.allowances || 0), 0);
    const netSalary = payrolls.reduce((sum, payroll) => sum + Number(payroll.netSalary || 0), 0);
    const deductions = payrolls.reduce((sum, payroll) => sum + Number(payroll.deductions || 0), 0);
    const overtime = payrolls.reduce((sum, payroll) => sum + Number(payroll.overtimeAmount || 0), 0);
    const advances = payrolls.reduce((sum, payroll) => sum + Number(payroll.advanceDeducted || 0), 0);
    const loanOutstanding = loans.reduce((sum, loan) => sum + Number(loan.outstandingBalance || 0), 0);

    return {
      totalEmployees: employees.length,
      pendingPayroll: employees.filter((employee) => !payrollByEmployee.has(employee.id)).length,
      generatedPayroll: payrolls.filter((payroll) => payroll.status === 'GENERATED').length,
      approvedPayroll: payrolls.filter((payroll) => payroll.status === 'APPROVED').length,
      paidPayroll: payrolls.filter((payroll) => payroll.status === 'PAID').length,
      grossSalary,
      netSalary,
      deductions,
      overtime,
      advances,
      loanOutstanding,
      upcomingPayrollDate: settings.payroll?.monthlyPayrollDate || 1,
    };
  }, [employees, payrollByEmployee, payrolls, loans, settings.payroll]);

  const loadPayrollData = async () => {
    setLoading(true);
    setError('');
    try {
      const settingsData = await fetch('/api/hr/attendance/settings', { cache: 'no-store' }).then(readJson);
      const loadedCompanyDate = getCompanyDate(settingsData?.general?.companyTimezone || 'Asia/Kolkata');
      const [employeeData, payrollData, loanData, bankData, transactionData] = await Promise.all([
        fetch('/api/hr/employees', { cache: 'no-store' }).then(readJson),
        fetch(`/api/hr/payroll?month=${loadedCompanyDate.month}&year=${loadedCompanyDate.year}`, { cache: 'no-store' }).then(readJson),
        fetch('/api/hr/loans', { cache: 'no-store' }).then(readJson),
        fetch('/api/hr/banks', { cache: 'no-store' }).then(readJson),
        fetch('/api/hr/transactions', { cache: 'no-store' }).then(readJson),
      ]);

      const bankList = Array.isArray(bankData?.banks) ? bankData.banks : Array.isArray(bankData) ? bankData : [];
      setSettings(settingsData || {});
      setEmployees(Array.isArray(employeeData) ? employeeData : []);
      setPayrolls(Array.isArray(payrollData) ? payrollData : []);
      setLoans(Array.isArray(loanData) ? loanData : []);
      setBanks(bankList);
      setTransactions(Array.isArray(transactionData) ? transactionData : []);
      setSelectedBankId((current) => current || bankList?.[0]?.id || '');
    } catch (err: any) {
      setError(err.message || 'Failed to load payroll data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPayrollData();
  }, []);

  const generatePayroll = async (employeeId: string) => {
    setSaving(employeeId);
    setMessage('');
    setError('');
    try {
      await fetch('/api/hr/payroll/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ employeeId, month: companyDate.month, year: companyDate.year }),
      }).then(readJson);
      setMessage('Payroll generated from attendance, loans, advances and deductions');
      await loadPayrollData();
    } catch (err: any) {
      setError(err.message || 'Payroll generation failed');
    } finally {
      setSaving('');
    }
  };

  const generateMonthlyPayroll = async () => {
    const pending = employees.filter((employee) => employee.status !== 'TERMINATED');
    setSaving('monthly');
    setMessage('');
    setError('');
    try {
      await Promise.all(pending.map((employee) => fetch('/api/hr/payroll/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ employeeId: employee.id, month: companyDate.month, year: companyDate.year }),
      }).then(readJson)));
      setMessage(`Generated payroll for ${pending.length} employees`);
      await loadPayrollData();
    } catch (err: any) {
      setError(err.message || 'Monthly payroll generation failed');
    } finally {
      setSaving('');
    }
  };

  const markPaid = async (payroll: Payroll) => {
    if (!selectedBankId) {
      setError('Create an HR bank account before marking payroll as paid');
      return;
    }
    setSaving(`pay-${payroll.id}`);
    setMessage('');
    setError('');
    try {
      await fetch(`/api/hr/payroll/${payroll.id}/pay`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bankAccountId: selectedBankId, details: `Payroll payment ${payroll.month}/${payroll.year}` }),
      }).then(readJson);
      setMessage('Payroll payment saved to payment history');
      await loadPayrollData();
    } catch (err: any) {
      setError(err.message || 'Payroll payment failed');
    } finally {
      setSaving('');
    }
  };

  const cards = [
    { label: 'Total Employees', value: summary.totalEmployees, icon: Users },
    { label: 'Payroll Month', value: `${monthName.format(new Date(companyDate.year, companyDate.month - 1))} ${companyDate.year}`, icon: ClipboardList },
    { label: 'Pending Payroll', value: summary.pendingPayroll, icon: RefreshCw },
    { label: 'Generated Payroll', value: summary.generatedPayroll, icon: FileText },
    { label: 'Approved Payroll', value: summary.approvedPayroll, icon: ShieldCheck },
    { label: 'Paid Payroll', value: summary.paidPayroll, icon: CheckCircle2 },
    { label: 'Gross Salary', value: money(summary.grossSalary), icon: BadgeIndianRupee },
    { label: 'Net Salary', value: money(summary.netSalary), icon: Banknote },
    { label: 'Total Overtime', value: money(summary.overtime), icon: RefreshCw },
    { label: 'Total Deductions', value: money(summary.deductions), icon: CreditCard },
    { label: 'Total Loans', value: money(summary.loanOutstanding), icon: Banknote },
    { label: 'Total Advances', value: money(summary.advances), icon: CreditCard },
  ];

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <HrSubmoduleNav />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-foreground">Payroll</h2>
          <p className="text-xs text-muted-foreground">
            Database-driven payroll for {monthName.format(new Date(companyDate.year, companyDate.month - 1))} {companyDate.year}, using tenant attendance and company timezone.
          </p>
        </div>
        <button
          onClick={generateMonthlyPayroll}
          disabled={saving === 'monthly' || loading || employees.length === 0}
          className="inline-flex h-10 items-center gap-2 rounded-md bg-teal-700 px-4 text-xs font-black text-white shadow-sm hover:bg-teal-800 disabled:opacity-60"
        >
          {saving === 'monthly' ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
          Generate Monthly Payroll
        </button>
      </div>

      <div className="flex flex-wrap gap-2 rounded-lg border border-border bg-muted/50 p-1.5">
        {tabs.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={cn('rounded-md px-3 py-2 text-xs font-black transition', activeTab === tab ? 'bg-teal-700 text-white shadow-sm' : 'text-muted-foreground hover:bg-background hover:text-foreground')}
          >
            {tab}
          </button>
        ))}
      </div>

      {(message || error) && (
        <div className={cn('rounded-md border px-4 py-3 text-xs font-bold', error ? 'border-rose-500/30 bg-rose-500/10 text-rose-600' : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600')}>
          {error || message}
        </div>
      )}

      {loading ? (
        <div className="flex min-h-[360px] items-center justify-center rounded-lg border border-border bg-card text-xs font-bold text-muted-foreground">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Loading payroll data from PostgreSQL
        </div>
      ) : (
        <>
          {activeTab === 'Overview' && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {cards.map((card) => {
                  const Icon = card.icon;
                  return (
                    <div key={card.label} className="rounded-lg border border-border bg-card p-4 shadow-sm">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">{card.label}</span>
                        <Icon className="h-4 w-4 text-teal-700" />
                      </div>
                      <div className="mt-3 text-xl font-black text-foreground">{card.value}</div>
                    </div>
                  );
                })}
              </div>
              <div className="grid gap-4 lg:grid-cols-2">
                <section className="rounded-lg border border-border bg-card p-4 shadow-sm">
                  <h3 className="text-sm font-black text-foreground">Recent Payroll Activities</h3>
                  <div className="mt-4 divide-y divide-border">
                    {transactions.slice(0, 8).map((transaction) => (
                      <div key={transaction.id} className="flex items-center justify-between gap-4 py-3 text-xs">
                        <div>
                          <div className="font-black text-foreground">{transaction.partyName}</div>
                          <div className="text-muted-foreground">{transaction.details}</div>
                        </div>
                        <div className={cn('font-black', transaction.type === 'OUT' ? 'text-rose-600' : 'text-emerald-600')}>{money(transaction.amount)}</div>
                      </div>
                    ))}
                    {transactions.length === 0 && <div className="py-8 text-center text-xs font-bold text-muted-foreground">No payment activity found.</div>}
                  </div>
                </section>
                <section className="rounded-lg border border-border bg-card p-4 shadow-sm">
                  <h3 className="text-sm font-black text-foreground">Approval Queue</h3>
                  <div className="mt-4 divide-y divide-border">
                    {payrolls.filter((payroll) => payroll.status !== 'PAID').slice(0, 8).map((payroll) => (
                      <div key={payroll.id} className="flex items-center justify-between gap-4 py-3 text-xs">
                        <div>
                          <div className="font-black text-foreground">{payroll.employee?.name || 'Employee'}</div>
                          <div className="text-muted-foreground">Net salary {money(payroll.netSalary)}</div>
                        </div>
                        <span className={cn('rounded border px-2 py-1 text-[10px] font-black', statusClass(payroll.status))}>{payroll.status}</span>
                      </div>
                    ))}
                    {payrolls.filter((payroll) => payroll.status !== 'PAID').length === 0 && <div className="py-8 text-center text-xs font-bold text-muted-foreground">No pending approvals.</div>}
                  </div>
                </section>
              </div>
            </div>
          )}

          {(activeTab === 'Employees' || activeTab === 'Payroll Runs') && (
            <section className="space-y-4">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <input
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Search employees by code, name, role, department, phone or email"
                  className="h-10 w-full rounded-md border border-input bg-card pl-9 pr-3 text-xs font-bold outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div className="overflow-hidden rounded-lg border border-border bg-card shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[1120px] text-left text-xs">
                    <thead className="border-b border-border bg-muted/60 text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                      <tr>
                        <th className="p-4">Employee</th>
                        <th className="p-4">Department</th>
                        <th className="p-4">Role</th>
                        <th className="p-4">Joining Date</th>
                        <th className="p-4 text-right">Salary</th>
                        <th className="p-4">Payroll Status</th>
                        <th className="p-4 text-right">Net Salary</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filteredEmployees.map((employee) => {
                        const payroll = payrollByEmployee.get(employee.id);
                        return (
                          <tr key={employee.id} className="hover:bg-muted/30">
                            <td className="p-4">
                              <div className="font-black text-foreground">{employee.name}</div>
                              <div className="text-[10px] font-bold text-muted-foreground">{employee.employeeCode} | {employee.email}</div>
                            </td>
                            <td className="p-4 font-bold text-muted-foreground">{employee.department?.name || '-'}</td>
                            <td className="p-4 font-bold text-muted-foreground">{employee.role?.name || '-'}</td>
                            <td className="p-4 font-bold text-muted-foreground">{employee.joiningDate ? new Date(employee.joiningDate).toLocaleDateString() : '-'}</td>
                            <td className="p-4 text-right font-black text-foreground">{money(employee.salary)}</td>
                            <td className="p-4"><span className={cn('rounded border px-2 py-1 text-[10px] font-black', statusClass(payroll?.status))}>{payroll?.status || 'PENDING'}</span></td>
                            <td className="p-4 text-right font-black text-foreground">{payroll ? money(payroll.netSalary) : '-'}</td>
                            <td className="p-4">
                              <div className="flex justify-end gap-2">
                                <button
                                  onClick={() => generatePayroll(employee.id)}
                                  disabled={saving === employee.id}
                                  className="inline-flex h-8 items-center gap-1 rounded-md border border-border bg-background px-2 text-[10px] font-black hover:bg-muted disabled:opacity-60"
                                >
                                  {saving === employee.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <RefreshCw className="h-3 w-3" />}
                                  {payroll ? 'Regenerate' : 'Generate'}
                                </button>
                                {payroll && (
                                  <button
                                    onClick={() => markPaid(payroll)}
                                    disabled={saving === `pay-${payroll.id}` || payroll.status === 'PAID'}
                                    className="inline-flex h-8 items-center gap-1 rounded-md bg-teal-700 px-2 text-[10px] font-black text-white hover:bg-teal-800 disabled:opacity-60"
                                  >
                                    {saving === `pay-${payroll.id}` ? <Loader2 className="h-3 w-3 animate-spin" /> : <CheckCircle2 className="h-3 w-3" />}
                                    Mark Paid
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                      {filteredEmployees.length === 0 && (
                        <tr><td colSpan={8} className="p-8 text-center text-xs font-bold text-muted-foreground">No employees found in this tenant.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}

          {activeTab === 'Loans' && (
            <section className="overflow-hidden rounded-lg border border-border bg-card shadow-sm">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border bg-muted/60 text-[10px] font-black uppercase text-muted-foreground">
                  <tr><th className="p-4">Employee</th><th className="p-4 text-right">Loan Amount</th><th className="p-4 text-right">EMI</th><th className="p-4 text-right">Outstanding</th><th className="p-4">Status</th></tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {loans.map((loan) => (
                    <tr key={loan.id}><td className="p-4 font-black">{loan.employee?.name || '-'}</td><td className="p-4 text-right">{money(loan.totalAmount)}</td><td className="p-4 text-right">{money(loan.monthlyEmi)}</td><td className="p-4 text-right">{money(loan.outstandingBalance)}</td><td className="p-4">{loan.status}</td></tr>
                  ))}
                  {loans.length === 0 && <tr><td colSpan={5} className="p-8 text-center font-bold text-muted-foreground">No employee loans found.</td></tr>}
                </tbody>
              </table>
            </section>
          )}

          {activeTab === 'Payment History' && (
            <section className="space-y-4">
              <select value={selectedBankId} onChange={(event) => setSelectedBankId(event.target.value)} className="h-10 rounded-md border border-input bg-card px-3 text-xs font-bold">
                <option value="">Select payment bank account</option>
                {banks.map((bank) => <option key={bank.id} value={bank.id}>{bank.accountName} - {bank.bankName} ({money(bank.balance)})</option>)}
              </select>
              <div className="overflow-hidden rounded-lg border border-border bg-card shadow-sm">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-border bg-muted/60 text-[10px] font-black uppercase text-muted-foreground">
                    <tr><th className="p-4">Date</th><th className="p-4">Party</th><th className="p-4">Details</th><th className="p-4">Method</th><th className="p-4 text-right">Amount</th></tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {transactions.map((transaction) => (
                      <tr key={transaction.id}><td className="p-4">{new Date(transaction.transactionDate).toLocaleDateString()}</td><td className="p-4 font-black">{transaction.partyName}</td><td className="p-4">{transaction.details}</td><td className="p-4">{transaction.category || transaction.type}</td><td className="p-4 text-right font-black">{money(transaction.amount)}</td></tr>
                    ))}
                    {transactions.length === 0 && <tr><td colSpan={5} className="p-8 text-center font-bold text-muted-foreground">No payment history found.</td></tr>}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {activeTab === 'Salary Components' && (
            <section className="overflow-hidden rounded-lg border border-border bg-card shadow-sm">
              <table className="w-full min-w-[900px] text-left text-xs">
                <thead className="border-b border-border bg-muted/60 text-[10px] font-black uppercase text-muted-foreground">
                  <tr><th className="p-4">Employee</th><th className="p-4">Salary Basis</th><th className="p-4 text-right">Basic Salary</th><th className="p-4 text-right">Overtime/Allowances</th><th className="p-4 text-right">Gross Salary</th></tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {employees.map((employee) => {
                    const payroll = payrollByEmployee.get(employee.id);
                    const basic = payroll ? Number(payroll.basicSalary || 0) : Number(employee.salary || 0);
                    const allowances = payroll ? Number(payroll.allowances || 0) : 0;
                    return (
                      <tr key={employee.id}><td className="p-4 font-black">{employee.name}</td><td className="p-4">{employee.salaryBasis || 'MONTHLY'}</td><td className="p-4 text-right">{money(basic)}</td><td className="p-4 text-right">{money(allowances)}</td><td className="p-4 text-right font-black">{money(basic + allowances)}</td></tr>
                    );
                  })}
                  {employees.length === 0 && <tr><td colSpan={5} className="p-8 text-center font-bold text-muted-foreground">No employee salary data found.</td></tr>}
                </tbody>
              </table>
            </section>
          )}

          {activeTab === 'Salary Advances' && (
            <section className="overflow-hidden rounded-lg border border-border bg-card shadow-sm">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border bg-muted/60 text-[10px] font-black uppercase text-muted-foreground">
                  <tr><th className="p-4">Employee</th><th className="p-4 text-right">Outstanding Advance</th><th className="p-4 text-right">Recovered This Payroll</th><th className="p-4">Payment Status</th></tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {employees.map((employee) => {
                    const payroll = payrollByEmployee.get(employee.id);
                    return (
                      <tr key={employee.id}><td className="p-4 font-black">{employee.name}</td><td className="p-4 text-right">{money(employee.advanceBalance)}</td><td className="p-4 text-right">{money(payroll?.advanceDeducted)}</td><td className="p-4">{payroll?.status || 'PENDING'}</td></tr>
                    );
                  })}
                  {employees.length === 0 && <tr><td colSpan={4} className="p-8 text-center font-bold text-muted-foreground">No advance records found.</td></tr>}
                </tbody>
              </table>
            </section>
          )}

          {activeTab === 'Bonuses' && (
            <section className="rounded-lg border border-border bg-card p-5 shadow-sm">
              <h3 className="text-sm font-black text-foreground">Bonuses</h3>
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <div className="rounded-md border border-border bg-background p-4"><div className="text-[10px] font-black uppercase text-muted-foreground">Payroll Allowances</div><div className="mt-2 text-xl font-black">{money(summary.overtime)}</div></div>
                <div className="rounded-md border border-border bg-background p-4"><div className="text-[10px] font-black uppercase text-muted-foreground">Total Bonuses</div><div className="mt-2 text-xl font-black">{money(0)}</div></div>
                <div className="rounded-md border border-border bg-background p-4"><div className="text-[10px] font-black uppercase text-muted-foreground">Approved Records</div><div className="mt-2 text-xl font-black">0</div></div>
              </div>
            </section>
          )}

          {activeTab === 'Deductions' && (
            <section className="overflow-hidden rounded-lg border border-border bg-card shadow-sm">
              <table className="w-full min-w-[980px] text-left text-xs">
                <thead className="border-b border-border bg-muted/60 text-[10px] font-black uppercase text-muted-foreground">
                  <tr><th className="p-4">Employee</th><th className="p-4 text-right">Absent</th><th className="p-4 text-right">Half Day</th><th className="p-4 text-right">Leave</th><th className="p-4 text-right">Fine</th><th className="p-4 text-right">Advance</th><th className="p-4 text-right">Total</th></tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {payrolls.map((payroll) => (
                    <tr key={payroll.id}><td className="p-4 font-black">{payroll.employee?.name || '-'}</td><td className="p-4 text-right">{money(payroll.absentDeductionTotal)}</td><td className="p-4 text-right">{money(payroll.halfDayDeductionTotal)}</td><td className="p-4 text-right">{money(payroll.paidLeaveDeductions)}</td><td className="p-4 text-right">{money(payroll.fineDeductions)}</td><td className="p-4 text-right">{money(payroll.advanceDeducted)}</td><td className="p-4 text-right font-black">{money(payroll.deductions)}</td></tr>
                  ))}
                  {payrolls.length === 0 && <tr><td colSpan={7} className="p-8 text-center font-bold text-muted-foreground">Generate payroll to view deductions.</td></tr>}
                </tbody>
              </table>
            </section>
          )}

          {activeTab === 'Payslips' && (
            <section className="overflow-hidden rounded-lg border border-border bg-card shadow-sm">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border bg-muted/60 text-[10px] font-black uppercase text-muted-foreground">
                  <tr><th className="p-4">Employee</th><th className="p-4">Payroll Month</th><th className="p-4 text-right">Gross</th><th className="p-4 text-right">Net</th><th className="p-4">Status</th></tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {payrolls.map((payroll) => (
                    <tr key={payroll.id}><td className="p-4 font-black">{payroll.employee?.name || '-'}</td><td className="p-4">{payroll.month}/{payroll.year}</td><td className="p-4 text-right">{money(Number(payroll.basicSalary || 0) + Number(payroll.allowances || 0))}</td><td className="p-4 text-right font-black">{money(payroll.netSalary)}</td><td className="p-4"><span className={cn('rounded border px-2 py-1 text-[10px] font-black', statusClass(payroll.status))}>{payroll.status}</span></td></tr>
                  ))}
                  {payrolls.length === 0 && <tr><td colSpan={5} className="p-8 text-center font-bold text-muted-foreground">Generate payroll to view payslips.</td></tr>}
                </tbody>
              </table>
            </section>
          )}

          {activeTab === 'Reports' && (
            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {cards.slice(0, 8).map((card) => {
                const Icon = card.icon;
                return <div key={card.label} className="rounded-lg border border-border bg-card p-4 shadow-sm"><div className="flex items-center justify-between"><span className="text-[10px] font-black uppercase text-muted-foreground">{card.label}</span><Icon className="h-4 w-4 text-teal-700" /></div><div className="mt-3 text-xl font-black">{card.value}</div></div>;
              })}
            </section>
          )}

          {activeTab === 'Payroll Settings' && (
            <section className="rounded-lg border border-border bg-card p-5 shadow-sm">
              <div className="mb-4 flex items-center gap-2"><Settings className="h-5 w-5 text-teal-700" /><h3 className="text-sm font-black text-foreground">Payroll Settings</h3></div>
              <div className="grid gap-4 md:grid-cols-3">
                {Object.entries(settings.payroll || {}).map(([key, value]) => (
                  <div key={key} className="rounded-md border border-border bg-background p-4">
                    <div className="text-[10px] font-black uppercase text-muted-foreground">{key.replace(/([A-Z])/g, ' $1')}</div>
                    <div className="mt-2 text-sm font-black text-foreground">{typeof value === 'boolean' ? (value ? 'Enabled' : 'Disabled') : String(value)}</div>
                  </div>
                ))}
                {Object.keys(settings.payroll || {}).length === 0 && <div className="text-xs font-bold text-muted-foreground">No payroll settings found for this tenant.</div>}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
