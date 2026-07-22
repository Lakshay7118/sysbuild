'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { 
  Plus, Check, X, ClipboardList, Clock, ShieldCheck, Tag, Upload, Link
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface ExpenseItem {
  id: string;
  category: string;
  desc: string;
  amount: number;
  hasReceipt: boolean;
  budgetLink: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
}

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState<ExpenseItem[]>([
    { id: '1', category: 'Subcontractors', desc: 'Concrete core pouring labor payment', amount: 15400, hasReceipt: true, budgetLink: 'Core Slab Structure', status: 'APPROVED' },
    { id: '2', category: 'Materials', desc: 'Timber framing plywood boards supply', amount: 8200, hasReceipt: true, budgetLink: 'Framing & Timber', status: 'PENDING' }
  ]);

  const [modalOpen, setModalOpen] = useState(false);
  const [category, setCategory] = useState('Materials');
  const [desc, setDesc] = useState('');
  const [amount, setAmount] = useState(1500);
  const [budgetLink, setBudgetLink] = useState('Core Slab Structure');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const newExp: ExpenseItem = {
      id: `exp_${Date.now()}`,
      category,
      desc,
      amount,
      hasReceipt: true,
      budgetLink,
      status: 'PENDING'
    };
    setExpenses([newExp, ...expenses]);
    setModalOpen(false);
  };

  const handleApprove = (id: string, status: 'APPROVED' | 'REJECTED') => {
    setExpenses(prev => prev.map(e => e.id === id ? { ...e, status } : e));
  };

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Expenses Desk"
        description="Log corporate construction expenses, attach receipt files, and review manager budget approvals."
        actions={
          <button 
            onClick={() => { setDesc(''); setAmount(1500); setModalOpen(true); }}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] transition-all shadow-md"
          >
            <Plus className="h-4 w-4" />
            <span>Record Claim</span>
          </button>
        }
      />

      {/* Grid ledger */}
      <div className="overflow-hidden border border-border rounded-xl bg-card shadow-md">
        <table className="w-full border-collapse text-left text-xs text-foreground">
          <thead>
            <tr className="bg-secondary/40 border-b border-border font-semibold uppercase tracking-wider text-muted-foreground">
              <th className="p-4">Category</th>
              <th className="p-4">Expense Details</th>
              <th className="p-4 text-right">Amount Claimed</th>
              <th className="p-4 text-center">Receipt File</th>
              <th className="p-4">Linked Budget Node</th>
              <th className="p-4">Approval</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {expenses.map((e) => (
              <tr key={e.id} className="hover:bg-secondary/15 transition-all">
                <td className="p-4 font-bold text-foreground">
                  <div className="flex items-center gap-2">
                    <Tag className="h-4 w-4 text-primary shrink-0" />
                    <span>{e.category}</span>
                  </div>
                </td>
                <td className="p-4 font-medium text-foreground max-w-xs truncate">{e.desc}</td>
                <td className="p-4 text-right font-bold text-foreground">{formatCurrency(e.amount)}</td>
                <td className="p-4 text-center">
                  {e.hasReceipt ? (
                    <span className="text-[10px] font-bold text-primary underline cursor-pointer" onClick={() => alert('Opening attached receipt PDF')}>View Receipt</span>
                  ):(
                    <span className="text-[9px] text-red-500 font-bold flex items-center justify-center gap-0.5"><Upload className="h-3 w-3" /> Upload</span>
                  )}
                </td>
                <td className="p-4 font-semibold text-muted-foreground flex items-center gap-1 mt-1.5"><Link className="h-3.5 w-3.5" /> {e.budgetLink}</td>
                <td className="p-4">
                  <span className={cn(
                    "text-[8px] font-black px-1.5 py-0.5 rounded border uppercase",
                    e.status === 'APPROVED' ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' :
                    e.status === 'REJECTED' ? 'bg-red-500/10 text-red-600 border-red-500/20' :
                    'bg-secondary border-border text-muted-foreground'
                  )}>{e.status}</span>
                </td>
                <td className="p-4 text-right">
                  {e.status === 'PENDING' && (
                    <div className="flex justify-end gap-1.5 text-[9px] font-bold">
                      <button onClick={() => handleApprove(e.id, 'APPROVED')} className="px-2 py-1 rounded bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 hover:bg-emerald-500/15">Approve</button>
                      <button onClick={() => handleApprove(e.id, 'REJECTED')} className="px-2 py-1 rounded bg-red-500/10 text-red-600 border border-red-500/20 hover:bg-red-500/15">Reject</button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-border bg-card">
              <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider">Record Expense Claim</h3>
              <button onClick={() => setModalOpen(false)} className="p-1 rounded-md hover:bg-secondary text-muted-foreground"><X className="h-4 w-4" /></button>
            </div>
            <form onSubmit={handleCreate} className="p-5 space-y-4 text-left">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Expense Category</label>
                  <select value={category} onChange={e => setCategory(e.target.value)} className="w-full px-2 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none">
                    <option value="Materials">Materials</option>
                    <option value="Subcontractors">Subcontractors</option>
                    <option value="Machineries">Machineries</option>
                    <option value="Travel">Travel / Logistics</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Linked Budget Category</label>
                  <select value={budgetLink} onChange={e => setBudgetLink(e.target.value)} className="w-full px-2 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none">
                    <option value="Core Slab Structure">Core Slab Structure</option>
                    <option value="Framing & Timber">Framing & Timber</option>
                    <option value="Site Setup Equipment">Site Setup Equipment</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Base Claim Value ($)</label>
                <input type="number" value={amount} onChange={e => setAmount(Number(e.target.value))} required className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
              </div>
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Expense Justification</label>
                <textarea value={desc} onChange={e => setDesc(e.target.value)} required rows={3} className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-xs rounded-lg border border-border hover:bg-secondary">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65]">Record Claim</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
