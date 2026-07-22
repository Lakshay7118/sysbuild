'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { 
  Building, User, ChevronRight, ChevronLeft, ArrowRight, X, Briefcase
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface Opportunity {
  id: string;
  companyName: string;
  dealName: string;
  value: number;
  probability: number; // 0 - 100
  closeDate: string;
  stage: 'Lead' | 'Opportunity' | 'Quotation' | 'Negotiation' | 'Won';
}

export default function OpportunitiesPage() {
  const [opportunities, setOpportunities] = useState<Opportunity[]>([
    { id: '1', companyName: 'Apex Developments', dealName: 'Sydney Tower Extension', value: 4500000, probability: 75, closeDate: '2026-09-30', stage: 'Quotation' },
    { id: '2', companyName: 'Vortex Cubes Co', dealName: 'Office Grid Materials', value: 890000, probability: 40, closeDate: '2026-08-15', stage: 'Opportunity' },
    { id: '3', companyName: 'Sydney Metro Link', dealName: 'Platform Substructure', value: 12000000, probability: 85, closeDate: '2026-10-01', stage: 'Negotiation' },
    { id: '4', companyName: 'Horizon Homes', dealName: 'Villas Stage 2 Footings', value: 3200000, probability: 90, closeDate: '2026-07-25', stage: 'Won' }
  ]);

  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [selectedOpportunity, setSelectedOpportunity] = useState<Opportunity | null>(null);

  // Project creator mock inputs
  const [projName, setProjName] = useState('');
  const [projManager, setProjManager] = useState('Sarah Connor');
  const [projBudget, setProjBudget] = useState(0);

  const moveStage = (id: string, dir: 'left' | 'right') => {
    const stages: Opportunity['stage'][] = ['Lead', 'Opportunity', 'Quotation', 'Negotiation', 'Won'];
    setOpportunities(prev => prev.map(o => {
      if (o.id === id) {
        const idx = stages.indexOf(o.stage);
        let nextIdx = dir === 'right' ? idx + 1 : idx - 1;
        if (nextIdx >= 0 && nextIdx < stages.length) {
          return { ...o, stage: stages[nextIdx] };
        }
      }
      return o;
    }));
  };

  const handleProbChange = (id: string, prob: number) => {
    setOpportunities(prev => prev.map(o => o.id === id ? { ...o, probability: prob } : o));
  };

  const triggerCreateProject = (opp: Opportunity) => {
    setSelectedOpportunity(opp);
    setProjName(opp.dealName);
    setProjBudget(opp.value);
    setProjectModalOpen(true);
  };

  const handleCreateProjectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    alert(`Project "${projName}" created successfully under dynamic ERP workspace!`);
    setProjectModalOpen(false);
  };

  const totalExpectedRevenue = opportunities.reduce((sum, o) => sum + (o.value * o.probability) / 100, 0);

  const stages: Opportunity['stage'][] = ['Lead', 'Opportunity', 'Quotation', 'Negotiation', 'Won'];

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Opportunities Pipeline Manager"
        description="Track win probabilities, expected revenue, close dates, and convert Won deals directly into Construction Projects."
        actions={
          <div className="px-4 py-2 text-xs rounded-lg border border-border bg-card shadow-sm font-bold text-muted-foreground">
            Total Expected Revenue: <span className="text-primary font-black ml-1">{formatCurrency(totalExpectedRevenue)}</span>
          </div>
        }
      />

      {/* Kanban Board */}
      <div className="grid gap-4 grid-cols-1 md:grid-cols-5 overflow-x-auto min-h-[480px]">
        {stages.map((stage) => {
          const list = opportunities.filter(o => o.stage === stage);
          const stageSum = list.reduce((acc, o) => acc + o.value, 0);
          const stageExpected = list.reduce((acc, o) => acc + (o.value * o.probability) / 100, 0);

          return (
            <div key={stage} className="p-3.5 rounded-xl border border-border bg-card/65 flex flex-col min-w-[200px] shadow-sm">
              
              {/* Column Header */}
              <div className="border-b border-border pb-2.5 mb-3 flex items-start justify-between">
                <div>
                  <h4 className="text-xs font-black text-foreground uppercase tracking-wider">{stage}</h4>
                  <span className="text-[9px] text-muted-foreground block font-semibold mt-0.5">Val: {formatCurrency(stageSum)}</span>
                  <span className="text-[8px] text-emerald-500 font-semibold block">Exp: {formatCurrency(stageExpected)}</span>
                </div>
                <span className="text-[10px] font-black px-1.5 py-0.5 rounded-full bg-secondary border border-border text-muted-foreground">{list.length}</span>
              </div>

              {/* Cards Loop */}
              <div className="flex-1 space-y-3 overflow-y-auto max-h-[500px]">
                {list.map((opp) => (
                  <div key={opp.id} className="p-3 rounded-lg border border-border bg-card hover:border-primary/20 shadow-sm relative group hover:shadow transition-all space-y-2">
                    <div>
                      <h5 className="font-extrabold text-foreground truncate text-xs" title={opp.dealName}>{opp.dealName}</h5>
                      <span className="text-[9px] text-muted-foreground block font-semibold mt-0.5">{opp.companyName}</span>
                    </div>

                    <div className="text-[10px] space-y-1 text-muted-foreground">
                      <div className="flex justify-between">
                        <span>Expected Revenue:</span>
                        <span className="font-bold text-foreground">{formatCurrency((opp.value * opp.probability) / 100)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Close Target:</span>
                        <span className="font-bold text-foreground">{opp.closeDate}</span>
                      </div>
                    </div>

                    {/* Probability slide controller */}
                    <div className="space-y-1 pt-1.5 border-t border-border/80">
                      <div className="flex justify-between text-[9px] font-semibold text-muted-foreground">
                        <span>Win Probability:</span>
                        <span className="text-primary font-bold">{opp.probability}%</span>
                      </div>
                      <input 
                        type="range" 
                        min="0" 
                        max="100" 
                        value={opp.probability} 
                        onChange={e => handleProbChange(opp.id, Number(e.target.value))}
                        className="w-full h-1 bg-secondary rounded-lg appearance-none cursor-pointer accent-[#0F4C81]"
                      />
                    </div>

                    {/* Controls & Projects builder */}
                    <div className="pt-2 border-t border-border/80 flex items-center justify-between">
                      <div className="flex gap-1">
                        {stage !== 'Lead' && (
                          <button onClick={() => moveStage(opp.id, 'left')} className="p-1 hover:bg-secondary border border-border rounded text-muted-foreground" title="Move Left">
                            <ChevronLeft className="h-3 w-3" />
                          </button>
                        )}
                        {stage !== 'Won' && (
                          <button onClick={() => moveStage(opp.id, 'right')} className="p-1 hover:bg-secondary border border-border rounded text-muted-foreground" title="Move Right">
                            <ChevronRight className="h-3 w-3" />
                          </button>
                        )}
                      </div>

                      {stage === 'Won' && (
                        <button 
                          onClick={() => triggerCreateProject(opp)}
                          className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/15 border border-emerald-500/20 text-[9px] font-bold transition-all"
                        >
                          Create Project
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

            </div>
          );
        })}
      </div>

      {/* Project Creator Modal */}
      {projectModalOpen && selectedOpportunity && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-border bg-card">
              <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                <Briefcase className="h-4.5 w-4.5 text-[#0F4C81]" />
                Onboard Project Work-Scope
              </h3>
              <button onClick={() => setProjectModalOpen(false)} className="p-1 rounded-md hover:bg-secondary text-muted-foreground"><X className="h-4 w-4" /></button>
            </div>
            <form onSubmit={handleCreateProjectSubmit} className="p-5 space-y-4 text-left">
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Project Name Scope</label>
                <input type="text" value={projName} onChange={e => setProjName(e.target.value)} required className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Allocated Budget ($)</label>
                  <input type="number" value={projBudget} onChange={e => setProjBudget(Number(e.target.value))} required className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Project Manager</label>
                  <select value={projManager} onChange={e => setProjManager(e.target.value)} className="w-full px-2 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none">
                    <option value="Sarah Connor">Sarah Connor</option>
                    <option value="Dave Miller">Dave Miller</option>
                    <option value="James Carter">James Carter</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setProjectModalOpen(false)} className="px-4 py-2 text-xs rounded-lg border border-border hover:bg-secondary">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65]">Create Project</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
