'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { 
  Building, User, Mail, Phone, MapPin, Briefcase, FileText, CheckCircle2,
  AlertCircle, DollarSign, Upload, Inbox, Clock, ChevronRight, BarChart3, Wrench, ShieldCheck, Camera, HelpCircle, Plus
} from 'lucide-react';
import { cn } from '@/lib/utils';

export default function ProjectDashboardPage() {
  const params = useParams();
  const orgSlug = (params.orgSlug as string) || 'buildco';
  const [activeTab, setActiveTab] = useState<'overview' | 'planning' | 'boq' | 'resources' | 'documents' | 'finance' | 'photos' | 'timeline' | 'issues' | 'ai'>('overview');

  const [project] = useState({
    name: 'Metropolitan Square Tower',
    code: 'MST-2026',
    progress: 72,
    budget: 12000000,
    spent: 8540000,
    teamSize: 38,
    risk: 'MEDIUM',
    manager: 'Sarah Connor',
    site: 'Block C, Sector 12, Skyline City'
  });

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Project Management Workspace"
        description="Comprehensive workspace overview, budget spend velocity, resources crews, and scheduling timeline."
      />

      {/* Main KPI Status board */}
      <div className="p-5 rounded-xl border border-border bg-card shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-primary/10 border border-primary/20 text-primary uppercase">{project.code}</span>
            <h3 className="font-extrabold text-sm text-foreground">{project.name}</h3>
          </div>
          <span className="text-[10px] text-muted-foreground block font-semibold flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5" /> {project.site}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
          <div className="p-3 rounded-lg border border-border bg-secondary/10">
            <span className="text-[9px] font-bold text-muted-foreground uppercase">Overall Progress</span>
            <div className="flex items-center gap-1.5 mt-1">
              <span className="font-black text-foreground">{project.progress}%</span>
              <div className="w-16 bg-secondary h-1.5 rounded-full overflow-hidden">
                <div className="bg-primary h-full" style={{ width: `${project.progress}%` }} />
              </div>
            </div>
          </div>
          <div className="p-3 rounded-lg border border-border bg-secondary/10">
            <span className="text-[9px] font-bold text-muted-foreground uppercase">Budget Allocated</span>
            <span className="font-black text-foreground block mt-1">{formatCurrency(project.budget)}</span>
          </div>
          <div className="p-3 rounded-lg border border-border bg-secondary/10">
            <span className="text-[9px] font-bold text-muted-foreground uppercase">Crews Size</span>
            <span className="font-black text-foreground block mt-1">{project.teamSize} Workers</span>
          </div>
          <div className="p-3 rounded-lg border border-border bg-secondary/10">
            <span className="text-[9px] font-bold text-muted-foreground uppercase">Risk Rating</span>
            <span className={cn(
              "font-black block mt-1 text-[10px] uppercase",
              project.risk === 'HIGH' ? 'text-red-500':'text-amber-500'
            )}>{project.risk} RISK</span>
          </div>
        </div>
      </div>

      {/* Tabs list */}
      <div className="flex border-b border-border text-[9px] font-black uppercase tracking-wider gap-4 pb-2 select-none overflow-x-auto">
        {(['overview', 'planning', 'boq', 'resources', 'documents', 'finance', 'photos', 'timeline', 'issues', 'ai'] as const).map(tab => (
          <button 
            key={tab} 
            onClick={() => setActiveTab(tab)}
            className={cn("pb-1.5 border-b-2 px-0.5", activeTab === tab ? 'border-primary text-primary' : 'border-transparent text-muted-foreground')}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Tab Vewports */}
      <div className="p-5 border border-border rounded-xl bg-card shadow-sm text-xs min-h-[250px] text-left">
        {activeTab === 'overview' && (
          <div className="space-y-4">
            <h4 className="text-xs font-bold text-foreground uppercase border-b border-border pb-2">General Overview</h4>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="text-[9px] font-bold text-muted-foreground uppercase">Project Manager</span>
                <span className="font-bold text-foreground block mt-0.5">{project.manager}</span>
              </div>
              <div>
                <span className="text-[9px] font-bold text-muted-foreground uppercase">Site Coordinates</span>
                <span className="font-bold text-foreground block mt-0.5">{project.site}</span>
              </div>
              <div>
                <span className="text-[9px] font-bold text-muted-foreground uppercase">Total Work scope value</span>
                <span className="font-bold text-foreground block mt-0.5">{formatCurrency(project.budget)}</span>
              </div>
              <div>
                <span className="text-[9px] font-bold text-muted-foreground uppercase">Approved Spent To Date</span>
                <span className="font-bold text-foreground block mt-0.5 text-emerald-500">{formatCurrency(project.spent)}</span>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'planning' && (
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-foreground uppercase border-b border-border pb-2">Active Milestones Summary</h4>
            <div className="space-y-2">
              <div className="p-3 border border-border rounded-lg flex items-center justify-between">
                <span>Excavation and Piling</span>
                <span className="font-bold text-emerald-500">100% Completed</span>
              </div>
              <div className="p-3 border border-border rounded-lg flex items-center justify-between">
                <span>Foundation Concrete Pouring</span>
                <span className="font-bold text-emerald-500">100% Completed</span>
              </div>
              <div className="p-3 border border-border rounded-lg flex items-center justify-between">
                <span>Core Structural Pillars</span>
                <span className="font-bold text-primary">In Progress (42%)</span>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'boq' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-border pb-2">
              <h4 className="text-xs font-bold text-foreground uppercase">Material BOQ Allocations</h4>
              <Link
                href={`/${orgSlug}/boq`}
                className="flex items-center gap-1.5 px-3 py-1 text-xs font-bold rounded-lg bg-primary text-primary-foreground hover:bg-primary/95 transition-all shadow-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add BOQ Item</span>
              </Link>
            </div>
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-border/80 text-muted-foreground font-semibold">
                  <th>Item Code</th>
                  <th>Quantity</th>
                  <th>Rate</th>
                  <th className="text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="py-2 font-bold text-foreground">Portland Cement (Bags)</td>
                  <td className="py-2 text-muted-foreground">12,000</td>
                  <td className="py-2 text-muted-foreground">$15.00</td>
                  <td className="py-2 text-right font-bold text-foreground">$180,000.00</td>
                </tr>
                <tr>
                  <td className="py-2 font-bold text-foreground">Structural Rebar (Tons)</td>
                  <td className="py-2 text-muted-foreground">450</td>
                  <td className="py-2 text-muted-foreground">$1,200.00</td>
                  <td className="py-2 text-right font-bold text-foreground">$540,000.00</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'resources' && (
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-foreground uppercase border-b border-border pb-2">Allocated Resources</h4>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 border border-border rounded-lg flex justify-between items-center">
                <span>Excavator Excav-300</span>
                <span className="text-[10px] font-bold text-emerald-500 border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 rounded uppercase">Active</span>
              </div>
              <div className="p-3 border border-border rounded-lg flex justify-between items-center">
                <span>Tower Crane Crane-09</span>
                <span className="text-[10px] font-bold text-emerald-500 border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 rounded uppercase">Active</span>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'documents' && (
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-foreground uppercase border-b border-border pb-2">Active Blueprints & Drawings</h4>
            <div className="p-3 border border-border rounded-lg flex items-center justify-between">
              <span className="flex items-center gap-1.5"><FileText className="h-4 w-4" /> Foundation_Steel_V2.pdf</span>
              <span className="text-[9px] font-bold text-muted-foreground">Signed Blueprint</span>
            </div>
          </div>
        )}

        {activeTab === 'finance' && (
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-foreground uppercase border-b border-border pb-2">Project Burn Rate</h4>
            <div className="flex justify-between p-3 border border-border rounded-lg">
              <span>Remaining Contingency Fund:</span>
              <span className="font-bold">$3,460,000.00</span>
            </div>
          </div>
        )}

        {activeTab === 'photos' && (
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-foreground uppercase border-b border-border pb-2">Recent Site Uploads</h4>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="aspect-square bg-secondary/35 rounded-lg border border-border flex flex-col items-center justify-center">
                <Camera className="h-5 w-5 text-muted-foreground mb-1" />
                <span className="text-[9px] text-muted-foreground">Foundation concrete</span>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'timeline' && (
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-foreground uppercase border-b border-border pb-2">Delay Warnings</h4>
            <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-600 rounded-lg flex items-center gap-2">
              <AlertCircle className="h-4.5 w-4.5 shrink-0" />
              <span>Steel rebar supply delays pushed concrete slab core back 5 days.</span>
            </div>
          </div>
        )}

        {activeTab === 'issues' && (
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-foreground uppercase border-b border-border pb-2">Active Site Log Issues</h4>
            <div className="p-3 bg-amber-500/10 border border-amber-500/20 text-amber-600 rounded-lg flex items-center justify-between">
              <span>Water-logging requires immediate pump operation.</span>
              <span className="text-[9px] font-black uppercase">Critical</span>
            </div>
          </div>
        )}

        {activeTab === 'ai' && (
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-foreground uppercase border-b border-border pb-2">AI Copilot Analysis</h4>
            <div className="p-3 bg-primary/10 border border-primary/20 text-primary rounded-lg flex items-start gap-2">
              <HelpCircle className="h-4.5 w-4.5 shrink-0 mt-0.5" />
              <p className="leading-relaxed">Based on current spend velocity of $200k/week, the contingency reserves are projected to last until Q4 2026. Suggest audit margins on concrete suppliers.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
