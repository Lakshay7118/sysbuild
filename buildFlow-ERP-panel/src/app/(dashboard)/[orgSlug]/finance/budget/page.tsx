'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { 
  Building, User, Calendar, Calculator, Sparkles, CheckCircle2
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface BudgetLine {
  id: string;
  category: string;
  allocated: number;
  estimated: number;
  actual: number;
}

export default function BudgetPage() {
  const [budgetItems] = useState<BudgetLine[]>([
    { id: '1', category: 'Core Concrete Slab Foundation', allocated: 250000, estimated: 245000, actual: 232000 },
    { id: '2', category: 'Framing Structural Steel', allocated: 380000, estimated: 390000, actual: 395000 },
    { id: '3', category: 'Electrical Core Cabling & Outlets', allocated: 120000, estimated: 115000, actual: 98000 },
    { id: '4', category: 'Landscaping & Site Operations Setup', allocated: 85000, estimated: 82000, actual: 81000 }
  ]);

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Budget Variance Auditor"
        description="Compare allocated budget capital margins, project estimated targets, active actual costs, and audit variances."
      />

      {/* Variance ledger */}
      <div className="overflow-hidden border border-border rounded-xl bg-card shadow-md">
        <table className="w-full border-collapse text-left text-xs text-foreground">
          <thead>
            <tr className="bg-secondary/40 border-b border-border font-semibold uppercase tracking-wider text-muted-foreground">
              <th className="p-4">Budget Line Item</th>
              <th className="p-4 text-right">Allocated Budget</th>
              <th className="p-4 text-right">Estimated Cost</th>
              <th className="p-4 text-right">Actual Spend</th>
              <th className="p-4 text-right">Variance Variance</th>
              <th className="p-4 text-right">Auditor Flag</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {budgetItems.map((b) => {
              const variance = b.allocated - b.actual;
              const isOver = variance < 0;

              return (
                <tr key={b.id} className="hover:bg-secondary/15 transition-all">
                  <td className="p-4 font-bold text-foreground">{b.category}</td>
                  <td className="p-4 text-right font-semibold">{formatCurrency(b.allocated)}</td>
                  <td className="p-4 text-right font-medium text-muted-foreground">{formatCurrency(b.estimated)}</td>
                  <td className="p-4 text-right font-bold text-foreground">{formatCurrency(b.actual)}</td>
                  <td className={cn(
                    "p-4 text-right font-black",
                    isOver ? 'text-red-500':'text-emerald-500'
                  )}>
                    {isOver ? '-':'+'}{formatCurrency(Math.abs(variance))}
                  </td>
                  <td className="p-4 text-right">
                    <span className={cn(
                      "text-[9px] font-black px-1.5 py-0.5 rounded border uppercase",
                      isOver ? 'bg-red-500/10 text-red-600 border-red-500/20 animate-pulse' : 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
                    )}>{isOver ? 'DEFICIT ALERT':'SAFE CAP'}</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
