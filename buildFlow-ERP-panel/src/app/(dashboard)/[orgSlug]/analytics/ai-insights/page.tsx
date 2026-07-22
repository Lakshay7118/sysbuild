'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { 
  Sparkles, AlertTriangle, Lightbulb, Play, Search, X, Check, ShieldAlert, Cpu
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface InsightAlert {
  id: string;
  type: 'COST_RISK' | 'DELAY_PREDICTION' | 'BUDGET_RISK' | 'MATERIAL_FORECAST';
  title: string;
  desc: string;
  impact: string;
}

export default function AiInsightsPage() {
  const [insights, setInsights] = useState<InsightAlert[]>([
    {
      id: '1',
      type: 'DELAY_PREDICTION',
      title: 'Concrete Supply Chain Rain Risk',
      desc: 'Weather models show 80% storm risk in Sydney next Tuesday. Core concrete pouring operations could face delay blockages.',
      impact: 'Est. project impact: 2 working days delay.'
    },
    {
      id: '2',
      type: 'COST_RISK',
      title: 'Subcontractor Labor Rate Spike Alert',
      desc: 'Framing Team A invoice base rate exceeds active contract values by 12.5% without approved change order reference.',
      impact: 'Est. cost variance: +$15,000 surcharge hazard.'
    },
    {
      id: '3',
      type: 'BUDGET_RISK',
      title: 'Steel Construction Overspend Risk',
      desc: 'Metropolitan Square steel installation runs at 94% of budget caps while only 78% completed.',
      impact: 'Budget variance warning: Deficit prediction of $22,000.'
    },
    {
      id: '4',
      type: 'MATERIAL_FORECAST',
      title: 'Steel Rebar Depletion Forecast',
      desc: 'Slab reinforcement rebar consumption rates indicate current stock will deplete in 18 days.',
      impact: 'Recommendation: Reorder rebar within 8 days to avoid supply deficit.'
    }
  ]);

  const [query, setQuery] = useState('');
  const [queryAnswer, setQueryAnswer] = useState<string | null>(null);
  const [runningQuery, setRunningQuery] = useState(false);

  const handleQuerySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRunningQuery(true);
    setQueryAnswer(null);

    setTimeout(() => {
      setRunningQuery(false);
      setQueryAnswer("AI Answer: Subcontractor framing margins are safe. However, actual spend on framing steel exceeds budgeted allocations by 4.2%. Safety PPE checklist compliance is 98%.");
    }, 1500);
  };

  const getIcon = (type: InsightAlert['type']) => {
    switch(type) {
      case 'DELAY_PREDICTION': return <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0" />;
      case 'COST_RISK': return <ShieldAlert className="h-5 w-5 text-red-500 shrink-0 animate-pulse" />;
      case 'BUDGET_RISK': return <Cpu className="h-5 w-5 text-purple-500 shrink-0" />;
      case 'MATERIAL_FORECAST': return <Lightbulb className="h-5 w-5 text-emerald-500 shrink-0" />;
    }
  };

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="AI Operational Insights Desk"
        description="Verify automated supply risk warnings, optimization recommendations, billing anomalies, and ask ad-hoc project queries."
      />

      <div className="grid gap-6 md:grid-cols-3">
        {/* Core Insights Alerts */}
        <div className="md:col-span-2 space-y-4">
          {insights.map((ins) => (
            <div key={ins.id} className="p-5 rounded-xl border border-border bg-card shadow-sm flex items-start gap-4 hover:border-primary/20 transition-all text-left">
              {getIcon(ins.type)}
              <div className="space-y-2 flex-1">
                <div className="flex items-center gap-2">
                  <h4 className="font-extrabold text-xs text-foreground uppercase tracking-wide">{ins.title}</h4>
                  <span className={cn(
                    "text-[8px] font-black px-1.5 py-0.5 rounded border uppercase shrink-0",
                    ins.type === 'COST_RISK' ? 'bg-red-500/10 text-red-600 border-red-500/20' :
                    ins.type === 'DELAY_PREDICTION' ? 'bg-amber-500/10 text-amber-600 border-amber-500/20' :
                    ins.type === 'BUDGET_RISK' ? 'bg-purple-500/10 text-purple-600 border-purple-500/20' :
                    'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
                  )}>{ins.type.replace('_', ' ')}</span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">{ins.desc}</p>
                <div className="text-[10px] font-black text-primary uppercase tracking-wide">{ins.impact}</div>
              </div>
            </div>
          ))}
        </div>

        {/* AI Query Input Desk */}
        <div className="p-5 rounded-xl border border-border bg-card shadow-sm flex flex-col justify-between h-[360px] text-left">
          <div className="space-y-4 overflow-y-auto flex-1 text-xs">
            <h4 className="font-extrabold text-xs text-foreground uppercase tracking-wide border-b border-border pb-2.5 flex items-center gap-1.5">
              <Sparkles className="h-4.5 w-4.5 text-primary animate-pulse" /> Ask AI Agent Query
            </h4>
            
            <form onSubmit={handleQuerySubmit} className="space-y-3">
              <textarea 
                placeholder="Ask about materials delay risk, inventory status, budget anomalies..."
                value={query}
                onChange={e => setQuery(e.target.value)}
                required
                rows={3}
                className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background focus:outline-none text-foreground"
              />
              <button 
                type="submit"
                disabled={runningQuery}
                className="w-full py-2 rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] text-xs font-bold shadow-md flex items-center justify-center gap-1.5"
              >
                {runningQuery ? 'Computing Audit...' : 'Submit AI Query'}
              </button>
            </form>

            {queryAnswer && (
              <div className="p-3 border border-border rounded-lg bg-secondary/20 text-[10px] leading-relaxed text-foreground">
                {queryAnswer}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
