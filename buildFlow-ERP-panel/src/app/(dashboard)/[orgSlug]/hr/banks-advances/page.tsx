'use client';

import React, { useEffect, useState, useMemo } from 'react';
import { HrSubmoduleNav } from '@/components/hr/hr-submodule-nav';
import {
  Landmark, Plus, ArrowDownLeft, ArrowUpRight, CreditCard, RefreshCw,
  Loader2, AlertCircle, X, TrendingDown, TrendingUp, Building2
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface BankAccount {
  id: string;
  accountName: string;
  bankName: string;
  accountNumber: string;
  balance: number;
}

interface Transaction {
  id: string;
  date: string;
  partyName: string;
  details: string;
  subDetails?: string | null;
  type: 'IN' | 'OUT';
  category?: string | null;
  amount: number;
  balanceAfter: number;
  bankAccountId?: string;
}

interface Loan {
  id: string;
  employeeId: string;
  totalAmount: number;
  outstandingBalance: number;
  monthlyEmi: number;
  status: string;
  issuedAt?: string;
  notes?: string | null;
  employee?: { name: string } | null;
}

interface EmployeeOption {
  id: string;
  name: string;
  advanceBalance?: number;
}

interface PayrollOption {
  id: string;
  employeeId: string;
  month: number;
  year: number;
  periodLabel?: string | null;
  status: string;
  netPay?: string | number | null;
  netSalary?: string | number | null;
  balanceDue?: string | number | null;
  totalPaid?: string | number | null;
}

function fmt(val: number) {
  return val.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function mapTransaction(tx: any): Transaction {
  return {
    id: tx.id,
    date: tx.transactionDate ? new Date(tx.transactionDate).toLocaleDateString('en-IN') : '—',
    partyName: tx.partyName,
    details: tx.details,
    subDetails: tx.subDetails ?? tx.category ?? null,
    type: tx.direction === 'IN' ? 'IN' : 'OUT',
    category: tx.category ?? null,
    amount: Number(tx.amount ?? 0),
    balanceAfter: Number(tx.balanceAfter ?? 0),
    bankAccountId: tx.bankAccountId,
  };
}

async function readJson(res: Response) {
  const payload = await res.json().catch(() => null);
  if (!res.ok || payload?.success === false) {
    throw new Error(payload?.error?.message ?? 'Request failed');
  }
  return payload?.data ?? payload;
}

function getPayrollDue(payroll?: PayrollOption | null) {
  if (!payroll) return 0;
  if ((payroll.status || '').toLowerCase() === 'paid' && Number(payroll.balanceDue ?? 0) <= 0) return 0;
  return Number(payroll.balanceDue ?? payroll.netPay ?? payroll.netSalary ?? 0);
}

function formatPayrollOption(payroll: PayrollOption) {
  const monthLabel = MONTH_NAMES[payroll.month - 1] || `Month ${payroll.month}`;
  const due = getPayrollDue(payroll);
  return `${monthLabel} ${payroll.year} - ${payroll.status} - Due INR ${fmt(due)}`;
}

export default function BanksAdvancesSubmodulePage() {
  const [banks, setBanks] = useState<BankAccount[]>([]);
  const [selectedBankId, setSelectedBankId] = useState<string>('');
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [employees, setEmployees] = useState<EmployeeOption[]>([]);
  const [advanceOutstanding, setAdvanceOutstanding] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  // Modals
  const [showAddBankModal, setShowAddBankModal] = useState(false);
  const [showAddMoneyModal, setShowAddMoneyModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showLoansModal, setShowLoansModal] = useState(false);

  // Add bank form
  const [newBankName, setNewBankName] = useState('');
  const [newAccName, setNewAccName] = useState('');
  const [newAccNum, setNewAccNum] = useState('');
  const [newBankBal, setNewBankBal] = useState<number>(0);

  // Deposit form
  const [depositAmount, setDepositAmount] = useState<number>(0);
  const [depositParty, setDepositParty] = useState('');
  const [depositDetails, setDepositDetails] = useState('');

  // Payment form
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
  const [payCategory, setPayCategory] = useState<'SALARY' | 'ADVANCE'>('SALARY');
  const [payAmount, setPayAmount] = useState<number>(0);
  const [employeePayrolls, setEmployeePayrolls] = useState<PayrollOption[]>([]);
  const [selectedPayrollId, setSelectedPayrollId] = useState('');
  const [loadingPayrolls, setLoadingPayrolls] = useState(false);
  const [monthlyEmi, setMonthlyEmi] = useState<number>(1000);
  const [payDetails, setPayDetails] = useState('');

  const selectedBank = useMemo(() => banks.find((b) => b.id === selectedBankId) ?? banks[0], [banks, selectedBankId]);
  const totalBalance = useMemo(() => banks.reduce((sum, b) => sum + b.balance, 0), [banks]);

  const txForSelectedBank = useMemo(() => {
    if (!selectedBankId) return transactions;
    return transactions.filter((tx) => !tx.bankAccountId || tx.bankAccountId === selectedBankId);
  }, [transactions, selectedBankId]);

  const totalIn = useMemo(() => txForSelectedBank.filter((t) => t.type === 'IN').reduce((s, t) => s + t.amount, 0), [txForSelectedBank]);
  const totalOut = useMemo(() => txForSelectedBank.filter((t) => t.type === 'OUT').reduce((s, t) => s + t.amount, 0), [txForSelectedBank]);
  const selectedPayroll = useMemo(
    () => employeePayrolls.find((payroll) => payroll.id === selectedPayrollId) ?? null,
    [employeePayrolls, selectedPayrollId]
  );

  const showSuccess = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(''), 4000);
  };

  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      const [bankRes, txRes, empRes, loanRes] = await Promise.all([
        fetch('/api/hr/banks', { cache: 'no-store' }).then(readJson),
        fetch('/api/hr/transactions', { cache: 'no-store' }).then(readJson),
        fetch('/api/hr/employees', { cache: 'no-store' }).then(readJson),
        fetch('/api/hr/loans', { cache: 'no-store' }).then(readJson),
      ]);

      const bankList: BankAccount[] = Array.isArray(bankRes?.banks)
        ? bankRes.banks.map((b: any) => ({
            id: b.id,
            accountName: b.accountName,
            bankName: b.bankName,
            accountNumber: b.accountNumber,
            balance: Number(b.balance ?? 0),
          }))
        : [];

      setBanks(bankList);
      setSelectedBankId((cur) => bankList.some((b) => b.id === cur) ? cur : (bankList[0]?.id ?? ''));
      setAdvanceOutstanding(Number(bankRes?.summary?.totalAdvanceOutstanding ?? 0));
      setTransactions(Array.isArray(txRes) ? txRes.map(mapTransaction) : []);
      setEmployees(Array.isArray(empRes) ? empRes.map((e: any) => ({
        id: e.id,
        name: e.name,
        advanceBalance: Number(e.advanceBalance ?? 0),
      })) : []);
      setLoans(Array.isArray(loanRes) ? loanRes.map((l: any) => ({
        id: l.id,
        employeeId: l.employeeId,
        totalAmount: Number(l.totalAmount ?? 0),
        outstandingBalance: Number(l.outstandingBalance ?? 0),
        monthlyEmi: Number(l.monthlyEmi ?? 0),
        status: l.status,
        issuedAt: l.issuedAt,
        notes: l.notes,
        employee: l.employee,
      })) : []);
    } catch (err: any) {
      setError(err.message || 'Failed to load bank data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadAll(); }, []);

  useEffect(() => {
    if (!showPaymentModal || payCategory !== 'SALARY' || !selectedEmployeeId) {
      setEmployeePayrolls([]);
      setSelectedPayrollId('');
      if (payCategory === 'SALARY') setPayAmount(0);
      return;
    }

    let cancelled = false;
    const loadPayrolls = async () => {
      setLoadingPayrolls(true);
      try {
        const data = await fetch('/api/hr/payroll', { cache: 'no-store' }).then(readJson);
        if (cancelled) return;
        const payrolls: PayrollOption[] = (Array.isArray(data) ? data : [])
          .filter((payroll: PayrollOption) => payroll.employeeId === selectedEmployeeId)
          .sort((a: PayrollOption, b: PayrollOption) => (b.year - a.year) || (b.month - a.month));
        const defaultPayroll = payrolls.find((payroll) => getPayrollDue(payroll) > 0) ?? payrolls[0];

        setEmployeePayrolls(payrolls);
        setSelectedPayrollId(defaultPayroll?.id ?? '');
        setPayAmount(defaultPayroll ? getPayrollDue(defaultPayroll) : 0);
      } catch (err: any) {
        if (!cancelled) {
          setEmployeePayrolls([]);
          setSelectedPayrollId('');
          setPayAmount(0);
          setError(err.message || 'Failed to load employee payrolls');
        }
      } finally {
        if (!cancelled) setLoadingPayrolls(false);
      }
    };

    loadPayrolls();
    return () => { cancelled = true; };
  }, [showPaymentModal, payCategory, selectedEmployeeId]);

  const handleAddBank = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await fetch('/api/hr/banks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accountName: newAccName.trim(),
          bankName: newBankName.trim() || 'Virtual Bank',
          accountNumber: newAccNum.trim(),
          balance: Number(newBankBal ?? 0),
        }),
      }).then(readJson);
      setShowAddBankModal(false);
      setNewBankName(''); setNewAccName(''); setNewAccNum(''); setNewBankBal(0);
      showSuccess('Bank account created successfully');
      await loadAll();
    } catch (err: any) {
      setError(err.message || 'Failed to create bank account');
    } finally {
      setSaving(false);
    }
  };

  const handleDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBank || !depositAmount || depositAmount <= 0) return;
    setSaving(true);
    try {
      await fetch(`/api/hr/banks/${selectedBank.id}/deposit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: depositAmount,
          partyName: depositParty || 'Bank deposit',
          details: depositDetails || 'Payment in',
        }),
      }).then(readJson);
      setShowAddMoneyModal(false);
      setDepositAmount(0); setDepositParty(''); setDepositDetails('');
      showSuccess(`₹${fmt(depositAmount)} deposited successfully`);
      await loadAll();
    } catch (err: any) {
      setError(err.message || 'Failed to deposit money');
    } finally {
      setSaving(false);
    }
  };

  const handlePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmployeeId || !payAmount || payAmount <= 0) return;
    if (!selectedBank?.id) {
      setError('Please select a bank account');
      return;
    }
    if (payCategory === 'SALARY' && !selectedPayrollId) {
      setError('Please select a payroll to pay');
      return;
    }
    setSaving(true);
    try {
      if (payCategory === 'ADVANCE') {
        await fetch('/api/hr/loans', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            employeeId: selectedEmployeeId,
            bankAccountId: selectedBank.id,
            totalAmount: payAmount,
            monthlyEmi,
            notes: payDetails,
          }),
        }).then(readJson);
      } else {
        await fetch(`/api/hr/payroll/${selectedPayrollId}/pay`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            bankAccountId: selectedBank.id,
            amount: payAmount,
            details: payDetails || (selectedPayroll ? `Salary for ${MONTH_NAMES[selectedPayroll.month - 1]} ${selectedPayroll.year}` : 'Salary payment'),
          }),
        }).then(readJson);
      }
      setShowPaymentModal(false);
      setSelectedEmployeeId(''); setSelectedPayrollId(''); setEmployeePayrolls([]); setPayAmount(0); setPayDetails('');
      showSuccess(`${payCategory === 'ADVANCE' ? 'Advance' : 'Salary'} payment of ₹${fmt(payAmount)} processed`);
      await loadAll();
    } catch (err: any) {
      setError(err.message || 'Payment failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <HrSubmoduleNav />

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-foreground">Banks & Advances</h2>
          <p className="text-xs text-muted-foreground">
            Manage corporate bank liquidity, deposit money, issue employee advances & loans, and inspect transaction logs.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={loadAll}
            disabled={loading}
            className="p-2 rounded-xl border border-border bg-card hover:bg-muted transition-colors"
          >
            <RefreshCw className={cn('w-4 h-4', loading && 'animate-spin')} />
          </button>
          <button
            onClick={() => setShowLoansModal(true)}
            className="px-4 py-2 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-700 text-xs font-bold hover:bg-amber-500/20 transition-colors flex items-center gap-1.5"
          >
            <Landmark className="w-4 h-4" />
            Loans ({loans.filter((l) => l.status === 'ACTIVE').length} active)
          </button>
          <button
            onClick={() => setShowAddBankModal(true)}
            className="px-4 py-2 rounded-xl border border-input bg-card text-foreground text-xs font-bold hover:bg-muted transition-colors flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Add Bank
          </button>
          <button
            onClick={() => setShowPaymentModal(true)}
            disabled={!selectedBank}
            className="px-5 py-2.5 rounded-xl bg-teal-600 text-white text-xs font-bold hover:bg-teal-700 transition-all shadow-md flex items-center gap-2 disabled:opacity-50"
          >
            <CreditCard className="w-4 h-4" /> Make Payment
          </button>
        </div>
      </div>

      {/* Messages */}
      {error && (
        <div className="flex items-center gap-2 p-3 rounded-xl border border-rose-500/20 bg-rose-500/10 text-rose-600 text-xs font-semibold">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {error}
          <button onClick={() => setError('')} className="ml-auto"><X className="w-3.5 h-3.5" /></button>
        </div>
      )}
      {successMsg && (
        <div className="flex items-center gap-2 p-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-700 text-xs font-semibold">
          ✓ {successMsg}
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="flex items-center justify-center py-16 text-muted-foreground">
          <Loader2 className="w-6 h-6 animate-spin mr-2" />
          <span className="text-sm font-medium">Loading bank data...</span>
        </div>
      )}

      {/* No Banks Empty State */}
      {!loading && banks.length === 0 && (
        <div className="flex flex-col items-center justify-center py-16 border border-dashed border-border rounded-2xl text-center space-y-3">
          <Building2 className="w-8 h-8 text-muted-foreground" />
          <p className="text-sm font-bold text-foreground">No bank accounts yet</p>
          <p className="text-xs text-muted-foreground">Add your first HR bank account to start managing payroll payments.</p>
          <button
            onClick={() => setShowAddBankModal(true)}
            className="mt-2 px-5 py-2 rounded-xl bg-teal-600 text-white text-xs font-bold hover:bg-teal-700"
          >
            + Add Bank Account
          </button>
        </div>
      )}

      {/* Main Layout */}
      {!loading && banks.length > 0 && (
        <div className="grid gap-6 lg:grid-cols-4">
          {/* LEFT: Summary + Bank List */}
          <div className="lg:col-span-1 space-y-4">
            {/* Summary */}
            <div className="p-5 rounded-2xl border border-border bg-card shadow-sm space-y-3">
              <div>
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Total Liquidity</span>
                <div className="text-2xl font-black text-foreground">₹ {fmt(totalBalance)}</div>
              </div>
              <div className="pt-3 border-t border-border">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Advance Outstanding</span>
                <div className="text-xl font-black text-amber-600">₹ {fmt(advanceOutstanding)}</div>
              </div>
              <div className="pt-3 border-t border-border">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Active Loans</span>
                <div className="text-lg font-black text-violet-600">
                  {loans.filter((l) => l.status === 'ACTIVE').length} loan{loans.filter((l) => l.status === 'ACTIVE').length !== 1 ? 's' : ''}
                </div>
                <div className="text-[11px] text-muted-foreground font-semibold">
                  ₹ {fmt(loans.filter((l) => l.status === 'ACTIVE').reduce((s, l) => s + l.outstandingBalance, 0))} outstanding
                </div>
              </div>
            </div>

            {/* Bank Accounts */}
            <div className="p-4 rounded-2xl border border-border bg-card shadow-sm space-y-3">
              <div className="flex items-center justify-between border-b border-border pb-2">
                <span className="text-xs font-bold text-muted-foreground uppercase">Bank Accounts</span>
                <button onClick={() => setShowAddBankModal(true)} className="text-[11px] font-bold text-teal-600 hover:text-teal-700">
                  + Add New
                </button>
              </div>
              <div className="space-y-2">
                {banks.map((b) => (
                  <div
                    key={b.id}
                    onClick={() => setSelectedBankId(b.id)}
                    className={cn(
                      'p-3 rounded-xl cursor-pointer transition-all border',
                      selectedBankId === b.id
                        ? 'bg-teal-500/10 border-teal-500/40'
                        : 'bg-background border-border hover:border-muted-foreground/30'
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-black text-foreground flex items-center gap-1.5 truncate">
                          <Landmark className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                          {b.accountName}
                        </div>
                        <div className="text-[10px] text-muted-foreground truncate">{b.bankName} · {b.accountNumber}</div>
                      </div>
                      <div className="text-xs font-black text-foreground text-right shrink-0">
                        ₹ {fmt(b.balance)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT: Transactions */}
          <div className="lg:col-span-3 space-y-4">
            <div className="p-6 rounded-2xl border border-border bg-card shadow-sm space-y-4">
              {/* Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
                <div className="flex items-center gap-3">
                  <span className="px-3 py-1 rounded-lg bg-teal-500/10 text-teal-600 text-xs font-extrabold uppercase tracking-wider border border-teal-500/30">
                    Transactions ({txForSelectedBank.length})
                  </span>
                </div>
                <div className="flex items-center gap-3 text-xs font-extrabold">
                  <span className="px-3 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-600 border border-emerald-500/30 flex items-center gap-1">
                    <TrendingUp className="w-3.5 h-3.5" /> In ₹ {fmt(totalIn)}
                  </span>
                  <span className="px-3 py-1.5 rounded-lg bg-rose-500/10 text-rose-600 border border-rose-500/30 flex items-center gap-1">
                    <TrendingDown className="w-3.5 h-3.5" /> Out ₹ {fmt(totalOut)}
                  </span>
                </div>
              </div>

              {/* Selected Account Bar */}
              {selectedBank && (
                <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-muted/40 border border-border">
                  <div>
                    <span className="text-[10px] font-bold text-muted-foreground uppercase block">Account</span>
                    <span className="text-sm font-black text-foreground">{selectedBank.accountName}</span>
                    <span className="text-xs text-muted-foreground ml-2">({selectedBank.bankName} · {selectedBank.accountNumber})</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div>
                      <span className="text-[10px] font-bold text-muted-foreground uppercase block text-right">Balance</span>
                      <span className="text-base font-black text-foreground">₹ {fmt(selectedBank.balance)}</span>
                    </div>
                    <div className="flex items-center gap-2 pl-3 border-l border-border">
                      <button
                        onClick={() => { setDepositAmount(0); setDepositParty(''); setDepositDetails(''); setShowAddMoneyModal(true); }}
                        className="px-3 py-2 rounded-lg border border-input bg-card text-foreground text-xs font-bold hover:bg-muted transition-colors flex items-center gap-1"
                      >
                        <ArrowDownLeft className="w-3.5 h-3.5 text-emerald-600" /> Deposit
                      </button>
                      <button
                        onClick={() => setShowPaymentModal(true)}
                        className="px-3 py-2 rounded-lg bg-teal-600 text-white text-xs font-bold hover:bg-teal-700 transition-all shadow-sm flex items-center gap-1"
                      >
                        <ArrowUpRight className="w-3.5 h-3.5" /> Pay Out
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Transaction Table */}
              <div className="rounded-xl border border-border overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-muted/60 text-muted-foreground font-bold uppercase text-[10px] border-b border-border">
                    <tr>
                      <th className="p-4">Date</th>
                      <th className="p-4">Party</th>
                      <th className="p-4">Details</th>
                      <th className="p-4 text-right">In</th>
                      <th className="p-4 text-right">Out</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {txForSelectedBank.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="p-8 text-center text-muted-foreground italic text-xs">
                          No transactions found for this account.
                        </td>
                      </tr>
                    ) : (
                      txForSelectedBank.map((tx) => (
                        <tr key={tx.id} className="hover:bg-muted/40 transition-colors">
                          <td className="p-4 font-bold text-foreground whitespace-nowrap">{tx.date}</td>
                          <td className="p-4">
                            <div className="font-extrabold text-foreground">{tx.partyName}</div>
                            {tx.subDetails && <div className="text-[10px] text-muted-foreground">{tx.subDetails}</div>}
                          </td>
                          <td className="p-4 text-muted-foreground font-medium">{tx.details}</td>
                          <td className="p-4 text-right font-black text-emerald-600">
                            {tx.type === 'IN' ? `₹ ${fmt(tx.amount)}` : <span className="text-muted-foreground">—</span>}
                          </td>
                          <td className="p-4 text-right">
                            {tx.type === 'OUT' ? (
                              <div>
                                <span className="font-black text-rose-600 block">₹ {fmt(tx.amount)}</span>
                                <span className="text-[10px] text-muted-foreground">Bal ₹ {fmt(tx.balanceAfter)}</span>
                              </div>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ADD BANK MODAL */}
      {showAddBankModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-card border border-border rounded-2xl p-6 space-y-5 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-sm font-extrabold text-foreground">Add New Virtual Bank Account</h3>
              <button onClick={() => setShowAddBankModal(false)} className="text-muted-foreground hover:text-foreground"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleAddBank} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-foreground block mb-1">Account Display Name *</label>
                <input type="text" value={newAccName} onChange={(e) => setNewAccName(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  placeholder="e.g. sbi-primary" required />
              </div>
              <div>
                <label className="text-xs font-bold text-foreground block mb-1">Bank Name</label>
                <input type="text" value={newBankName} onChange={(e) => setNewBankName(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  placeholder="State Bank of India" />
              </div>
              <div>
                <label className="text-xs font-bold text-foreground block mb-1">Account Number *</label>
                <input type="text" value={newAccNum} onChange={(e) => setNewAccNum(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  placeholder="1020304050" required />
              </div>
              <div>
                <label className="text-xs font-bold text-foreground block mb-1">Initial Balance (₹)</label>
                <input type="number" value={newBankBal} onChange={(e) => setNewBankBal(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  placeholder="0" min="0" />
              </div>
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
                <button type="button" onClick={() => setShowAddBankModal(false)} className="px-4 py-2 rounded-lg border border-input text-xs font-bold hover:bg-muted">Cancel</button>
                <button
                  type="submit"
                  disabled={saving || !selectedBank?.id || !selectedEmployeeId || payAmount <= 0 || (payCategory === 'SALARY' && !selectedPayrollId)}
                  className="px-5 py-2 rounded-lg bg-teal-600 text-white text-xs font-bold hover:bg-teal-700 disabled:opacity-60 flex items-center gap-2"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Create Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DEPOSIT MODAL */}
      {showAddMoneyModal && selectedBank && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-card border border-border rounded-2xl p-6 space-y-5 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-sm font-extrabold text-foreground">Deposit into {selectedBank.accountName}</h3>
              <button onClick={() => setShowAddMoneyModal(false)} className="text-muted-foreground hover:text-foreground"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleDeposit} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-foreground block mb-1">Deposit Amount (₹) *</label>
                <input type="number" value={depositAmount || ''} onChange={(e) => setDepositAmount(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  placeholder="50000" min="1" required />
              </div>
              <div>
                <label className="text-xs font-bold text-foreground block mb-1">Depositor / Party Name</label>
                <input type="text" value={depositParty} onChange={(e) => setDepositParty(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  placeholder="Bank deposit" />
              </div>
              <div>
                <label className="text-xs font-bold text-foreground block mb-1">Details / Reference</label>
                <input type="text" value={depositDetails} onChange={(e) => setDepositDetails(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  placeholder="Payment in" />
              </div>
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
                <button type="button" onClick={() => setShowAddMoneyModal(false)} className="px-4 py-2 rounded-lg border border-input text-xs font-bold hover:bg-muted">Cancel</button>
                <button type="submit" disabled={saving} className="px-5 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 disabled:opacity-60 flex items-center gap-2">
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Deposit (IN)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PAYMENT MODAL */}
      {showPaymentModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-card border border-border rounded-2xl p-6 space-y-5 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-sm font-extrabold text-foreground">Make Employee Payment (OUT)</h3>
              <button onClick={() => setShowPaymentModal(false)} className="text-muted-foreground hover:text-foreground"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handlePayment} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-foreground block mb-1">Select Bank *</label>
                <select
                  value={selectedBankId}
                  onChange={(e) => setSelectedBankId(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:outline-none"
                  required
                >
                  {banks.map((bank) => (
                    <option key={bank.id} value={bank.id}>
                      {bank.accountName} - {bank.bankName} - INR {fmt(bank.balance)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-foreground block mb-1">Select Employee *</label>
                <select value={selectedEmployeeId} onChange={(e) => {
                  setSelectedEmployeeId(e.target.value);
                  setSelectedPayrollId('');
                  setEmployeePayrolls([]);
                  if (payCategory === 'SALARY') setPayAmount(0);
                }}
                  className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:outline-none"
                  required>
                  <option value="">Select employee</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name}{emp.advanceBalance && emp.advanceBalance > 0 ? ` (Advance: ₹${fmt(emp.advanceBalance)})` : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-foreground block mb-1">Payment Type</label>
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => { setPayCategory('SALARY'); setPayAmount(0); }}
                    className={cn('py-2 px-3 rounded-lg text-xs font-bold border transition-all',
                      payCategory === 'SALARY' ? 'bg-teal-600 text-white border-teal-600' : 'border-input hover:bg-muted')}>
                    Salary
                  </button>
                  <button type="button" onClick={() => { setPayCategory('ADVANCE'); setSelectedPayrollId(''); setEmployeePayrolls([]); setPayAmount(0); }}
                    className={cn('py-2 px-3 rounded-lg text-xs font-bold border transition-all',
                      payCategory === 'ADVANCE' ? 'bg-amber-600 text-white border-amber-600' : 'border-input hover:bg-muted')}>
                    Advance / Loan
                  </button>
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-foreground block mb-1">Amount (₹) *</label>
                <input type="number" value={payAmount || ''} onChange={(e) => setPayAmount(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:outline-none"
                  placeholder="Amount" required min="1" />
              </div>
              {payCategory === 'ADVANCE' && (
                <div>
                  <label className="text-xs font-bold text-foreground block mb-1">Monthly EMI Repayment (₹) *</label>
                  <input type="number" value={monthlyEmi} onChange={(e) => setMonthlyEmi(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:outline-none"
                    placeholder="1000" min="1" required />
                </div>
              )}
              {payCategory === 'SALARY' && (
                <div>
                  <label className="text-xs font-bold text-foreground block mb-1">Select Payroll *</label>
                  <select
                    value={selectedPayrollId}
                    onChange={(e) => {
                      const payrollId = e.target.value;
                      const payroll = employeePayrolls.find((item) => item.id === payrollId);
                      setSelectedPayrollId(payrollId);
                      setPayAmount(payroll ? getPayrollDue(payroll) : 0);
                    }}
                    disabled={!selectedEmployeeId || loadingPayrolls || employeePayrolls.length === 0}
                    className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:outline-none disabled:bg-muted/40"
                    required
                  >
                    {!selectedEmployeeId && <option value="">Select employee first</option>}
                    {selectedEmployeeId && loadingPayrolls && <option value="">Loading payrolls...</option>}
                    {selectedEmployeeId && !loadingPayrolls && employeePayrolls.length === 0 && <option value="">No payroll found</option>}
                    {employeePayrolls.map((payroll) => (
                      <option key={payroll.id} value={payroll.id} disabled={getPayrollDue(payroll) <= 0}>
                        {formatPayrollOption(payroll)}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className="text-xs font-bold text-foreground block mb-1">Notes / Reference</label>
                <input type="text" value={payDetails} onChange={(e) => setPayDetails(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-medium focus:outline-none"
                  placeholder="e.g. Salary for August 2026" />
              </div>
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
                <button type="button" onClick={() => setShowPaymentModal(false)} className="px-4 py-2 rounded-lg border border-input text-xs font-bold hover:bg-muted">Cancel</button>
                <button type="submit" disabled={saving} className="px-5 py-2 rounded-lg bg-teal-600 text-white text-xs font-bold hover:bg-teal-700 disabled:opacity-60 flex items-center gap-2">
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Execute Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* LOANS MODAL */}
      {showLoansModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-card border border-border rounded-2xl shadow-2xl animate-in zoom-in-95 duration-200 max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between p-5 border-b border-border shrink-0">
              <div>
                <h3 className="text-sm font-extrabold text-foreground">Loans & Advances</h3>
                <p className="text-[10px] text-muted-foreground">{loans.length} total · {loans.filter((l) => l.status === 'ACTIVE').length} active</p>
              </div>
              <button onClick={() => setShowLoansModal(false)} className="text-muted-foreground hover:text-foreground"><X className="w-4 h-4" /></button>
            </div>
            <div className="overflow-y-auto flex-1">
              {loans.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground text-xs italic">No loans issued yet.</div>
              ) : (
                <table className="w-full text-xs">
                  <thead className="bg-muted/50 text-muted-foreground uppercase text-[10px] font-bold border-b border-border sticky top-0">
                    <tr>
                      <th className="p-4 text-left">Employee</th>
                      <th className="p-4 text-right">Total Amount</th>
                      <th className="p-4 text-right">Outstanding</th>
                      <th className="p-4 text-right">Monthly EMI</th>
                      <th className="p-4">Status</th>
                      <th className="p-4">Issued</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {loans.map((loan) => (
                      <tr key={loan.id} className="hover:bg-muted/30">
                        <td className="p-4 font-bold text-foreground">{loan.employee?.name ?? 'Unknown'}</td>
                        <td className="p-4 text-right font-semibold text-foreground">₹ {fmt(loan.totalAmount)}</td>
                        <td className="p-4 text-right font-black text-amber-600">₹ {fmt(loan.outstandingBalance)}</td>
                        <td className="p-4 text-right text-muted-foreground">₹ {fmt(loan.monthlyEmi)}</td>
                        <td className="p-4">
                          <span className={cn(
                            'text-[9px] font-black px-2 py-0.5 rounded border uppercase',
                            loan.status === 'ACTIVE'
                              ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
                              : 'bg-slate-500/10 text-slate-500 border-slate-400/20'
                          )}>
                            {loan.status}
                          </span>
                        </td>
                        <td className="p-4 text-muted-foreground">
                          {loan.issuedAt ? new Date(loan.issuedAt).toLocaleDateString('en-IN') : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
