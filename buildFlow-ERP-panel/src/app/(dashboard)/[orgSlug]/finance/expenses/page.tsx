'use client';

import React, { useEffect, useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { Plus, X, Tag, Upload, Link, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ExpenseItem {
  id: string;
  category: string;
  desc: string;
  amount: number;
  hasReceipt: boolean;
  budgetLink: string;
  projectId?: string;
  date: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
}

interface ProjectOption {
  id: string;
  name: string;
}

const unwrapList = (json: any) => Array.isArray(json) ? json : (json?.data || []);

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState<ExpenseItem[]>([]);
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [category, setCategory] = useState('Materials');
  const [desc, setDesc] = useState('');
  const [amount, setAmount] = useState(0);
  const [projectId, setProjectId] = useState('');
  const [receiptUrl, setReceiptUrl] = useState('');

  const fetchExpenses = async () => {
    try {
      setIsLoading(true);
      const [expenseRes, projectRes] = await Promise.all([
        fetch('/api/finance/expenses'),
        fetch('/api/projects'),
      ]);
      const expenseJson = expenseRes.ok ? await expenseRes.json() : [];
      const projectJson = projectRes.ok ? await projectRes.json() : [];

      setExpenses(unwrapList(expenseJson).map((expense: any) => ({
        id: expense.id,
        category: expense.category || '',
        desc: expense.description || '',
        amount: Number(expense.amount) || 0,
        hasReceipt: Boolean(expense.receiptUrl),
        budgetLink: expense.project?.name || '',
        projectId: expense.projectId,
        date: expense.date ? new Date(expense.date).toISOString().slice(0, 10) : '',
        status: expense.status || 'PENDING',
      })));

      setProjects(unwrapList(projectJson).map((project: any) => ({
        id: project.id,
        name: project.name,
      })).filter((project: ProjectOption) => project.id && project.name));
    } catch (err) {
      console.error('Failed to load expenses:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchExpenses();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload: any = {
      category,
      amount: Number(amount) || 0,
      description: desc,
      date: new Date().toISOString(),
      status: 'PENDING',
    };
    if (projectId) payload.projectId = projectId;
    if (receiptUrl) payload.receiptUrl = receiptUrl;

    try {
      const res = await fetch('/api/finance/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('Failed to create expense');

      setModalOpen(false);
      setDesc('');
      setAmount(0);
      setProjectId('');
      setReceiptUrl('');
      fetchExpenses();
    } catch (err) {
      console.error('Failed to create expense:', err);
    }
  };

  const handleApprove = async (id: string, status: 'APPROVED' | 'REJECTED') => {
    if (status === 'APPROVED') {
      await fetch(`/api/finance/expenses/${id}/approve`, { method: 'POST' });
    } else {
      await fetch('/api/finance/expenses', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status: 'REJECTED' }),
      });
    }
    fetchExpenses();
  };

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Expenses Desk"
        description="Log project and corporate expenses, attach receipt references, and route claims through finance approval."
        actions={
          <div className="flex items-center gap-2">
            <button onClick={fetchExpenses} className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg border border-border bg-card hover:bg-secondary text-muted-foreground hover:text-foreground transition-all shadow-xs">
              <RefreshCw className={cn('h-3.5 w-3.5', isLoading && 'animate-spin')} />
              <span>Sync</span>
            </button>
            <button
              onClick={() => { setDesc(''); setAmount(0); setModalOpen(true); }}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] transition-all shadow-md"
            >
              <Plus className="h-4 w-4" />
              <span>Record Claim</span>
            </button>
          </div>
        }
      />

      <div className="overflow-hidden border border-border rounded-xl bg-card shadow-md">
        <table className="w-full border-collapse text-left text-xs text-foreground">
          <thead>
            <tr className="bg-secondary/40 border-b border-border font-semibold uppercase tracking-wider text-muted-foreground">
              <th className="p-4">Category</th>
              <th className="p-4">Expense Details</th>
              <th className="p-4 text-right">Amount Claimed</th>
              <th className="p-4 text-center">Receipt</th>
              <th className="p-4">Linked Project</th>
              <th className="p-4">Date</th>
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
                    <span className="text-[10px] font-bold text-primary underline">Attached</span>
                  ):(
                    <span className="text-[9px] text-muted-foreground font-bold flex items-center justify-center gap-0.5"><Upload className="h-3 w-3" /> Missing</span>
                  )}
                </td>
                <td className="p-4 font-semibold text-muted-foreground">
                  <span className="flex items-center gap-1"><Link className="h-3.5 w-3.5" /> {e.budgetLink || 'Unassigned'}</span>
                </td>
                <td className="p-4 text-muted-foreground font-semibold">{e.date}</td>
                <td className="p-4">
                  <span className={cn(
                    'text-[8px] font-black px-1.5 py-0.5 rounded border uppercase',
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
            {expenses.length === 0 && (
              <tr>
                <td colSpan={8} className="p-8 text-center text-muted-foreground font-semibold">
                  No expenses found. Record a claim to start the approval flow.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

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
                    <option value="Machinery">Machinery</option>
                    <option value="Travel">Travel / Logistics</option>
                    <option value="Utilities">Utilities</option>
                    <option value="Admin">Admin</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Project</label>
                  <select value={projectId} onChange={e => setProjectId(e.target.value)} className="w-full px-2 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none">
                    <option value="">Unassigned</option>
                    {projects.map(project => <option key={project.id} value={project.id}>{project.name}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Claim Value</label>
                <input type="number" value={amount} onChange={e => setAmount(Number(e.target.value))} required className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
              </div>
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Receipt URL</label>
                <input value={receiptUrl} onChange={e => setReceiptUrl(e.target.value)} placeholder="Optional receipt link" className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
              </div>
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Expense Justification</label>
                <textarea value={desc} onChange={e => setDesc(e.target.value)} required rows={3} className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-xs rounded-lg border border-border hover:bg-secondary">Cancel</button>
                <button type="submit" disabled={!desc || !amount} className="px-4 py-2 text-xs rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] disabled:opacity-40">Record Claim</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
