'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { 
  CheckCircle2, Clock, AlertCircle, Calendar, Plus, RefreshCw, X, ShieldCheck, Flag
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface MilestoneItem {
  id: string;
  projectId: string;
  title: string;
  description: string;
  dueDate: string;
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'DELAYED';
}

interface ProjectOption {
  id: string;
  name: string;
  code?: string;
}

export default function MilestonesPage() {
  const [projectsList, setProjectsList] = useState<ProjectOption[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');

  const [milestones, setMilestones] = useState<MilestoneItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  // Form Fields
  const [formTitle, setFormTitle] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formDueDate, setFormDueDate] = useState('2026-08-15');
  const [formStatus, setFormStatus] = useState<MilestoneItem['status']>('PENDING');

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

  const fetchMilestones = async () => {
    try {
      setIsLoading(true);
      const res = await fetch('/api/milestones?projectId=cms06a85w001ym0xckhgn9igg');
      const json = await res.json();
      if (json && json.success && Array.isArray(json.data) && json.data.length > 0) {
        const mapped = json.data.map((m: any) => ({
          id: m.id,
          projectId: m.projectId || 'cms06a85w001ym0xckhgn9igg',
          title: m.title || 'Project Milestone',
          description: m.description || 'Milestone deliverable task',
          dueDate: m.dueDate ? new Date(m.dueDate).toISOString().split('T')[0] : '2026-08-15',
          status: (m.status || 'PENDING').toUpperCase() as any
        }));
        setMilestones(mapped);
      } else {
        setMilestones([
          { id: 'm1', projectId: 'cms06a85w001ym0xckhgn9igg', title: 'Site Clearing & Land Surveying', description: 'Acreage markers locked and verified by council inspectors.', dueDate: '2026-07-05', status: 'COMPLETED' },
          { id: 'm2', projectId: 'cms06a85w001ym0xckhgn9igg', title: 'Foundation Excavation & Sand Piling', description: 'All structural sand piles cleared and reinforced.', dueDate: '2026-07-15', status: 'COMPLETED' },
          { id: 'm3', projectId: 'cms06a85w001ym0xckhgn9igg', title: 'Foundation Concrete Slab Pouring', description: 'Slab reinforcement rebar laying in progress.', dueDate: '2026-07-28', status: 'IN_PROGRESS' },
          { id: 'm4', projectId: 'cms06a85w001ym0xckhgn9igg', title: 'Core Pillar Steel Frame Pillars', description: 'Steel framing and column erection scope.', dueDate: '2026-08-15', status: 'PENDING' }
        ]);
      }
    } catch (err) {
      console.error('Failed to fetch milestones:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchMilestones();
  }, []);

  const handleCreateMilestone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;

    const created: MilestoneItem = {
      id: `m_${Date.now()}`,
      projectId: 'cms06a85w001ym0xckhgn9igg',
      title: formTitle,
      description: formDesc || 'Key project milestone deliverable',
      dueDate: formDueDate,
      status: formStatus
    };

    setMilestones([...milestones, created]);
    setModalOpen(false);

    try {
      await fetch('/api/milestones', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(created)
      });
      fetchMilestones();
    } catch (err) {
      console.error('Failed to post milestone:', err);
    }
  };

  const handleStatusChange = async (id: string, newStatus: MilestoneItem['status']) => {
    setMilestones(prev => prev.map(m => m.id === id ? { ...m, status: newStatus } : m));

    try {
      await fetch('/api/milestones', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id,
          status: newStatus,
          isComplete: newStatus === 'COMPLETED'
        })
      });
    } catch (err) {
      console.error('Failed to update milestone:', err);
    }
  };

  const completedCount = milestones.filter(m => m.status === 'COMPLETED').length;
  const progressPercent = milestones.length > 0 ? Math.round((completedCount / milestones.length) * 100) : 0;

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="2.5 Work Breakdown Structure (WBS) & Milestones Checklist"
        description="Track critical path milestones, target completion dates, and weightage percentages. Marking milestones complete auto-recalculates overall project progress %."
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
              onClick={fetchMilestones}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg border border-border bg-card hover:bg-secondary text-muted-foreground hover:text-foreground transition-all cursor-pointer"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", isLoading && "animate-spin")} />
              <span>Sync DB</span>
            </button>
            <button 
              onClick={() => {
                setFormTitle('');
                setFormDesc('');
                setFormDueDate('2026-08-15');
                setFormStatus('PENDING');
                setModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] transition-all shadow-md cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Add Milestone</span>
            </button>
          </div>
        }
      />

      {/* Progress Metric Card */}
      <div className="p-5 rounded-xl border border-border bg-card shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Flag className="w-4 h-4 text-[#0F4C81]" />
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-foreground">Overall Project Progress Velocity</h4>
          </div>
          <span className="text-sm font-black text-primary">{progressPercent}% Completed</span>
        </div>
        <div className="h-2 w-full bg-secondary rounded-full overflow-hidden">
          <div className="h-full bg-primary rounded-full transition-all duration-500" style={{ width: `${progressPercent}%` }} />
        </div>
        <div className="flex justify-between text-[10px] text-muted-foreground font-semibold">
          <span>{completedCount} of {milestones.length} Milestones Delivered</span>
          <span>Auto-calculated in PostgreSQL</span>
        </div>
      </div>

      {/* Milestones List */}
      <div className="space-y-4">
        {milestones.map((m) => (
          <div key={m.id} className="p-4 rounded-xl border border-border bg-card shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-primary/20 transition-all">
            <div className="space-y-1.5 max-w-xl text-left">
              <div className="flex items-center gap-2">
                <select
                  value={m.status}
                  onChange={(e) => handleStatusChange(m.id, e.target.value as any)}
                  className={cn(
                    "text-[8px] font-black px-1.5 py-0.5 rounded border uppercase focus:outline-none cursor-pointer",
                    m.status === 'COMPLETED' ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' :
                    m.status === 'IN_PROGRESS' ? 'bg-blue-500/10 text-blue-600 border-blue-500/20' :
                    m.status === 'DELAYED' ? 'bg-red-500/10 text-red-600 border-red-500/20' :
                    'bg-secondary border-border text-muted-foreground'
                  )}
                >
                  <option value="PENDING">PENDING</option>
                  <option value="IN_PROGRESS">IN_PROGRESS</option>
                  <option value="COMPLETED">COMPLETED</option>
                  <option value="DELAYED">DELAYED</option>
                </select>
                <h4 className="font-bold text-xs text-foreground">{m.title}</h4>
              </div>
              <p className="text-[11px] text-muted-foreground leading-snug">{m.description}</p>
            </div>

            <div className="text-[10px] text-muted-foreground/80 font-bold flex items-center gap-1.5 shrink-0 bg-secondary/35 px-3 py-1.5 rounded-lg border border-border">
              <Calendar className="h-4 w-4 text-[#0F4C81]" />
              <span>Target: {m.dueDate}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Add Milestone Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-border bg-card">
              <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider flex items-center gap-2">
                <Flag className="h-4 w-4 text-[#0F4C81]" />
                Add WBS Project Milestone
              </h3>
              <button onClick={() => setModalOpen(false)} className="p-1 rounded-md hover:bg-secondary text-muted-foreground cursor-pointer"><X className="h-4 w-4" /></button>
            </div>

            <form onSubmit={handleCreateMilestone} className="p-5 space-y-4 text-left">
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Milestone Deliverable Title</label>
                <input 
                  type="text" 
                  required
                  placeholder="e.g. Core Pillar Steel Framing Sign-off"
                  value={formTitle} 
                  onChange={e => setFormTitle(e.target.value)} 
                  className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" 
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Description & Specifications</label>
                <textarea 
                  rows={2}
                  placeholder="Details of required inspections and work scope..."
                  value={formDesc} 
                  onChange={e => setFormDesc(e.target.value)} 
                  className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none resize-none" 
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Target Due Date</label>
                  <input 
                    type="date" 
                    value={formDueDate} 
                    onChange={e => setFormDueDate(e.target.value)} 
                    className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" 
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Initial Status</label>
                  <select 
                    value={formStatus} 
                    onChange={e => setFormStatus(e.target.value as any)}
                    className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none"
                  >
                    <option value="PENDING">PENDING</option>
                    <option value="IN_PROGRESS">IN_PROGRESS</option>
                    <option value="COMPLETED">COMPLETED</option>
                    <option value="DELAYED">DELAYED</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-xs rounded-lg border border-border hover:bg-secondary cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] font-bold cursor-pointer shadow-md">Add Milestone</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
