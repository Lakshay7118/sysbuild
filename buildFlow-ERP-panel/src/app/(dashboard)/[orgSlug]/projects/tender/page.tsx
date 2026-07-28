'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { 
  FileText, Calendar, DollarSign, Download, Eye, ShieldCheck, CheckCircle2, Plus, Building, Star, Trophy, X, ChevronRight
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface BidOption {
  vendorId: string;
  vendorName: string;
  bidRate: number;
  completionDays: number;
  qualityRating: number;
  status: 'PENDING' | 'AWARDED' | 'REJECTED';
}

interface TenderScope {
  id: string;
  reference: string;
  title: string;
  boqCategory: string;
  closingDate: string;
  estimatedBudget: number;
  status: 'OPEN' | 'EVALUATING' | 'AWARDED';
  bids: BidOption[];
}

interface ProjectOption {
  id: string;
  name: string;
  code?: string;
}

export default function TenderPage() {
  const [projectsList, setProjectsList] = useState<ProjectOption[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');

  useEffect(() => {
    const stored = localStorage.getItem('buildflow_all_projects');
    let list: ProjectOption[] = [];
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        list = parsed.map((p: any) => ({
          id: p.id,
          name: p.name,
          code: p.code || p.id
        }));
      } catch {}
    }
    if (list.length === 0) {
      list = [
        { id: 'proj-1', name: 'Metro Tower Construction', code: 'PRJ-801' },
        { id: 'proj-2', name: 'Skyline Commercial Hub', code: 'PRJ-802' },
        { id: 'proj-3', name: 'Riverside Residency — Tower A', code: 'PRJ-803' }
      ];
    }
    setProjectsList(list);

    const activeId = localStorage.getItem('buildflow_selected_project_id') || list[0]?.id || '';
    setSelectedProjectId(activeId);
  }, []);

  const handleSelectProject = (id: string) => {
    setSelectedProjectId(id);
    localStorage.setItem('buildflow_selected_project_id', id);
  };

  const [tenders, setTenders] = useState<TenderScope[]>([
    {
      id: 'tnd_1',
      reference: 'TND-2026-STEEL-01',
      title: 'Structural Steel Rebar & Column Framing Scope',
      boqCategory: 'Structural Steel',
      closingDate: '2026-08-05',
      estimatedBudget: 120000,
      status: 'EVALUATING',
      bids: [
        { vendorId: 'v1', vendorName: 'Sydney Steel Supplies', bidRate: 102000, completionDays: 14, qualityRating: 4.8, status: 'PENDING' },
        { vendorId: 'v2', vendorName: 'Vanguard Metal Works', bidRate: 115000, completionDays: 10, qualityRating: 4.2, status: 'PENDING' },
        { vendorId: 'v3', vendorName: 'Apex Heavy Framing Ltd', bidRate: 125000, completionDays: 12, qualityRating: 4.5, status: 'PENDING' }
      ]
    },
    {
      id: 'tnd_2',
      reference: 'TND-2026-CONC-02',
      title: 'Ready-mix Concrete Pouring Grade G40',
      boqCategory: 'Concrete & Masonry',
      closingDate: '2026-08-12',
      estimatedBudget: 85000,
      status: 'OPEN',
      bids: [
        { vendorId: 'v4', vendorName: 'Pacific Pre-Mix Group', bidRate: 79000, completionDays: 7, qualityRating: 4.9, status: 'PENDING' }
      ]
    }
  ]);

  const [modalOpen, setModalOpen] = useState(false);
  
  // Form State for New Tender
  const [formTitle, setFormTitle] = useState('');
  const [formReference, setFormReference] = useState('');
  const [formCategory, setFormCategory] = useState('Civil Structural');
  const [formBudget, setFormBudget] = useState(100000);
  const [formClosingDate, setFormClosingDate] = useState('2026-08-15');

  const handleCreateTender = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;

    const created: TenderScope = {
      id: `tnd_${Date.now()}`,
      reference: formReference || `TND-2026-${Math.floor(100 + Math.random() * 900)}`,
      title: formTitle,
      boqCategory: formCategory,
      closingDate: formClosingDate,
      estimatedBudget: Number(formBudget),
      status: 'OPEN',
      bids: []
    };

    setTenders([created, ...tenders]);
    setModalOpen(false);
  };

  const handleAwardTender = (tenderId: string, vendorName: string, bidRate: number) => {
    setTenders(prev => prev.map(t => {
      if (t.id !== tenderId) return t;
      return {
        ...t,
        status: 'AWARDED',
        bids: t.bids.map(b => ({
          ...b,
          status: b.vendorName === vendorName ? 'AWARDED' : 'REJECTED'
        }))
      };
    }));

    alert(`🎉 Tender awarded to "${vendorName}" at ${formatCurrency(bidRate)}!\nDraft Purchase Order automatically generated under Procurement Module.`);
  };

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="2.4 Tender Management & Bid Comparison Matrix"
        description="Issue tenders against BOQ line items, evaluate vendor/subcontractor side-by-side bids (rate, delivery days, quality rating), and award tenders into draft Purchase Orders."
        actions={
          <div className="flex flex-wrap items-center gap-3">
            {/* Project Selector Dropdown */}
            <div className="flex items-center gap-1.5 bg-card border border-border rounded-lg px-3 py-1.5 shadow-xs">
              <span className="text-[10px] font-extrabold uppercase text-muted-foreground tracking-wider">Project:</span>
              <select
                value={selectedProjectId}
                onChange={(e) => handleSelectProject(e.target.value)}
                className="bg-transparent text-xs font-bold text-foreground focus:outline-none cursor-pointer"
              >
                {projectsList.map((p) => (
                  <option key={p.id} value={p.id} className="bg-card text-foreground">
                    {p.name} ({p.code || 'PRJ'})
                  </option>
                ))}
              </select>
            </div>

            <button 
              onClick={() => {
                setFormTitle('');
                setFormReference(`TND-2026-${Math.floor(100 + Math.random() * 900)}`);
                setFormCategory('Civil Structural');
                setFormBudget(100000);
                setFormClosingDate('2026-08-15');
                setModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] transition-all shadow-md cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Issue New Tender</span>
            </button>
          </div>
        }
      />

      <div className="space-y-6">
        {tenders.map((t) => (
          <div key={t.id} className="p-5 rounded-xl border border-border bg-card shadow-sm space-y-4 text-left">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-border pb-3 gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[9px] font-black px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20">{t.reference}</span>
                  <h4 className="font-extrabold text-sm text-foreground">{t.title}</h4>
                </div>
                <span className="text-[10px] text-muted-foreground block mt-1">BOQ Category: <strong>{t.boqCategory}</strong> • Target Budget: <strong>{formatCurrency(t.estimatedBudget)}</strong> • Closing: <strong>{t.closingDate}</strong></span>
              </div>
              <span className={cn(
                "text-[9px] font-black px-2.5 py-0.5 rounded border uppercase shrink-0 w-max",
                t.status === 'AWARDED' ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' :
                t.status === 'EVALUATING' ? 'bg-purple-500/10 text-purple-600 border-purple-500/20' :
                'bg-blue-500/10 text-blue-600 border-blue-500/20'
              )}>
                {t.status}
              </span>
            </div>

            {/* Side by side Bid Matrix */}
            <div>
              <span className="text-[10px] font-bold text-muted-foreground uppercase block mb-2">Side-by-Side Vendor Bid Evaluation Matrix ({t.bids.length} Bids Submitted)</span>
              
              {t.bids.length === 0 ? (
                <p className="text-xs text-muted-foreground italic py-3">No bids submitted by vendors yet.</p>
              ) : (
                <div className="overflow-x-auto border border-border rounded-lg bg-secondary/15">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="bg-secondary/40 border-b border-border font-semibold uppercase text-[9px] text-muted-foreground">
                        <th className="p-3">Vendor / Subcontractor</th>
                        <th className="p-3 text-right">Submitted Rate</th>
                        <th className="p-3 text-center">Delivery Days</th>
                        <th className="p-3 text-center">Quality Rating</th>
                        <th className="p-3 text-right">Award Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {t.bids.map((b) => (
                        <tr key={b.vendorId} className="hover:bg-secondary/30 transition-all">
                          <td className="p-3 font-bold text-foreground flex items-center gap-2">
                            <Building className="w-3.5 h-3.5 text-primary shrink-0" />
                            <span>{b.vendorName}</span>
                          </td>
                          <td className="p-3 text-right font-black text-foreground">{formatCurrency(b.bidRate)}</td>
                          <td className="p-3 text-center font-medium text-muted-foreground">{b.completionDays} Days</td>
                          <td className="p-3 text-center">
                            <span className="font-extrabold text-amber-400 inline-flex items-center gap-1">
                              <Star className="w-3 h-3 fill-amber-400" /> {b.qualityRating}
                            </span>
                          </td>
                          <td className="p-3 text-right">
                            {b.status === 'AWARDED' ? (
                              <span className="text-[9px] font-black text-emerald-500 uppercase flex items-center justify-end gap-1">
                                <Trophy className="w-3.5 h-3.5" /> Awarded & PO Drafted
                              </span>
                            ) : t.status === 'AWARDED' ? (
                              <span className="text-[9px] text-muted-foreground italic">Not Selected</span>
                            ) : (
                              <button
                                onClick={() => handleAwardTender(t.id, b.vendorName, b.bidRate)}
                                className="px-2.5 py-1 text-[10px] font-bold rounded bg-[#0F4C81] text-white hover:bg-[#0C3B65] transition-all cursor-pointer inline-flex items-center gap-1 shadow-xs"
                              >
                                <Trophy className="w-3 h-3" /> Award Tender
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Create Tender Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-border bg-card">
              <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider flex items-center gap-2">
                <FileText className="h-4 w-4 text-[#0F4C81]" />
                Issue New Subcontractor Tender
              </h3>
              <button onClick={() => setModalOpen(false)} className="p-1 rounded-md hover:bg-secondary text-muted-foreground cursor-pointer"><X className="h-4 w-4" /></button>
            </div>

            <form onSubmit={handleCreateTender} className="p-5 space-y-4 text-left">
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Tender Title & Scope</label>
                <input 
                  type="text" 
                  required
                  placeholder="e.g. Structural Steel Framing Scope"
                  value={formTitle} 
                  onChange={e => setFormTitle(e.target.value)} 
                  className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" 
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Reference Code</label>
                  <input 
                    type="text" 
                    value={formReference} 
                    onChange={e => setFormReference(e.target.value)} 
                    className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" 
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">BOQ Category</label>
                  <select 
                    value={formCategory} 
                    onChange={e => setFormCategory(e.target.value)}
                    className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none"
                  >
                    <option value="Civil Concrete">Civil Concrete</option>
                    <option value="Structural Steel">Structural Steel</option>
                    <option value="Electrical Fitting">Electrical Fitting</option>
                    <option value="Plumbing Piping">Plumbing Piping</option>
                    <option value="Finishing & Joinery">Finishing & Joinery</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Estimated Budget ($)</label>
                  <input 
                    type="number" 
                    value={formBudget} 
                    onChange={e => setFormBudget(Number(e.target.value))} 
                    className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" 
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Bidding Closing Date</label>
                  <input 
                    type="date" 
                    value={formClosingDate} 
                    onChange={e => setFormClosingDate(e.target.value)} 
                    className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" 
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-xs rounded-lg border border-border hover:bg-secondary cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] font-bold cursor-pointer shadow-md">Issue Tender</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
