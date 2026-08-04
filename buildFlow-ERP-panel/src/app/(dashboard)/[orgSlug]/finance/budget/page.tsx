'use client';

import React, { useEffect, useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { Calculator, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';

interface BudgetLine {
  id: string;
  category: string;
  allocated: number;
  estimated: number;
  actual: number;
  pending: number;
}

const unwrapList = (json: any) => Array.isArray(json) ? json : (json?.data || []);

export default function BudgetPage() {
  const [budgetItems, setBudgetItems] = useState<BudgetLine[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const fetchBudget = async () => {
    try {
      setIsLoading(true);
      const [projectRes, expenseRes] = await Promise.all([
        fetch('/api/projects'),
        fetch('/api/finance/expenses'),
      ]);
      const projectJson = projectRes.ok ? await projectRes.json() : [];
      const expenseJson = expenseRes.ok ? await expenseRes.json() : [];
      const expenses = unwrapList(expenseJson);

      const approvedByProject = new Map<string, number>();
      const pendingByProject = new Map<string, number>();
      expenses.forEach((expense: any) => {
        if (!expense.projectId) return;
        const amount = Number(expense.amount) || 0;
        if (expense.status === 'APPROVED') {
          approvedByProject.set(expense.projectId, (approvedByProject.get(expense.projectId) || 0) + amount);
        } else if (expense.status === 'PENDING') {
          pendingByProject.set(expense.projectId, (pendingByProject.get(expense.projectId) || 0) + amount);
        }
      });

      setBudgetItems(unwrapList(projectJson).map((project: any) => {
        const approvedSpend = approvedByProject.get(project.id) || 0;
        const projectActual = Number(project.actualCost) || 0;
        return {
          id: project.id,
          category: project.name || project.code || '',
          allocated: Number(project.budget) || 0,
          estimated: Number(project.estimatedCost) || 0,
          actual: Math.max(projectActual, approvedSpend),
          pending: pendingByProject.get(project.id) || 0,
        };
      }).filter((line: BudgetLine) => line.id));
    } catch (err) {
      console.error('Failed to load budget variance:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchBudget();
  }, []);

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Budget Variance Auditor"
        description="Compare project budget, estimated cost, approved actual spend, and pending claims."
        actions={
          <button onClick={fetchBudget} className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg border border-border bg-card hover:bg-secondary text-muted-foreground hover:text-foreground transition-all shadow-xs">
            <RefreshCw className={cn('h-3.5 w-3.5', isLoading && 'animate-spin')} />
            <span>Sync</span>
          </button>
        }
      />

      <div className="overflow-hidden border border-border rounded-xl bg-card shadow-md">
        <table className="w-full border-collapse text-left text-xs text-foreground">
          <thead>
            <tr className="bg-secondary/40 border-b border-border font-semibold uppercase tracking-wider text-muted-foreground">
              <th className="p-4">Project / Budget Line</th>
              <th className="p-4 text-right">Allocated Budget</th>
              <th className="p-4 text-right">Estimated Cost</th>
              <th className="p-4 text-right">Approved Actual</th>
              <th className="p-4 text-right">Pending Claims</th>
              <th className="p-4 text-right">Variance</th>
              <th className="p-4 text-right">Auditor Flag</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {budgetItems.map((b) => {
              const variance = b.allocated - b.actual;
              const isOver = b.allocated > 0 && variance < 0;
              const isUnbudgeted = b.allocated === 0 && (b.actual > 0 || b.pending > 0);

              return (
                <tr key={b.id} className="hover:bg-secondary/15 transition-all">
                  <td className="p-4 font-bold text-foreground">
                    <span className="inline-flex items-center gap-2"><Calculator className="h-4 w-4 text-primary" />{b.category}</span>
                  </td>
                  <td className="p-4 text-right font-semibold">{formatCurrency(b.allocated)}</td>
                  <td className="p-4 text-right font-medium text-muted-foreground">{formatCurrency(b.estimated)}</td>
                  <td className="p-4 text-right font-bold text-foreground">{formatCurrency(b.actual)}</td>
                  <td className="p-4 text-right font-bold text-amber-600">{formatCurrency(b.pending)}</td>
                  <td className={cn('p-4 text-right font-black', isOver || isUnbudgeted ? 'text-red-500':'text-emerald-500')}>
                    {isUnbudgeted ? '-' : isOver ? '-' : '+'}{formatCurrency(Math.abs(isUnbudgeted ? b.actual : variance))}
                  </td>
                  <td className="p-4 text-right">
                    <span className={cn(
                      'text-[9px] font-black px-1.5 py-0.5 rounded border uppercase',
                      isOver || isUnbudgeted ? 'bg-red-500/10 text-red-600 border-red-500/20' : 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
                    )}>{isUnbudgeted ? 'UNBUDGETED' : isOver ? 'DEFICIT ALERT':'WITHIN BUDGET'}</span>
                  </td>
                </tr>
              );
            })}
            {budgetItems.length === 0 && (
              <tr>
                <td colSpan={7} className="p-8 text-center text-muted-foreground font-semibold">
                  No project budgets found. Create projects with budgets to audit variance.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
