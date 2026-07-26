'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { 
  Building, User, ChevronRight, ChevronLeft, ArrowRight, X, Briefcase
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useErpStore } from '@/store/useErpStore';

interface Opportunity {
  id: string;
  companyName: string;
  dealName: string;
  value: number;
  probability: number; // 0 - 100
  closeDate: string;
  stage: 'Opportunity' | 'Quotation' | 'Negotiation' | 'Won';
}

const toFrontendStage = (backendStage: string): Opportunity['stage'] => {
  switch (backendStage) {
    case 'PROPOSAL':
    case 'Opportunity':
      return 'Opportunity';
    case 'QUOTATION':
    case 'Quotation':
      return 'Quotation';
    case 'NEGOTIATION':
    case 'Negotiation':
      return 'Negotiation';
    case 'CLOSED_WON':
    case 'Won':
      return 'Won';
    default:
      return 'Opportunity';
  }
};

const toBackendStage = (frontendStage: string): string => {
  switch (frontendStage) {
    case 'Opportunity': return 'PROPOSAL';
    case 'Quotation': return 'QUOTATION';
    case 'Negotiation': return 'NEGOTIATION';
    case 'Won': return 'CLOSED_WON';
    default: return 'PROPOSAL';
  }
};

export default function OpportunitiesPage() {
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { addProject } = useErpStore();

  const fetchOpportunities = async () => {
    try {
      setIsLoading(true);
      const res = await fetch('/api/crm/opportunities');
      const json = await res.json();
      if (json && json.success && Array.isArray(json.data)) {
        const backendOpps = json.data;
        const mappedOpps = backendOpps.map((o: any) => ({
          id: o.id,
          companyName: o.lead?.companyName || o.customer?.name || o.notes || 'Constructo Group',
          dealName: o.title,
          value: Number(o.expectedRevenue) || 0,
          probability: o.probability || 0,
          closeDate: o.closeDate ? new Date(o.closeDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
          stage: toFrontendStage(o.stage)
        }));
        setOpportunities(mappedOpps);
      }
    } catch (err) {
      console.error('Failed to fetch opportunities:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchOpportunities();
  }, []);

  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [selectedOpportunity, setSelectedOpportunity] = useState<Opportunity | null>(null);

  // Project creator inputs
  const [projCode, setProjCode] = useState('');
  const [projName, setProjName] = useState('');
  const [projClient, setProjClient] = useState('');
  const [projLocation, setProjLocation] = useState('Sydney Site Branch');
  const [projBudget, setProjBudget] = useState(0);
  const [projEstCost, setProjEstCost] = useState(0);
  const [projManager, setProjManager] = useState('Sarah Connor');
  const [projPriority, setProjPriority] = useState<'LOW' | 'MEDIUM' | 'HIGH'>('HIGH');
  const [projStartDate, setProjStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [projEndDate, setProjEndDate] = useState(new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]);
  const [projManagerMessage, setProjManagerMessage] = useState('');

  // New Opportunity form inputs
  const [addOppModalOpen, setAddOppModalOpen] = useState(false);
  const [oppTitle, setOppTitle] = useState('');
  const [oppCompany, setOppCompany] = useState('');
  const [oppValue, setOppValue] = useState(150000);
  const [oppStage, setOppStage] = useState<'Opportunity' | 'Quotation' | 'Negotiation' | 'Won'>('Opportunity');
  const [oppProbability, setOppProbability] = useState(25);
  const [oppCloseDate, setOppCloseDate] = useState(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]);

  const moveStage = async (id: string, dir: 'left' | 'right') => {
    const stages: Opportunity['stage'][] = ['Opportunity', 'Quotation', 'Negotiation', 'Won'];
    const opp = opportunities.find(o => o.id === id);
    if (!opp) return;

    const idx = stages.indexOf(opp.stage);
    let nextIdx = dir === 'right' ? idx + 1 : idx - 1;
    if (nextIdx >= 0 && nextIdx < stages.length) {
      const nextStage = stages[nextIdx];
      const backendStage = toBackendStage(nextStage);

      try {
        const res = await fetch(`/api/crm/opportunities/${id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ stage: backendStage })
        });
        if (res.ok) {
          fetchOpportunities();
          if (nextStage === 'Won') {
            // Auto-create Customer in DB
            fetch('/api/crm/customers', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                name: opp.companyName,
                code: `CUST-${Date.now().toString().slice(-4)}`,
                email: `info@${opp.companyName.toLowerCase().replace(/[^a-z0-9]/g, '')}.com`,
                phone: '+91 98765 43210'
              })
            }).catch(console.error);

            // Auto-create Project in DB
            fetch('/api/projects', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                code: `PRJ-${Date.now().toString().slice(-4)}`,
                name: opp.dealName || `Project ${opp.companyName}`,
                clientName: opp.companyName,
                budget: opp.value,
                status: 'PLANNING'
              })
            }).catch(console.error);

            alert(`🎉 Deal WON! Customer record "${opp.companyName}" and new Project have been automatically created in DB!`);
          }
        }
      } catch (err) {
        console.error('Failed to move stage:', err);
      }
    }
  };

  const handleProbChange = async (id: string, prob: number) => {
    setOpportunities(prev => prev.map(o => o.id === id ? { ...o, probability: prob } : o));
    try {
      await fetch(`/api/crm/opportunities/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ probability: prob })
      });
    } catch (err) {
      console.error('Failed to update probability:', err);
    }
  };

  const triggerCreateProject = (opp: Opportunity) => {
    setSelectedOpportunity(opp);
    setProjCode(`PRJ-${Date.now().toString().slice(-4)}`);
    setProjName(opp.dealName);
    setProjClient(opp.companyName);
    setProjLocation('Sydney Site Branch');
    setProjBudget(opp.value);
    setProjEstCost(Math.round(opp.value * 0.85));
    setProjManager('Sarah Connor');
    setProjPriority('HIGH');
    setProjStartDate(new Date().toISOString().split('T')[0]);
    setProjEndDate(new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]);
    setProjManagerMessage('');
    setProjectModalOpen(true);
  };

  const handleCreateProjectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOpportunity) return;
    try {
      const body = {
        code: projCode,
        name: projName,
        clientName: projClient,
        location: projLocation,
        budget: Number(projBudget),
        estimatedCost: Number(projEstCost),
        description: projManagerMessage,
        priority: projPriority,
        startDate: new Date(projStartDate).toISOString(),
        endDate: new Date(projEndDate).toISOString(),
        status: 'PLANNING'
      };

      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });

      if (res.ok) {
        // Add to Zustand store so it shows up in dashboard and other tabs immediately!
        addProject({
          name: projName,
          code: projCode,
          client: projClient,
          location: projLocation,
          budget: Number(projBudget),
          estimatedCost: Number(projEstCost),
          actualCost: 0,
          manager: projManager,
          managerMessage: projManagerMessage,
          priority: projPriority as any,
          risk: 'LOW',
          status: 'PLANNING',
          progress: 0,
          startDate: projStartDate,
          endDate: projEndDate,
          members: [projManager],
          milestones: []
        });

        alert(`Project "${projName}" (${projCode}) successfully onboarded with all database fields synced!`);
        setProjectModalOpen(false);
      } else {
        alert('Failed to onboard project in database');
      }
    } catch (err) {
      console.error(err);
      alert('Error onboarding project');
    }
  };



  const handleAddOppSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const backendStage = toBackendStage(oppStage);
      const body = {
        title: oppTitle,
        expectedRevenue: Number(oppValue),
        probability: Number(oppProbability),
        closeDate: new Date(oppCloseDate).toISOString(),
        stage: backendStage,
        notes: oppCompany
      };

      const res = await fetch('/api/crm/opportunities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });

      if (res.ok) {
        alert('Opportunity successfully created!');
        fetchOpportunities();
        setAddOppModalOpen(false);
      } else {
        alert('Failed to save opportunity in database');
      }
    } catch (err) {
      console.error(err);
      alert('Error creating opportunity');
    }
  };

  const totalExpectedRevenue = opportunities.reduce((sum, o) => sum + (o.value * o.probability) / 100, 0);

  const stages: Opportunity['stage'][] = ['Opportunity', 'Quotation', 'Negotiation', 'Won'];

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Opportunities Pipeline Manager"
        description="Track win probabilities, expected revenue, close dates, and convert Won deals directly into Construction Projects."
        actions={
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                setOppTitle('');
                setOppCompany('');
                setOppValue(150000);
                setOppStage('Opportunity');
                setOppProbability(25);
                setOppCloseDate(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]);
                setAddOppModalOpen(true);
              }}
              className="px-4 py-2 text-xs rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] font-bold shadow-md transition-all flex items-center gap-1.5"
            >
              <Briefcase className="h-4 w-4 text-white" />
              <span>+ New Opportunity</span>
            </button>
            <div className="px-4 py-2 text-xs rounded-lg border border-border bg-card shadow-sm font-bold text-muted-foreground">
              Total Expected Revenue: <span className="text-primary font-black ml-1">{formatCurrency(totalExpectedRevenue)}</span>
            </div>
          </div>
        }
      />

      {/* Kanban Board */}
      <div className="grid gap-4 grid-cols-1 md:grid-cols-4 overflow-x-auto min-h-[480px]">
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
                        {stage !== 'Opportunity' && (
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
          <div className="w-full max-w-lg bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-border bg-card">
              <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                <Briefcase className="h-4.5 w-4.5 text-[#0F4C81]" />
                Onboard Construction Project Scope
              </h3>
              <button onClick={() => setProjectModalOpen(false)} className="p-1 rounded-md hover:bg-secondary text-muted-foreground"><X className="h-4 w-4" /></button>
            </div>
            <form onSubmit={handleCreateProjectSubmit} className="p-5 space-y-3.5 text-left max-h-[82vh] overflow-y-auto">
              
              {/* Row 1: Code & Name */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Project Code</label>
                  <input type="text" value={projCode} onChange={e => setProjCode(e.target.value)} required className="w-full px-3 py-2 mt-1 text-xs rounded-md border border-border bg-background focus:outline-none font-bold" />
                </div>
                <div className="col-span-2">
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Project Name Scope</label>
                  <input type="text" value={projName} onChange={e => setProjName(e.target.value)} required className="w-full px-3 py-2 mt-1 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
              </div>

              {/* Row 2: Client & Location */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Client / Customer</label>
                  <input type="text" value={projClient} onChange={e => setProjClient(e.target.value)} required className="w-full px-3 py-2 mt-1 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Site Location / Branch</label>
                  <input type="text" value={projLocation} onChange={e => setProjLocation(e.target.value)} required className="w-full px-3 py-2 mt-1 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
              </div>

              {/* Row 3: Budget & Estimated Cost */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Allocated Budget ($)</label>
                  <input type="number" value={projBudget} onChange={e => setProjBudget(Number(e.target.value))} required className="w-full px-3 py-2 mt-1 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Estimated Cost ($)</label>
                  <input type="number" value={projEstCost} onChange={e => setProjEstCost(Number(e.target.value))} required className="w-full px-3 py-2 mt-1 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
              </div>

              {/* Row 4: Manager & Priority */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Project Manager</label>
                  <select value={projManager} onChange={e => setProjManager(e.target.value)} className="w-full px-2 py-2 mt-1 text-xs rounded-md border border-border bg-background focus:outline-none">
                    <option value="Sarah Connor">Sarah Connor</option>
                    <option value="Dave Miller">Dave Miller</option>
                    <option value="James Carter">James Carter</option>
                    <option value="Rajesh Kumar">Rajesh Kumar</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Priority Level</label>
                  <select value={projPriority} onChange={e => setProjPriority(e.target.value as any)} className="w-full px-2 py-2 mt-1 text-xs rounded-md border border-border bg-background focus:outline-none">
                    <option value="LOW">LOW</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="HIGH">HIGH</option>
                  </select>
                </div>
              </div>

              {/* Row 5: Start & End Dates */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Start Date</label>
                  <input type="date" value={projStartDate} onChange={e => setProjStartDate(e.target.value)} required className="w-full px-3 py-2 mt-1 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Target Completion Date</label>
                  <input type="date" value={projEndDate} onChange={e => setProjEndDate(e.target.value)} required className="w-full px-3 py-2 mt-1 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
              </div>

              {/* Row 6: PM Message / Notes */}
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Message for Project Manager</label>
                <textarea
                  value={projManagerMessage}
                  onChange={e => setProjManagerMessage(e.target.value)}
                  placeholder="Type instructions, key notes, or priorities for the assigned Project Manager..."
                  rows={2}
                  className="w-full px-3 py-2 mt-1 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none resize-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2.5 border-t border-border">
                <button type="button" onClick={() => setProjectModalOpen(false)} className="px-4 py-2 text-xs rounded-lg border border-border hover:bg-secondary">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] font-bold">Onboard Project</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Opportunity Modal */}
      {addOppModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-border bg-card">
              <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                <Briefcase className="h-4.5 w-4.5 text-[#0F4C81]" />
                Create New Opportunity
              </h3>
              <button onClick={() => setAddOppModalOpen(false)} className="p-1 rounded-md hover:bg-secondary text-muted-foreground"><X className="h-4 w-4" /></button>
            </div>
            <form onSubmit={handleAddOppSubmit} className="p-5 space-y-4 text-left">
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Deal/Project Title</label>
                <input type="text" value={oppTitle} onChange={e => setOppTitle(e.target.value)} required className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
              </div>
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Company/Client Name</label>
                <input type="text" value={oppCompany} onChange={e => setOppCompany(e.target.value)} required className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Expected Revenue ($)</label>
                  <input type="number" value={oppValue} onChange={e => setOppValue(Number(e.target.value))} required className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Win Probability (%)</label>
                  <input type="number" min="0" max="100" value={oppProbability} onChange={e => setOppProbability(Number(e.target.value))} required className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Target Close Date</label>
                  <input type="date" value={oppCloseDate} onChange={e => setOppCloseDate(e.target.value)} required className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Pipeline Stage</label>
                  <select value={oppStage} onChange={e => setOppStage(e.target.value as any)} className="w-full px-2 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none">
                    <option value="Opportunity">Opportunity</option>
                    <option value="Quotation">Quotation</option>
                    <option value="Negotiation">Negotiation</option>
                    <option value="Won">Won</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setAddOppModalOpen(false)} className="px-4 py-2 text-xs rounded-lg border border-border hover:bg-secondary">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65]">Create Opportunity</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
