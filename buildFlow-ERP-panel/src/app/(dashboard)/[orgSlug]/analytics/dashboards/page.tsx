'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { 
  BarChart3, TrendingUp, ShieldCheck, Activity, DollarSign, Users, Sparkles
} from 'lucide-react';
import { cn } from '@/lib/utils';

export default function DashboardsPage() {
  const [activeTab, setActiveTab] = useState<'REVENUE' | 'PROFIT' | 'PROJECTS' | 'MATERIALS' | 'LABOUR' | 'CASH_FLOW'>('REVENUE');

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Operational Analytics Dashboards"
        description="Verify subcontractor efficiency metrics, audit safety checklists, track concrete compression crush results, and budget margins."
      />

      {/* Tabs */}
      <div className="flex border-b border-border text-[9px] font-black uppercase tracking-wider gap-4 pb-2.5 select-none overflow-x-auto">
        {['REVENUE', 'PROFIT', 'PROJECTS', 'MATERIALS', 'LABOUR', 'CASH_FLOW'].map(tab => (
          <button 
            key={tab}
            onClick={() => setActiveTab(tab as any)}
            className={cn("pb-1.5 border-b-2 px-1 shrink-0", activeTab === tab ? 'border-primary text-primary' : 'border-transparent text-muted-foreground')}
          >
            {tab.replace('_', ' ')}
          </button>
        ))}
      </div>

      <div className="grid gap-6 md:grid-cols-3 text-xs">
        {/* Metric panel */}
        <div className="md:col-span-2 p-5 rounded-xl border border-border bg-card shadow-sm space-y-4">
          <h4 className="font-extrabold text-xs text-foreground uppercase tracking-wide border-b border-border pb-2.5 flex items-center gap-1.5">
            <Activity className="h-4.5 w-4.5 text-primary" /> {activeTab.replace('_', ' ')} Details
          </h4>

          {activeTab === 'REVENUE' && (
            <div className="space-y-3">
              <div className="flex justify-between items-center text-muted-foreground font-bold">
                <span>Monthly Contracted Billing Value:</span>
                <span className="text-foreground font-black">{formatCurrency(540000)}</span>
              </div>
              <div className="w-full bg-secondary h-2.5 rounded-full overflow-hidden">
                <div className="bg-primary h-full" style={{ width: '85%' }} />
              </div>
              <span className="text-[10px] text-muted-foreground block font-semibold">Revenue represents billings processed for the current month.</span>
            </div>
          )}

          {activeTab === 'PROFIT' && (
            <div className="space-y-3">
              <div className="flex justify-between items-center text-muted-foreground font-bold">
                <span>Calculated Net Margin yield:</span>
                <span className="text-emerald-500 font-black">28.7% ($155,000)</span>
              </div>
              <div className="w-full bg-secondary h-2.5 rounded-full overflow-hidden">
                <div className="bg-emerald-500 h-full" style={{ width: '28.7%' }} />
              </div>
              <span className="text-[10px] text-muted-foreground block font-semibold">Net yields reflect revenue minus approved expense audits.</span>
            </div>
          )}

          {activeTab === 'PROJECTS' && (
            <div className="space-y-3">
              <div className="flex justify-between items-center text-muted-foreground font-bold">
                <span>Active Metropolitan Tower Progress:</span>
                <span className="text-foreground font-black">74% Complete</span>
              </div>
              <div className="w-full bg-secondary h-2.5 rounded-full overflow-hidden">
                <div className="bg-primary h-full" style={{ width: '74%' }} />
              </div>
            </div>
          )}

          {activeTab === 'MATERIALS' && (
            <div className="space-y-3">
              <div className="flex justify-between items-center text-muted-foreground font-bold">
                <span>Steel Rebar Inventory Depletion rate:</span>
                <span className="text-foreground font-black">Safe (18 days remaining)</span>
              </div>
              <div className="w-full bg-secondary h-2.5 rounded-full overflow-hidden">
                <div className="bg-primary h-full" style={{ width: '68%' }} />
              </div>
            </div>
          )}

          {activeTab === 'LABOUR' && (
            <div className="space-y-3">
              <div className="flex justify-between items-center text-muted-foreground font-bold">
                <span>Subcontractor Average efficiency:</span>
                <span className="text-foreground font-black">88%</span>
              </div>
              <div className="w-full bg-secondary h-2.5 rounded-full overflow-hidden">
                <div className="bg-primary h-full" style={{ width: '88%' }} />
              </div>
            </div>
          )}

          {activeTab === 'CASH_FLOW' && (
            <div className="space-y-3">
              <div className="flex justify-between items-center text-muted-foreground font-bold">
                <span>Current cash reserves:</span>
                <span className="text-foreground font-black">{formatCurrency(850000)}</span>
              </div>
              <div className="w-full bg-secondary h-2.5 rounded-full overflow-hidden">
                <div className="bg-primary h-full" style={{ width: '92%' }} />
              </div>
            </div>
          )}
        </div>

        {/* Small insights box */}
        <div className="p-5 rounded-xl border border-border bg-card shadow-sm space-y-4">
          <h4 className="font-extrabold text-xs text-foreground uppercase tracking-wide border-b border-border pb-2.5 flex items-center gap-1.5">
            <Sparkles className="h-4.5 w-4.5 text-primary" /> Key Indicators
          </h4>
          <div className="space-y-3 text-muted-foreground text-left">
            <div className="flex items-center justify-between p-2 border border-border rounded bg-secondary/15">
              <span>PPE Safety Audit:</span>
              <span className="font-bold text-emerald-500">98% Passed</span>
            </div>
            <div className="flex items-center justify-between p-2 border border-border rounded bg-secondary/15">
              <span>Low Stock Alerts:</span>
              <span className="font-bold text-red-500">2 Flagged</span>
            </div>
            <div className="flex items-center justify-between p-2 border border-border rounded bg-secondary/15">
              <span>NCR Defect Resolving:</span>
              <span className="font-bold text-foreground">Avg 4h</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
