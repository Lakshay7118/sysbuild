'use client';

import React, { useEffect, useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { HrSubmoduleNav } from '@/components/hr/hr-submodule-nav';
import { Landmark, Plus, ArrowDownLeft, ArrowUpRight, DollarSign, CreditCard, RefreshCw, Calendar, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface BankAccount {
  id: string;
  accountName: string;
  bankName: string;
  accountNumber: string;
  balance: number;
}

interface TransactionItem {
  id: string;
  date: string;
  partyName: string;
  details: string;
  subDetails?: string;
  type: 'IN' | 'OUT';
  amount: number;
  balanceAfter: number;
}

interface EmployeeOption {
  id: string;
  name: string;
  advanceBalance?: number;
}

const INITIAL_BANKS: BankAccount[] = [
  {
    id: 'bank-1',
    accountName: 'sbi',
    bankName: 'State Bank of India',
    accountNumber: '1020304050',
    balance: 4986027.31,
  },
  {
    id: 'bank-2',
    accountName: 'hdfc-corporate',
    bankName: 'HDFC Bank',
    accountNumber: '5010023491',
    balance: 1250000.0,
  },
];

const INITIAL_TRANSACTIONS: TransactionItem[] = [
  {
    id: 'tx-1',
    date: '7/29/2026',
    partyName: 'Sneha',
    details: 'Salary payment',
    subDetails: '1 May - 31 May 2026 | Gross ₹ 19,032.22 | Net ₹ 19,032.22',
    type: 'OUT',
    amount: 19032.22,
    balanceAfter: 4986027.31,
  },
  {
    id: 'tx-2',
    date: '7/29/2026',
    partyName: 'Bank deposit',
    details: 'Payment in',
    type: 'IN',
    amount: 50000.0,
    balanceAfter: 5005059.53,
  },
  {
    id: 'tx-3',
    date: '7/29/2026',
    partyName: 'Sneha',
    details: 'Salary payment',
    subDetails: '1 Jun - 30 Jun 2026 | Gross ₹ 19,000.09 | Net ₹ 19,000.09',
    type: 'OUT',
    amount: 4000.09,
    balanceAfter: 5059.53,
  },
  {
    id: 'tx-4',
    date: '7/28/2026',
    partyName: 'Mukesh Kumar',
    details: 'Advance payment',
    subDetails: 'Staff emergency advance',
    type: 'OUT',
    amount: 10000.0,
    balanceAfter: 9059.53,
  },
  {
    id: 'tx-5',
    date: '7/25/2026',
    partyName: 'Manish Kumar Bachgaiya',
    details: 'Advance payment',
    subDetails: 'Travel advance',
    type: 'OUT',
    amount: 5000.0,
    balanceAfter: 19059.53,
  },
];

export default function BanksAdvancesSubmodulePage() {
  const [banks, setBanks] = useState<BankAccount[]>(INITIAL_BANKS);
  const [selectedBankId, setSelectedBankId] = useState<string>('bank-1');
  const [transactions, setTransactions] = useState<TransactionItem[]>(INITIAL_TRANSACTIONS);
  const [advanceOutstanding, setAdvanceOutstanding] = useState<number>(35000);
  const [employees, setEmployees] = useState<EmployeeOption[]>([]);

  // Modals state
  const [showAddBankModal, setShowAddBankModal] = useState(false);
  const [showAddMoneyModal, setShowAddMoneyModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);

  // Form states
  const [newBankName, setNewBankName] = useState('');
  const [newAccName, setNewAccName] = useState('');
  const [newAccNum, setNewAccNum] = useState('');
  const [newBankBal, setNewBankBal] = useState<number>(0);

  // Add Money form state
  const [depositAmount, setDepositAmount] = useState<number>(50000);
  const [depositParty, setDepositParty] = useState('Bank deposit');
  const [depositDetails, setDepositDetails] = useState('Payment in');

  // Make Payment form state
  const [payPartyName, setPayPartyName] = useState('Sneha');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
  const [payCategory, setPayCategory] = useState<'SALARY' | 'ADVANCE'>('SALARY');
  const [payAmount, setPayAmount] = useState<number>(19032.22);
  const [monthlyEmi, setMonthlyEmi] = useState<number>(1000);
  const [payDetails, setPayDetails] = useState('Salary payment 1 Jul - 31 Jul 2026');

  const selectedBank = banks.find((b) => b.id === selectedBankId) || banks[0];
  const totalBalance = banks.reduce((sum, b) => sum + b.balance, 0);

  const totalIn = transactions.filter((t) => t.type === 'IN').reduce((sum, t) => sum + t.amount, 0);
  const totalOut = transactions.filter((t) => t.type === 'OUT').reduce((sum, t) => sum + t.amount, 0);

  const mapTransaction = (tx: any): TransactionItem => ({
    id: tx.id,
    date: tx.transactionDate ? new Date(tx.transactionDate).toLocaleDateString() : new Date().toLocaleDateString(),
    partyName: tx.partyName,
    details: tx.details,
    subDetails: tx.subDetails || tx.category,
    type: tx.type,
    amount: Number(tx.amount || 0),
    balanceAfter: Number(tx.balanceAfter || 0),
  });

  const refreshBanks = async () => {
    const [banksRes, transactionsRes, employeesRes] = await Promise.all([
      fetch('/api/hr/banks').then((res) => res.json()).catch(() => null),
      fetch('/api/hr/transactions').then((res) => res.json()).catch(() => null),
      fetch('/api/hr/employees').then((res) => res.json()).catch(() => null),
    ]);

    const bankRows = Array.isArray(banksRes?.data?.banks) ? banksRes.data.banks : [];
    if (bankRows.length > 0) {
      const nextBanks = bankRows.map((bank: any) => ({
        id: bank.id,
        accountName: bank.accountName,
        bankName: bank.bankName,
        accountNumber: bank.accountNumber,
        balance: Number(bank.balance || 0),
      }));
      setBanks(nextBanks);
      setSelectedBankId((current) => nextBanks.some((bank: BankAccount) => bank.id === current) ? current : nextBanks[0].id);
    }

    if (typeof banksRes?.data?.summary?.totalAdvanceOutstanding === 'number') {
      setAdvanceOutstanding(banksRes.data.summary.totalAdvanceOutstanding);
    }

    const txRows = Array.isArray(transactionsRes?.data) ? transactionsRes.data : [];
    if (txRows.length > 0) setTransactions(txRows.map(mapTransaction));

    const employeeRows = Array.isArray(employeesRes?.data) ? employeesRes.data : [];
    setEmployees(employeeRows.map((employee: any) => ({
      id: employee.id,
      name: employee.name,
      advanceBalance: Number(employee.advanceBalance || 0),
    })));
    if (!selectedEmployeeId && employeeRows[0]?.id) {
      setSelectedEmployeeId(employeeRows[0].id);
      setPayPartyName(employeeRows[0].name);
    }
  };

  useEffect(() => {
    refreshBanks().catch(() => undefined);
  }, []);

  // Add Bank Handler
  const handleAddBank = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAccName || !newAccNum) return;

    const response = await fetch('/api/hr/banks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        accountName: newAccName,
        bankName: newBankName || 'Virtual Bank',
        accountNumber: newAccNum,
        balance: Number(newBankBal || 0),
      }),
    });
    const payload = await response.json();
    if (!response.ok) {
      alert(payload?.error?.message || 'Failed to create bank account');
      return;
    }

    const createdBank = payload?.data;
    const newBank: BankAccount = {
      id: createdBank.id,
      accountName: newAccName.toLowerCase().replace(/\s+/g, '-'),
      bankName: newBankName || 'Virtual Bank',
      accountNumber: newAccNum,
      balance: Number(newBankBal || 0),
    };

    setBanks((prev) => [...prev, newBank]);
    setShowAddBankModal(false);
    setNewBankName('');
    setNewAccName('');
    setNewAccNum('');
    setNewBankBal(0);
    refreshBanks().catch(() => undefined);
  };

  // Deposit Money Handler (Payment IN)
  const handleAddMoney = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!depositAmount || depositAmount <= 0) return;

    const response = await fetch(`/api/hr/banks/${selectedBank.id}/deposit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        amount: depositAmount,
        partyName: depositParty,
        details: depositDetails,
      }),
    });
    const payload = await response.json();
    if (!response.ok) {
      alert(payload?.error?.message || 'Failed to deposit money');
      return;
    }

    const newBal = selectedBank.balance + depositAmount;

    setBanks((prev) =>
      prev.map((b) => (b.id === selectedBank.id ? { ...b, balance: newBal } : b))
    );

    const newTx: TransactionItem = {
      id: `tx-${Date.now()}`,
      date: '7/30/2026',
      partyName: depositParty,
      details: depositDetails,
      type: 'IN',
      amount: depositAmount,
      balanceAfter: newBal,
    };

    setTransactions((prev) => [newTx, ...prev]);
    setShowAddMoneyModal(false);
    refreshBanks().catch(() => undefined);
  };

  // Make Payment Handler (Payment OUT)
  const handleMakePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payAmount || payAmount <= 0) return;
    if (!selectedEmployeeId) {
      alert('Select an employee first');
      return;
    }

    const response = await fetch(payCategory === 'ADVANCE' ? '/api/hr/loans' : '/api/hr/payments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payCategory === 'ADVANCE'
        ? {
          employeeId: selectedEmployeeId,
          bankAccountId: selectedBank.id,
          totalAmount: payAmount,
          monthlyEmi,
          notes: payDetails,
        }
        : {
          employeeId: selectedEmployeeId,
          bankAccountId: selectedBank.id,
          paymentType: 'SALARY',
          amount: payAmount,
          details: payDetails,
        }),
    });
    const payload = await response.json();
    if (!response.ok) {
      alert(payload?.error?.message || 'Failed to make payment');
      return;
    }

    const newBal = selectedBank.balance - payAmount;

    setBanks((prev) =>
      prev.map((b) => (b.id === selectedBank.id ? { ...b, balance: newBal } : b))
    );

    if (payCategory === 'ADVANCE') {
      setAdvanceOutstanding((prev) => prev + payAmount);
    }

    const newTx: TransactionItem = {
      id: `tx-${Date.now()}`,
      date: '7/30/2026',
      partyName: payPartyName,
      details: payCategory === 'SALARY' ? 'Salary payment' : 'Advance payment',
      subDetails: payDetails,
      type: 'OUT',
      amount: payAmount,
      balanceAfter: newBal,
    };

    setTransactions((prev) => [newTx, ...prev]);
    setShowPaymentModal(false);
    refreshBanks().catch(() => undefined);
  };

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <HrSubmoduleNav />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-foreground">Banks & Advances</h2>
          <p className="text-xs text-muted-foreground">Manage corporate bank liquidity, record virtual bank deposits, disburse advances, and inspect IN/OUT transaction logs.</p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowAddBankModal(true)}
            className="px-4 py-2 rounded-xl border border-input bg-card text-foreground text-xs font-bold hover:bg-muted transition-colors flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            Add Bank
          </button>
          <button
            onClick={() => alert(`Active Advances Outstanding: ₹${advanceOutstanding.toLocaleString()}`)}
            className="px-4 py-2 rounded-xl border border-input bg-card text-foreground text-xs font-bold hover:bg-muted transition-colors flex items-center gap-1.5"
          >
            <Landmark className="w-4 h-4 text-amber-600" />
            View Advances
          </button>
          <button
            onClick={() => setShowPaymentModal(true)}
            className="px-5 py-2.5 rounded-xl bg-teal-600 text-white text-xs font-bold hover:bg-teal-700 transition-all shadow-md flex items-center gap-2"
          >
            <CreditCard className="w-4 h-4" />
            Make Payment
          </button>
        </div>
      </div>

      {/* TWO COLUMN DASHBOARD LAYOUT (Matching Screenshot 4 & 5) */}
      <div className="grid gap-6 lg:grid-cols-4">
        {/* LEFT SUMMARY & BANKS LIST PANEL */}
        <div className="lg:col-span-1 space-y-4">
          <div className="p-5 rounded-2xl border border-border bg-card shadow-sm space-y-3">
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Total Liquidity Balance</span>
              <div className="text-2xl font-black text-foreground">
                ₹ {totalBalance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </div>
            </div>

            <div className="space-y-1 pt-3 border-t border-border">
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Advance Outstanding</span>
              <div className="text-xl font-black text-amber-600">
                ₹ {advanceOutstanding.toLocaleString('en-IN')}
              </div>
            </div>
          </div>

          {/* BANK ACCOUNTS LIST */}
          <div className="p-4 rounded-2xl border border-border bg-card shadow-sm space-y-3">
            <div className="flex items-center justify-between border-b border-border pb-2">
              <span className="text-xs font-bold text-muted-foreground uppercase">Bank Accounts</span>
              <button
                onClick={() => setShowAddBankModal(true)}
                className="text-[11px] font-bold text-teal-600 hover:text-teal-700"
              >
                + Add New Bank
              </button>
            </div>

            <div className="space-y-2">
              {banks.map((b) => (
                <div
                  key={b.id}
                  onClick={() => setSelectedBankId(b.id)}
                  className={cn(
                    "p-3 rounded-xl cursor-pointer transition-all border flex items-center justify-between",
                    selectedBank.id === b.id
                      ? "bg-teal-500/10 border-teal-500/40 font-bold"
                      : "bg-background border-border hover:border-muted-foreground/30"
                  )}
                >
                  <div className="space-y-0.5">
                    <div className="text-xs font-black text-foreground flex items-center gap-1.5">
                      <Landmark className="w-3.5 h-3.5 text-teal-600" />
                      {b.accountName}
                    </div>
                    <div className="text-[10px] text-muted-foreground">company | {b.accountNumber}</div>
                  </div>
                  <div className="text-xs font-black text-foreground text-right">
                    ₹ {b.balance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT TRANSACTIONS & SELECTED ACCOUNT STREAM */}
        <div className="lg:col-span-3 space-y-6">
          <div className="p-6 rounded-2xl border border-border bg-card shadow-sm space-y-6">
            {/* Header badges */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
              <div className="flex items-center gap-3">
                <span className="px-3 py-1 rounded-lg bg-teal-500/10 text-teal-600 text-xs font-extrabold uppercase tracking-wider border border-teal-500/30">
                  All Transactions ({transactions.length} total)
                </span>
              </div>

              {/* In / Out summary badges */}
              <div className="flex items-center gap-3 text-xs font-extrabold">
                <span className="px-3 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-600 border border-emerald-500/30">
                  In ₹ {totalIn.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </span>
                <span className="px-3 py-1.5 rounded-lg bg-rose-500/10 text-rose-600 border border-rose-500/30">
                  Out ₹ {totalOut.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            {/* Selected Account Info Bar */}
            <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-muted/40 border border-border">
              <div>
                <span className="text-[10px] font-bold text-muted-foreground uppercase block">Account Name</span>
                <span className="text-sm font-black text-foreground">{selectedBank.accountName}</span>
                <span className="text-xs text-muted-foreground ml-2">({selectedBank.bankName} | {selectedBank.accountNumber})</span>
              </div>

              <div className="flex items-center gap-3">
                <div>
                  <span className="text-[10px] font-bold text-muted-foreground uppercase block text-right">Available Balance</span>
                  <span className="text-base font-black text-foreground">
                    ₹ {selectedBank.balance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </span>
                </div>

                <div className="flex items-center gap-2 pl-3 border-l border-border">
                  <button
                    onClick={() => setShowAddMoneyModal(true)}
                    className="px-3 py-2 rounded-lg border border-input bg-card text-foreground text-xs font-bold hover:bg-muted transition-colors flex items-center gap-1"
                  >
                    + Add Money
                  </button>
                  <button
                    onClick={() => setShowPaymentModal(true)}
                    className="px-4 py-2 rounded-lg bg-teal-600 text-white text-xs font-bold hover:bg-teal-700 transition-all shadow-sm"
                  >
                    Make Payment
                  </button>
                </div>
              </div>
            </div>

            {/* TRANSACTIONS STREAM TABLE (Matching Screenshot 4 & 5) */}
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
                  {transactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-muted/40 transition-colors">
                      <td className="p-4 font-bold text-foreground">{tx.date}</td>
                      <td className="p-4">
                        <div className="font-extrabold text-foreground">{tx.partyName}</div>
                        {tx.subDetails && <div className="text-[10px] text-muted-foreground">{tx.subDetails}</div>}
                      </td>
                      <td className="p-4 text-muted-foreground font-medium">{tx.details}</td>
                      <td className="p-4 text-right font-black text-emerald-600">
                        {tx.type === 'IN' ? `₹ ${tx.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}` : '-'}
                      </td>
                      <td className="p-4 text-right">
                        {tx.type === 'OUT' ? (
                          <div>
                            <span className="font-black text-rose-600 block">
                              ₹ {tx.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                            </span>
                            <span className="text-[10px] text-muted-foreground block">
                              Balance ₹ {tx.balanceAfter.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                            </span>
                          </div>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* ADD BANK MODAL */}
      {showAddBankModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-card border border-border rounded-2xl p-6 space-y-5 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-base font-extrabold text-foreground">Add New Virtual Bank Account</h3>
              <button onClick={() => setShowAddBankModal(false)} className="text-muted-foreground hover:text-foreground font-bold">✕</button>
            </div>

            <form onSubmit={handleAddBank} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-foreground block mb-1">Account Display Name *</label>
                <input
                  type="text"
                  value={newAccName}
                  onChange={(e) => setNewAccName(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:outline-none"
                  placeholder="e.g. sbi-primary"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-bold text-foreground block mb-1">Bank Name</label>
                <input
                  type="text"
                  value={newBankName}
                  onChange={(e) => setNewBankName(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:outline-none"
                  placeholder="State Bank of India"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-foreground block mb-1">Account Number *</label>
                <input
                  type="text"
                  value={newAccNum}
                  onChange={(e) => setNewAccNum(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:outline-none"
                  placeholder="1020304050"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-bold text-foreground block mb-1">Initial Balance (₹)</label>
                <input
                  type="number"
                  value={newBankBal}
                  onChange={(e) => setNewBankBal(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:outline-none"
                  placeholder="500000"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setShowAddBankModal(false)}
                  className="px-4 py-2 rounded-lg border border-input text-xs font-bold hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-teal-600 text-white text-xs font-bold hover:bg-teal-700"
                >
                  Create Bank Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD MONEY (DEPOSIT IN) MODAL */}
      {showAddMoneyModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-card border border-border rounded-2xl p-6 space-y-5 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-base font-extrabold text-foreground">Add Money / Deposit into {selectedBank.accountName}</h3>
              <button onClick={() => setShowAddMoneyModal(false)} className="text-muted-foreground hover:text-foreground font-bold">✕</button>
            </div>

            <form onSubmit={handleAddMoney} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-foreground block mb-1">Deposit Amount (₹) *</label>
                <input
                  type="number"
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:outline-none"
                  min="1"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-bold text-foreground block mb-1">Depositor / Party Name</label>
                <input
                  type="text"
                  value={depositParty}
                  onChange={(e) => setDepositParty(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:outline-none"
                  placeholder="Bank deposit"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-foreground block mb-1">Payment Details / Reference</label>
                <input
                  type="text"
                  value={depositDetails}
                  onChange={(e) => setDepositDetails(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-medium focus:outline-none"
                  placeholder="Payment in"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setShowAddMoneyModal(false)}
                  className="px-4 py-2 rounded-lg border border-input text-xs font-bold hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700"
                >
                  Deposit Money (IN Transaction)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MAKE PAYMENT (OUT) MODAL */}
      {showPaymentModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-card border border-border rounded-2xl p-6 space-y-5 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-base font-extrabold text-foreground">Make Employee Payment (OUT)</h3>
              <button onClick={() => setShowPaymentModal(false)} className="text-muted-foreground hover:text-foreground font-bold">✕</button>
            </div>

            <form onSubmit={handleMakePayment} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-foreground block mb-1">Target Employee</label>
                <select
                  value={selectedEmployeeId}
                  onChange={(e) => {
                    const employee = employees.find((item) => item.id === e.target.value);
                    setSelectedEmployeeId(e.target.value);
                    setPayPartyName(employee?.name || '');
                  }}
                  className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:outline-none"
                  required
                >
                  <option value="">Select employee</option>
                  {employees.map((employee) => (
                    <option key={employee.id} value={employee.id}>{employee.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-foreground block mb-1">Category</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPayCategory('SALARY')}
                    className={cn(
                      "py-2 px-3 rounded-lg text-xs font-bold border transition-all",
                      payCategory === 'SALARY' ? "bg-teal-600 text-white border-teal-600" : "border-input hover:bg-muted"
                    )}
                  >
                    Salary Payment
                  </button>
                  <button
                    type="button"
                    onClick={() => setPayCategory('ADVANCE')}
                    className={cn(
                      "py-2 px-3 rounded-lg text-xs font-bold border transition-all",
                      payCategory === 'ADVANCE' ? "bg-amber-600 text-white border-amber-600" : "border-input hover:bg-muted"
                    )}
                  >
                    Advance Payment
                  </button>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-foreground block mb-1">Amount (₹) *</label>
                <input
                  type="number"
                  value={payAmount}
                  onChange={(e) => setPayAmount(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:outline-none"
                  required
                />
              </div>

              {payCategory === 'ADVANCE' && (
                <div>
                  <label className="text-xs font-bold text-foreground block mb-1">Monthly EMI (INR) *</label>
                  <input
                    type="number"
                    value={monthlyEmi}
                    onChange={(e) => setMonthlyEmi(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:outline-none"
                    min="1"
                    required
                  />
                </div>
              )}

              <div>
                <label className="text-xs font-bold text-foreground block mb-1">Transaction Details</label>
                <input
                  type="text"
                  value={payDetails}
                  onChange={(e) => setPayDetails(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-medium focus:outline-none"
                  placeholder="1 May - 31 May 2026"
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
                  Execute OUT Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
