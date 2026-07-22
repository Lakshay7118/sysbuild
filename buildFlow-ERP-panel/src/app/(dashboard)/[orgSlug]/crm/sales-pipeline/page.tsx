'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { 
  TrendingUp, Search, Filter, RefreshCw, BarChart3, Target, DollarSign
} from 'lucide-react';
import { 
  PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, 
  XAxis, YAxis, Tooltip, Legend, CartesianGrid 
} from 'recharts';

export default function SalesPipelinePage() {
  const [dateRange, setDateRange] = useState('Q2');

  const sourceData = [
    { name: 'Referral', value: 8 },
    { name: 'Web Portal', value: 14 },
    { name: 'Direct Ads', value: 7 },
    { name: 'Events', value: 5 }
  ];

  const stageData = [
    { name: 'Lead', Rate: 100 },
    { name: 'Opportunity', Rate: 72 },
    { name: 'Quotation', Rate: 56 },
    { name: 'Negotiation', Rate: 34 },
    { name: 'Won', Rate: 28 }
  ];

  const COLORS = ['#0F4C81', '#2FBF71', '#E5A93E', '#8B5CF6'];

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Sales Pipeline Funnel & Analytics"
        description="Audit funnel drop-off conversion rates, acquisition sources distribution, and pipeline health scores."
        actions={
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground font-semibold">Auditing period:</span>
            <select 
              value={dateRange} 
              onChange={e => setDateRange(e.target.value)}
              className="bg-card border border-border rounded px-2.5 py-1 text-xs focus:outline-none"
            >
              <option value="Q1">Q1 2026</option>
              <option value="Q2">Q2 2026</option>
              <option value="Q3">Q3 2026</option>
            </select>
          </div>
        }
      />

      {/* KPI Cards */}
      <div className="grid gap-6 sm:grid-cols-3">
        <div className="p-6 rounded-xl border border-border bg-card shadow-sm">
          <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Funnel Win Conversion</span>
          <h3 className="text-xl font-bold mt-2 text-primary">28.4%</h3>
          <span className="text-[9px] text-muted-foreground block mt-1">out of 34 total inbound leads</span>
        </div>

        <div className="p-6 rounded-xl border border-border bg-card shadow-sm">
          <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Pipeline Leakage Rate</span>
          <h3 className="text-xl font-bold mt-2 text-red-500">14.2%</h3>
          <span className="text-[9px] text-muted-foreground block mt-1">avg stalled days: 16 days</span>
        </div>

        <div className="p-6 rounded-xl border border-border bg-card shadow-sm">
          <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Top Channel Acquisition</span>
          <h3 className="text-xl font-bold mt-2 text-foreground">Web Portal (41%)</h3>
          <span className="text-[9px] text-muted-foreground block mt-1">14 leads sourced</span>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Funnel chart */}
        <div className="p-5 rounded-xl border border-border bg-card shadow-sm flex flex-col">
          <div className="flex items-center justify-between border-b border-border pb-3 mb-4">
            <div>
              <h4 className="text-xs font-bold text-foreground uppercase tracking-wide">Funnel Stage Conversion Rate (%)</h4>
              <p className="text-[9px] text-muted-foreground">Percentage of opportunities remaining at each stage</p>
            </div>
            <Target className="h-4.5 w-4.5 text-muted-foreground" />
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stageData} layout="vertical" margin={{ top: 10, right: 10, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" horizontal={false} />
                <XAxis type="number" domain={[0, 100]} stroke="#94A3B8" fontSize={9} tickLine={false} />
                <YAxis type="category" dataKey="name" stroke="#94A3B8" fontSize={9} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px' }} formatter={val => [`${val}%`, 'Conversion Rate']} />
                <Bar dataKey="Rate" fill="#0F4C81" radius={[0, 4, 4, 0]} maxBarSize={30} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Lead Sourced donut */}
        <div className="p-5 rounded-xl border border-border bg-card shadow-sm flex flex-col">
          <div className="flex items-center justify-between border-b border-border pb-3 mb-4">
            <div>
              <h4 className="text-xs font-bold text-foreground uppercase tracking-wide">Deal Sourcing Channels</h4>
              <p className="text-[9px] text-muted-foreground">Lead distribution by customer acquisition sources</p>
            </div>
            <BarChart3 className="h-4.5 w-4.5 text-muted-foreground" />
          </div>

          <div className="h-64 w-full relative flex items-center justify-center">
            <ResponsiveContainer width="100%" height="80%">
              <PieChart>
                <Pie
                  data={sourceData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {sourceData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }} />
              </PieChart>
            </ResponsiveContainer>

            <div className="absolute bottom-0 flex flex-wrap justify-center gap-3 w-full text-[9px] font-bold text-muted-foreground">
              {sourceData.map((d, index) => (
                <div key={d.name} className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                  <span>{d.name} ({d.value})</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
