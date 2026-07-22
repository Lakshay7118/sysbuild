'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { cn, formatCurrency } from '@/lib/utils';
import { 
  TrendingUp, Users, DollarSign, Target, Briefcase, 
  Calendar, ArrowRight, ArrowUpRight, Search, CheckCircle2
} from 'lucide-react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, 
  ResponsiveContainer, BarChart, Bar, Legend 
} from 'recharts';

export default function CrmDashboardPage() {
  const [recentLeads] = useState([
    { id: '1', company: 'Apex Developments', owner: 'Alex Vance', value: 4500000, stage: 'PROPOSAL', date: '2026-07-16' },
    { id: '2', company: 'Vortex Cubes Co', owner: 'Robert Dow', value: 890000, stage: 'CONTACTED', date: '2026-07-15' },
    { id: '3', company: 'Sydney Metro Link', owner: 'Sarah Jenkins', value: 12000000, stage: 'NEGOTIATION', date: '2026-07-14' }
  ]);

  const [followups, setFollowups] = useState([
    { id: '1', client: 'Apex Developments', type: 'Call', time: 'Today, 2:00 PM', desc: 'Discuss quote markup feedback', done: false },
    { id: '2', client: 'Vortex Cubes Co', type: 'Email', time: 'Tomorrow, 10:00 AM', desc: 'Send final updated proposal draft', done: false }
  ]);

  const toggleDone = (id: string) => {
    setFollowups(prev => prev.map(f => f.id === id ? { ...f, done: !f.done } : f));
  };

  const salesData = [
    { name: 'Jan', Sales: 2400000 },
    { name: 'Feb', Sales: 3100000 },
    { name: 'Mar', Sales: 4200000 },
    { name: 'Apr', Sales: 3800000 },
    { name: 'May', Sales: 5100000 },
    { name: 'Jun', Sales: 6200000 }
  ];

  const pipelineData = [
    { name: 'Leads', value: 34000000 },
    { name: 'Opportunities', value: 21000000 },
    { name: 'Quotations', value: 14500000 },
    { name: 'Negotiation', value: 9200000 },
    { name: 'Won', value: 12000000 }
  ];

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="CRM Operations Dashboard"
        description="Consolidated sales pipelines, lead conversions, monthly goals, and upcoming follow-ups."
      />

      {/* KPI Cards */}
      <div className="grid gap-6 sm:grid-cols-4">
        <div className="p-5 rounded-xl border border-border bg-card shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Revenue Pipeline</span>
            <h3 className="text-lg font-black text-foreground">$14,500,000</h3>
            <span className="text-[9px] text-emerald-500 font-semibold block">+12.4% vs last Q</span>
          </div>
          <DollarSign className="h-8 w-8 text-primary/10" />
        </div>

        <div className="p-5 rounded-xl border border-border bg-card shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Lead Conversion</span>
            <h3 className="text-lg font-black text-foreground">28.4%</h3>
            <span className="text-[9px] text-muted-foreground block">avg 12 days velocity</span>
          </div>
          <Target className="h-8 w-8 text-primary/10" />
        </div>

        <div className="p-5 rounded-xl border border-border bg-card shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Deals Won (YTD)</span>
            <h3 className="text-lg font-black text-foreground">18 Projects</h3>
            <span className="text-[9px] text-emerald-500 font-semibold block">$24.8M value won</span>
          </div>
          <CheckCircle2 className="h-8 w-8 text-emerald-500/10" />
        </div>

        <div className="p-5 rounded-xl border border-border bg-card shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Active Follow-ups</span>
            <h3 className="text-lg font-black text-foreground">{followups.filter(f => !f.done).length} Tasks</h3>
            <span className="text-[9px] text-muted-foreground block">scheduled this week</span>
          </div>
          <Calendar className="h-8 w-8 text-primary/10" />
        </div>
      </div>

      {/* Analytics Charts */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Sales Chart */}
        <div className="p-5 rounded-xl border border-border bg-card shadow-sm flex flex-col">
          <h4 className="text-xs font-bold text-foreground mb-4 uppercase tracking-wide">Monthly Sales Performance</h4>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={salesData} margin={{ top: 10, right: 10, left: 10, bottom: 5 }}>
                <defs>
                  <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0F4C81" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#0F4C81" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                <XAxis dataKey="name" stroke="#94A3B8" fontSize={9} tickLine={false} />
                <YAxis stroke="#94A3B8" fontSize={9} tickLine={false} axisLine={false} tickFormatter={val => `$${val/1000000}M`} />
                <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px' }} formatter={val => [formatCurrency(Number(val)), 'Sales']} />
                <Area type="monotone" dataKey="Sales" stroke="#0F4C81" fillOpacity={1} fill="url(#colorSales)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Pipeline Chart */}
        <div className="p-5 rounded-xl border border-border bg-card shadow-sm flex flex-col">
          <h4 className="text-xs font-bold text-foreground mb-4 uppercase tracking-wide">Revenue Pipeline Breakdown</h4>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={pipelineData} margin={{ top: 10, right: 10, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                <XAxis dataKey="name" stroke="#94A3B8" fontSize={9} tickLine={false} />
                <YAxis stroke="#94A3B8" fontSize={9} tickLine={false} axisLine={false} tickFormatter={val => `$${val/1000000}M`} />
                <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px' }} formatter={val => [formatCurrency(Number(val)), 'Pipeline Value']} />
                <Bar dataKey="value" fill="#0F4C81" radius={[4, 4, 0, 0]} maxBarSize={45} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Lists Section */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Recent Leads */}
        <div className="p-5 rounded-xl border border-border bg-card shadow-sm">
          <h4 className="text-xs font-bold text-foreground mb-3 uppercase tracking-wide">Recent Inbound Leads</h4>
          <div className="divide-y divide-border">
            {recentLeads.map((l) => (
              <div key={l.id} className="py-3 flex items-center justify-between hover:bg-secondary/10 px-2 rounded transition-all">
                <div className="space-y-0.5">
                  <span className="font-bold text-foreground text-xs block">{l.company}</span>
                  <span className="text-[10px] text-muted-foreground block">Representative: {l.owner}</span>
                </div>
                <div className="text-right space-y-0.5">
                  <span className="font-bold text-foreground text-xs block">{formatCurrency(l.value)}</span>
                  <span className="text-[9px] font-black px-1.5 py-0.5 rounded border uppercase bg-primary/10 text-primary border-primary/20">{l.stage}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Follow-ups */}
        <div className="p-5 rounded-xl border border-border bg-card shadow-sm">
          <h4 className="text-xs font-bold text-foreground mb-3 uppercase tracking-wide">Upcoming Follow-ups</h4>
          <div className="divide-y divide-border">
            {followups.map((f) => (
              <div key={f.id} className="py-3 flex items-start justify-between hover:bg-secondary/10 px-2 rounded transition-all">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className={cn("text-[9px] font-black px-1.5 py-0.5 rounded uppercase border", f.type === 'Call' ? 'bg-amber-500/10 text-amber-600 border-amber-500/20':'bg-blue-500/10 text-blue-600 border-blue-500/20')}>{f.type}</span>
                    <span className="text-xs font-bold text-foreground">{f.client}</span>
                  </div>
                  <p className="text-[10px] text-muted-foreground leading-snug">{f.desc}</p>
                  <span className="text-[9px] text-muted-foreground block font-bold">{f.time}</span>
                </div>
                <button 
                  onClick={() => toggleDone(f.id)}
                  className={cn("px-2 py-1 text-[9px] font-bold rounded border transition-all", f.done ? "bg-emerald-500/15 text-emerald-600 border-emerald-500/20" : "bg-background hover:bg-secondary text-muted-foreground")}
                >
                  {f.done ? 'Completed' : 'Mark Done'}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
