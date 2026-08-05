'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { AlertTriangle, Lightbulb, ShieldAlert, Cpu, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface InsightAlert {
  id: string;
  type: 'COST_RISK' | 'DELAY_PREDICTION' | 'BUDGET_RISK';
  title: string;
  desc: string;
  impact: string;
}

function listFrom(payload: any): any[] {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.data?.data)) return payload.data.data;
  return [];
}

export default function AiInsightsPage() {
  const [projects, setProjects] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [items, setItems] = useState<any[]>([]);
  const [query, setQuery] = useState('');
  const [queryAnswer, setQueryAnswer] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetch('/api/projects?limit=1000'),
      fetch('/api/procurement/orders?limit=1000'),
      fetch('/api/procurement/items?limit=1000'),
    ]).then(async ([projectResponse, orderResponse, itemResponse]) => {
      const [projectPayload, orderPayload, itemPayload] = await Promise.all([
        projectResponse.json().catch(() => null),
        orderResponse.json().catch(() => null),
        itemResponse.json().catch(() => null),
      ]);
      if (cancelled) return;
      if (!projectResponse.ok || !orderResponse.ok || !itemResponse.ok) throw new Error('Failed to load live operational data');
      setProjects(listFrom(projectPayload));
      setOrders(listFrom(orderPayload));
      setItems(listFrom(itemPayload));
    }).catch((err: any) => {
      if (!cancelled) setError(err.message || 'Failed to load operational data');
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });

    return () => { cancelled = true; };
  }, []);

  const insights = useMemo<InsightAlert[]>(() => projects.flatMap((project, index) => {
    const budget = Number(project.budget || 0);
    const spent = Number(project.actualCost || project.spent || 0);
    const status = String(project.status || '').toUpperCase();
    const progress = Number(project.progress || 0);
    const result: InsightAlert[] = [];

    if (budget > 0 && spent > budget) {
      result.push({
        id: `${project.id || index}-budget`,
        type: 'BUDGET_RISK',
        title: `${project.name || 'Project'} budget variance`,
        desc: `Recorded spend is ${Math.round((spent / budget) * 100)}% of the project budget.`,
        impact: `Variance: ${Math.round(spent - budget).toLocaleString()}`,
      });
    }
    if (['ON_HOLD', 'DELAYED', 'AT_RISK'].includes(status)) {
      result.push({
        id: `${project.id || index}-delay`,
        type: 'DELAY_PREDICTION',
        title: `${project.name || 'Project'} requires schedule review`,
        desc: `The backend project status is ${status.replaceAll('_', ' ')}.`,
        impact: `Progress recorded: ${progress}%`,
      });
    }
    return result;
  }), [projects]);

  const answerQuery = (event: React.FormEvent) => {
    event.preventDefault();
    const normalized = query.toLowerCase();
    const totalBudget = projects.reduce((sum, project) => sum + Number(project.budget || 0), 0);
    const totalSpent = projects.reduce((sum, project) => sum + Number(project.actualCost || project.spent || 0), 0);

    if (normalized.includes('budget') || normalized.includes('cost')) {
      setQueryAnswer(`Live project data shows ${projects.length} projects, recorded budget ${totalBudget.toLocaleString()}, and recorded spend ${totalSpent.toLocaleString()}.`);
    } else if (normalized.includes('material') || normalized.includes('inventory')) {
      setQueryAnswer(`Live procurement data shows ${items.length} inventory items and ${orders.length} purchase orders.`);
    } else if (normalized.includes('delay') || normalized.includes('schedule')) {
      setQueryAnswer(`${insights.filter((insight) => insight.type === 'DELAY_PREDICTION').length} schedule indicators were derived from current project statuses.`);
    } else {
      setQueryAnswer(`The connected workspace currently contains ${projects.length} projects, ${orders.length} purchase orders, and ${items.length} inventory items.`);
    }
  };

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader title="AI Operational Insights Desk" description="Operational indicators derived from the active organization APIs." />
      {error && <div className="flex items-center gap-2 border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-600"><AlertCircle className="h-4 w-4" />{error}</div>}

      <div className="grid gap-6 md:grid-cols-3">
        <div className="md:col-span-2 space-y-4">
          {loading ? <div className="p-8 text-center text-xs text-muted-foreground">Loading live indicators...</div> : insights.length === 0 ? (
            <div className="p-8 text-center border border-dashed border-border text-xs text-muted-foreground">No risk indicators returned by the current organization data.</div>
          ) : insights.map((insight) => (
            <div key={insight.id} className="p-5 rounded-xl border border-border bg-card shadow-sm flex items-start gap-4 text-left">
              {insight.type === 'DELAY_PREDICTION' ? <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0" /> : insight.type === 'BUDGET_RISK' ? <Cpu className="h-5 w-5 text-purple-500 shrink-0" /> : <ShieldAlert className="h-5 w-5 text-red-500 shrink-0" />}
              <div className="space-y-2 flex-1">
                <div className="flex items-center gap-2"><h4 className="font-extrabold text-xs uppercase tracking-wide">{insight.title}</h4><span className={cn('text-[8px] font-black px-1.5 py-0.5 rounded border uppercase', insight.type === 'BUDGET_RISK' ? 'bg-purple-500/10 text-purple-600 border-purple-500/20' : 'bg-amber-500/10 text-amber-600 border-amber-500/20')}>{insight.type.replaceAll('_', ' ')}</span></div>
                <p className="text-xs text-muted-foreground leading-relaxed">{insight.desc}</p>
                <div className="text-[10px] font-black text-primary uppercase tracking-wide">{insight.impact}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="p-5 rounded-xl border border-border bg-card shadow-sm flex flex-col justify-between h-[360px] text-left">
          <div className="space-y-4"><h4 className="font-extrabold text-xs uppercase tracking-wide border-b border-border pb-2.5 flex items-center gap-1.5"><Lightbulb className="h-4 w-4 text-primary" /> Ask About Live Data</h4>
            <form onSubmit={answerQuery} className="space-y-3"><textarea placeholder="Ask about materials, budget, or project delays..." value={query} onChange={(event) => setQuery(event.target.value)} required rows={3} className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background focus:outline-none text-foreground" /><button type="submit" className="w-full py-2 rounded-lg bg-[#0F4C81] text-white text-xs font-bold">Analyze Current Records</button></form>
            {queryAnswer && <div className="p-3 border border-border rounded-lg bg-secondary/20 text-[10px] leading-relaxed text-foreground">{queryAnswer}</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
