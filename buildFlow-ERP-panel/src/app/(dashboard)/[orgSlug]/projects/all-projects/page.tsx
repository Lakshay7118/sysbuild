'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { formatCurrency } from '@/lib/utils';
import { 
  Briefcase, Plus, ArrowLeft, Building2, MapPin, User, Calendar, 
  CheckCircle2, Clock, FileText, ChevronRight, X, AlertCircle, TrendingUp, Layers, HardHat
} from 'lucide-react';

export interface ProjectItem {
  id: string;
  name: string;
  clientName: string;
  location: string;
  managerName: string;
  status: 'ACTIVE' | 'PLANNING' | 'ON_HOLD' | 'COMPLETED' | 'HANDED_OVER';
  progress: number;
  estimatedCost: number;
  budget: number;
  spent: number;
  startDate: string;
  endDate: string;
  milestones: {
    name: string;
    planned: number;
    actual: number;
    color: string;
  }[];
  invoices: {
    id: string;
    amount: number;
    status: 'PAID' | 'SENT' | 'PENDING';
  }[];
  siteActivity: {
    date: string;
    note: string;
  }[];
}

const getMilestoneActual = (milestone: any) => {
  if (typeof milestone.actual === 'number') return Math.max(0, Math.min(100, milestone.actual));

  return String(milestone.status || '').toUpperCase() === 'COMPLETED' ? 100 : 0;
};

const getMilestoneColor = (milestone: any) => {
  if (milestone.color) return milestone.color;

  switch (String(milestone.status || '').toUpperCase()) {
    case 'COMPLETED':
      return 'bg-emerald-500';
    case 'IN_PROGRESS':
      return 'bg-blue-500';
    case 'DELAYED':
      return 'bg-red-500';
    default:
      return 'bg-slate-300';
  }
};

const mapMilestoneProgress = (milestones: any[]) => (
  milestones.map((milestone) => ({
    name: milestone.name || milestone.title || 'Project Milestone',
    planned: Number(milestone.planned ?? 100),
    actual: getMilestoneActual(milestone),
    color: getMilestoneColor(milestone),
  }))
);

const calculateProgressFromMilestones = (milestones: { actual: number }[]) => {
  if (milestones.length === 0) return 0;

  const completed = milestones.filter((milestone) => milestone.actual >= 100).length;
  return Math.round((completed / milestones.length) * 100);
};

export default function AllProjectsPage() {
  const router = useRouter();
  const params = useParams();
  const slug = (params.orgSlug as string) || 'buildco';

  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('All Statuses');
  
  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  // New Project Form state
  const [newName, setNewName] = useState('');
  const [newClient, setNewClient] = useState('');
  const [newLocation, setNewLocation] = useState('');
  const [newManager, setNewManager] = useState('');
  const [newBudget, setNewBudget] = useState<number | ''>('');
  const [newStatus, setNewStatus] = useState<'ACTIVE' | 'PLANNING' | 'ON_HOLD' | 'COMPLETED' | 'HANDED_OVER'>('ACTIVE');
  const [newStartDate, setNewStartDate] = useState('');
  const [newEndDate, setNewEndDate] = useState('');

  // Load projects from the API. Browser storage is only cleared here to avoid
  // showing old demo/local rows that no longer exist in the database.
  useEffect(() => {
    fetchProjects();
  }, []);

  const fetchProjects = async () => {
    try {
      const res = await fetch('/api/projects');
      let json: any = null;
      if (res.ok && (res.headers.get('content-type') || '').includes('application/json')) {
        json = await res.json();
      }
      
      if (json && json.success && Array.isArray(json.data)) {
        const mapped: ProjectItem[] = json.data.map((p: any, idx: number) => {
          const milestones = mapMilestoneProgress(Array.isArray(p.milestones) ? p.milestones : []);
          const milestoneProgress = calculateProgressFromMilestones(milestones);

          return {
            id: p.id || `proj-${idx + 1}`,
            name: p.name || `Project ${idx + 1}`,
            clientName: p.clientName || p.client || '',
            location: p.location || '',
            managerName: p.managerName || p.manager || '',
            status: (p.status === 'RUNNING' ? 'ACTIVE' : p.status) || 'ACTIVE',
            progress: milestones.length > 0 ? milestoneProgress : Number(p.progress || 0),
            estimatedCost: Number(p.estimatedCost || p.estimated || 0),
            budget: Number(p.budget || 0),
            spent: Number(p.actualCost || p.spent || 0),
            startDate: p.startDate ? new Date(p.startDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '',
            endDate: p.endDate ? new Date(p.endDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '',
            milestones,
            invoices: Array.isArray(p.invoices) ? p.invoices : [],
            siteActivity: Array.isArray(p.siteActivity) ? p.siteActivity : []
          };
        });

        setProjects(mapped);
        setSelectedProject((current) => current ? mapped.find((project) => project.id === current.id) || null : null);
        localStorage.removeItem('buildflow_all_projects');
      } else {
        setProjects([]);
        setSelectedProject(null);
      }
    } catch {
      setProjects([]);
      setSelectedProject(null);
    }
  };

  const saveProjectsState = (updatedList: ProjectItem[]) => {
    setProjects(updatedList);
    localStorage.setItem('buildflow_all_projects', JSON.stringify(updatedList));
  };

  // Filter projects based on dropdown
  const filteredProjects = projects.filter((p) => {
    if (statusFilter === 'All Statuses') return true;
    if (statusFilter === 'Planning') return p.status === 'PLANNING';
    if (statusFilter === 'Active') return p.status === 'ACTIVE';
    if (statusFilter === 'On Hold') return p.status === 'ON_HOLD';
    if (statusFilter === 'Completed') return p.status === 'COMPLETED';
    if (statusFilter === 'Handed Over') return p.status === 'HANDED_OVER';
    return true;
  });

  // Create Project handler with Database POST sync
  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName || !newClient) return;

    const payload = {
      name: newName,
      clientName: newClient,
      location: newLocation || 'Pune, MH',
      managerName: newManager || 'Project Manager',
      status: newStatus,
      budget: Number(newBudget) || 10000000,
      startDate: newStartDate ? new Date(newStartDate).toISOString() : new Date().toISOString(),
      endDate: newEndDate ? new Date(newEndDate).toISOString() : undefined
    };

    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error('Failed to create project');
    } catch (err) {
      console.error('Failed to sync project creation to DB API:', err);
      return;
    }
    setIsCreateModalOpen(false);
    await fetchProjects();
    
    // Reset form
    setNewName('');
    setNewClient('');
    setNewLocation('');
    setNewManager('');
    setNewBudget('');
  };

  // Update Status handler in Detail view with Database PATCH sync
  const handleUpdateStatus = async (newStat: any) => {
    if (!selectedProject) return;
    const updatedProj = { ...selectedProject, status: newStat };
    setSelectedProject(updatedProj);

    const updatedList = projects.map((p) => (p.id === selectedProject.id ? updatedProj : p));
    saveProjectsState(updatedList);

    try {
      const res = await fetch('/api/projects', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: selectedProject.id, status: newStat })
      });
      if (res.ok) {
        await fetchProjects();
      }
    } catch (err) {
      console.error('Failed to patch status in DB API:', err);
    }
  };

  const openEditProject = () => {
    if (!selectedProject) return;

    setNewName(selectedProject.name);
    setNewClient(selectedProject.clientName);
    setNewLocation(selectedProject.location);
    setNewManager(selectedProject.managerName);
    setNewBudget(selectedProject.budget);
    setNewStatus(selectedProject.status);
    setIsEditModalOpen(true);
  };

  const handleEditProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject || !newName.trim()) return;

    const payload = {
      name: newName.trim(),
      clientName: newClient.trim(),
      location: newLocation.trim(),
      budget: Number(newBudget) || 0,
      status: newStatus,
    };

    try {
      const res = await fetch('/api/projects', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: selectedProject.id, ...payload }),
      });

      const result = await res.json().catch(() => null);
      if (!res.ok || result?.success === false) {
        throw new Error(result?.error?.message || 'Failed to update project');
      }

      setIsEditModalOpen(false);
      await fetchProjects();
    } catch (err: any) {
      console.error('Failed to update project in DB API:', err);
      window.alert(err.message || 'Failed to update project');
    }
  };

  // Delete Project handler
  const handleDeleteProject = async () => {
    if (!selectedProject) return;
    if (confirm(`Are you sure you want to delete project: ${selectedProject.name}?`)) {
      const updated = projects.filter((p) => p.id !== selectedProject.id);
      try {
        const res = await fetch(`/api/projects?id=${encodeURIComponent(selectedProject.id)}`, {
          method: 'DELETE',
        });
        const result = await res.json().catch(() => null);
        if (!res.ok || result?.success === false) {
          throw new Error(result?.error?.message || 'Failed to delete project');
        }

        setProjects(updated);
        setSelectedProject(null);
        await fetchProjects();
      } catch (err) {
        console.error('Failed to delete project in DB API:', err);
        window.alert(err instanceof Error ? err.message : 'Failed to delete project');
      }
    }
  };

  // Status Badge UI Renderer
  const renderStatusBadge = (status: string) => {
    switch (status) {
      case 'ACTIVE':
        return (
          <span className="border border-amber-500/60 text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 text-[10px] font-extrabold px-2.5 py-0.5 rounded uppercase tracking-wider">
            ACTIVE
          </span>
        );
      case 'PLANNING':
        return (
          <span className="border border-blue-500/60 text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 text-[10px] font-extrabold px-2.5 py-0.5 rounded uppercase tracking-wider">
            PLANNING
          </span>
        );
      case 'ON_HOLD':
        return (
          <span className="border border-slate-400 text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 text-[10px] font-extrabold px-2.5 py-0.5 rounded uppercase tracking-wider">
            ON HOLD
          </span>
        );
      case 'COMPLETED':
        return (
          <span className="border border-emerald-500 text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 text-[10px] font-extrabold px-2.5 py-0.5 rounded uppercase tracking-wider">
            COMPLETED
          </span>
        );
      case 'HANDED_OVER':
        return (
          <span className="border border-purple-500 text-purple-700 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/40 text-[10px] font-extrabold px-2.5 py-0.5 rounded uppercase tracking-wider">
            HANDED OVER
          </span>
        );
      default:
        return (
          <span className="border border-slate-300 text-slate-600 bg-slate-50 text-[10px] font-extrabold px-2.5 py-0.5 rounded uppercase tracking-wider">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 text-slate-900 dark:text-slate-100 pb-12">
      {/* TOP HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-black tracking-tight text-slate-900 dark:text-slate-100 uppercase">
              PROJECTS
            </h1>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">
              PROJECT CONTROL
            </span>
          </div>
        </div>

        {/* Header Action Bar */}
        {!selectedProject && (
          <div className="flex items-center gap-3">
            {/* Status Filter Dropdown (Exact Screenshot 3) */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-lg px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 shadow-xs focus:outline-none focus:ring-1 focus:ring-amber-500 cursor-pointer"
            >
              <option value="All Statuses">All Statuses</option>
              <option value="Planning">Planning</option>
              <option value="Active">Active</option>
              <option value="On Hold">On Hold</option>
              <option value="Completed">Completed</option>
              <option value="Handed Over">Handed Over</option>
            </select>

            {/* New Project Button (Matching Theme Styling) */}
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="bg-[#0F4C81] hover:bg-[#0C3B65] dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white text-white font-bold text-xs px-4 py-2 rounded-lg flex items-center gap-1.5 shadow-sm transition-all"
            >
              <Plus className="w-4 h-4" /> New Project
            </button>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* VIEW 1: ALL PROJECTS GRID VIEW (When no project selected) */}
      {/* ========================================================================= */}
      {!selectedProject ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredProjects.map((project) => (
              <div
                key={project.id}
                onClick={() => setSelectedProject(project)}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs hover:shadow-md transition-all cursor-pointer group space-y-3.5"
              >
                {/* Header Row */}
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-black text-slate-900 dark:text-slate-100 group-hover:text-[#EA580C] transition-colors leading-tight">
                      {project.name}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                      {project.clientName} · {project.location}
                    </p>
                  </div>
                  <div>{renderStatusBadge(project.status)}</div>
                </div>

                {/* Progress Bar */}
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
                    <span>Progress</span>
                    <span className="font-bold text-slate-900 dark:text-slate-100">{project.progress}%</span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#EA580C] rounded-full transition-all duration-500"
                      style={{ width: `${project.progress}%` }}
                    />
                  </div>
                </div>

                {/* Bottom Details Grid (PM, Budget, Estimated, Spent) */}
                <div className="grid grid-cols-4 gap-2 text-xs pt-2 border-t border-slate-100 dark:border-slate-800/80">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">PM</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200 truncate block">{project.managerName}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">BUDGET</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200 block">{formatCurrency(project.budget)}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">ESTIMATE</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200 block">{formatCurrency(project.estimatedCost)}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">SPENT</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200 block">{formatCurrency(project.spent)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {filteredProjects.length === 0 && (
            <div className="p-12 text-center border border-dashed border-slate-300 dark:border-slate-800 rounded-xl space-y-3">
              <Briefcase className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-sm font-semibold text-slate-500">No projects found matching current filter.</p>
              <button
                onClick={() => setStatusFilter('All Statuses')}
                className="px-4 py-1.5 text-xs font-bold text-blue-600 border border-blue-200 rounded-lg hover:bg-blue-50"
              >
                Clear Filter
              </button>
            </div>
          )}
        </div>
      ) : (
        /* ========================================================================= */
        /* VIEW 2: PROJECT DETAILS WORKSPACE (Screenshot 4 & 5 Exact Match) */
        /* ========================================================================= */
        <div className="space-y-5 animate-in fade-in duration-150">
          {/* Back Button */}
          <div>
            <button
              onClick={() => setSelectedProject(null)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-all"
            >
              ← All Projects
            </button>
          </div>

          {/* Header Summary Box (5 Columns) */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
            <div>
              <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider mb-0.5">PROJECT</span>
              <span className="font-bold text-slate-900 dark:text-slate-100">{selectedProject.name}</span>
            </div>
            <div>
              <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider mb-0.5">CLIENT</span>
              <span className="font-bold text-slate-900 dark:text-slate-100">{selectedProject.clientName}</span>
            </div>
            <div>
              <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider mb-0.5">LOCATION</span>
              <span className="font-bold text-slate-900 dark:text-slate-100">{selectedProject.location}</span>
            </div>
            <div>
              <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider mb-0.5">PROJECT MANAGER</span>
              <span className="font-bold text-slate-900 dark:text-slate-100">{selectedProject.managerName}</span>
            </div>
            <div>
              <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider mb-0.5">TIMELINE</span>
              <span className="font-bold text-slate-900 dark:text-slate-100">
                {selectedProject.startDate} → {selectedProject.endDate}
              </span>
            </div>
          </div>

          {/* Top KPI Cards (with left accent borders) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
            {/* KPI 1: Status */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs space-y-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">STATUS</span>
              <div>{renderStatusBadge(selectedProject.status)}</div>
              <select
                value={selectedProject.status}
                onChange={(e: any) => handleUpdateStatus(e.target.value)}
                className="w-full text-xs font-semibold bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded p-1 text-slate-700 dark:text-slate-300"
              >
                <option value="ACTIVE">Active</option>
                <option value="PLANNING">Planning</option>
                <option value="ON_HOLD">On Hold</option>
                <option value="COMPLETED">Completed</option>
                <option value="HANDED_OVER">Handed Over</option>
              </select>
            </div>

            {/* KPI 2: Progress (Orange left border) */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 border-l-4 border-l-amber-500 rounded-xl p-4 shadow-xs space-y-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">PROGRESS</span>
              <div className="text-xl font-black text-slate-900 dark:text-slate-100">{selectedProject.progress}%</div>
              <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div className="h-full bg-amber-500 rounded-full" style={{ width: `${selectedProject.progress}%` }} />
              </div>
            </div>

            {/* KPI 3: Estimated Cost */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 border-l-4 border-l-cyan-500 rounded-xl p-4 shadow-xs space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">ESTIMATED COST</span>
              <div className="text-xl font-black text-slate-900 dark:text-slate-100">{formatCurrency(selectedProject.estimatedCost)}</div>
              <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">From Estimation</p>
            </div>

            {/* KPI 4: Budget (Green left border) */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 border-l-4 border-l-emerald-500 rounded-xl p-4 shadow-xs space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">BUDGET</span>
              <div className="text-xl font-black text-slate-900 dark:text-slate-100">{formatCurrency(selectedProject.budget)}</div>
              <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Spent: {formatCurrency(selectedProject.spent)}
              </p>
            </div>

            {/* KPI 5: Budget Used (Blue left border) */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 border-l-4 border-l-blue-500 rounded-xl p-4 shadow-xs space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">BUDGET USED</span>
              <div className="text-xl font-black text-slate-900 dark:text-slate-100">
                {selectedProject.budget > 0 ? Math.round((selectedProject.spent / selectedProject.budget) * 100) : 0}%
              </div>
              <p className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">On track</p>
            </div>
          </div>

          {/* 4 Operational Sub-module Shortcuts (2x2 Grid) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div
              onClick={() => router.push(`/${slug}/procurement/purchase-requests`)}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs hover:border-slate-300 transition-all cursor-pointer space-y-1"
            >
              <h4 className="text-xs font-bold text-slate-600 dark:text-slate-400">Procurement</h4>
              <div className="text-2xl font-black text-slate-900 dark:text-slate-100">4</div>
              <p className="text-xs font-medium text-slate-500 hover:text-blue-600 flex items-center justify-between">
                <span>Requests pending</span> <span>→</span>
              </p>
            </div>

            <div
              onClick={() => router.push(`/${slug}/resources/machinery`)}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs hover:border-slate-300 transition-all cursor-pointer space-y-1"
            >
              <h4 className="text-xs font-bold text-slate-600 dark:text-slate-400">Workforce</h4>
              <div className="text-2xl font-black text-slate-900 dark:text-slate-100">7</div>
              <p className="text-xs font-medium text-slate-500 hover:text-blue-600 flex items-center justify-between">
                <span>2 machinery assigned</span> <span>→</span>
              </p>
            </div>

            <div
              onClick={() => router.push(`/${slug}/site-operations/daily-logs`)}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs hover:border-slate-300 transition-all cursor-pointer space-y-1"
            >
              <h4 className="text-xs font-bold text-slate-600 dark:text-slate-400">Site Logs</h4>
              <div className="text-2xl font-black text-slate-900 dark:text-slate-100">3</div>
              <p className="text-xs font-medium text-slate-500 hover:text-blue-600 flex items-center justify-between">
                <span>Last: 28 Jul 2026</span> <span>→</span>
              </p>
            </div>

            <div
              onClick={() => router.push(`/${slug}/documents/drawings`)}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs hover:border-slate-300 transition-all cursor-pointer space-y-1"
            >
              <h4 className="text-xs font-bold text-slate-600 dark:text-slate-400">Documents</h4>
              <div className="text-2xl font-black text-slate-900 dark:text-slate-100">4</div>
              <p className="text-xs font-medium text-slate-500 hover:text-blue-600 flex items-center justify-between">
                <span>Files registered</span> <span>→</span>
              </p>
            </div>
          </div>

          {/* MILESTONE PROGRESS Card (Screenshot 4 & 5) */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black uppercase text-slate-900 dark:text-slate-100 tracking-wider">
                MILESTONE PROGRESS
              </h3>
              <span className="text-[11px] text-slate-400 font-medium">
                tap &quot;Site Operations&quot; to log daily work
              </span>
            </div>

            <div className="space-y-3.5 text-xs">
              {selectedProject.milestones.length > 0 ? selectedProject.milestones.map((m, idx) => (
                <div key={idx} className="space-y-1">
                  <div className="flex justify-between font-semibold text-slate-700 dark:text-slate-300 text-xs">
                    <span>{m.name}</span>
                    <span className="text-slate-400 font-normal">
                      Planned {m.planned}% · Actual {m.actual}%
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${m.color}`}
                      style={{ width: `${m.actual}%` }}
                    />
                  </div>
                </div>
              )) : (
                <div className="rounded-lg border border-dashed border-slate-200 dark:border-slate-800 p-4 text-center text-slate-500 font-semibold">
                  No milestones added for this project yet.
                </div>
              )}
            </div>
          </div>

          {/* Bottom Grid (Invoices & Recent Site Activity - Screenshot 5) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Invoices Box */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
                <h4 className="text-xs font-black uppercase text-slate-900 dark:text-slate-100 tracking-wider">INVOICES</h4>
                <button
                  onClick={() => router.push(`/${slug}/finance/billing`)}
                  className="text-xs font-semibold text-slate-500 hover:text-blue-600"
                >
                  Open Finance →
                </button>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs space-y-2">
                {selectedProject.invoices.map((inv) => (
                  <div key={inv.id} className="pt-2 flex items-center justify-between">
                    <span className="font-bold text-slate-800 dark:text-slate-200">{inv.id}</span>
                    <span className="font-bold text-slate-900 dark:text-slate-100">{formatCurrency(inv.amount)}</span>
                    <span
                      className={`text-[10px] font-extrabold px-2 py-0.5 rounded uppercase ${
                        inv.status === 'PAID'
                          ? 'border border-emerald-400 text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40'
                          : 'border border-amber-400 text-amber-700 bg-amber-50 dark:bg-amber-950/40'
                      }`}
                    >
                      {inv.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Recent Site Activity Box */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
                <h4 className="text-xs font-black uppercase text-slate-900 dark:text-slate-100 tracking-wider">
                  RECENT SITE ACTIVITY
                </h4>
                <button
                  onClick={() => router.push(`/${slug}/site-operations/daily-logs`)}
                  className="text-xs font-semibold text-slate-500 hover:text-blue-600"
                >
                  View all →
                </button>
              </div>

              <div className="space-y-2.5 text-xs">
                {selectedProject.siteActivity.map((act, idx) => (
                  <div key={idx} className="text-slate-700 dark:text-slate-300 font-medium">
                    <span className="font-bold text-slate-900 dark:text-slate-100">{act.date}</span> — {act.note}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Footer Action Buttons */}
          <div className="flex items-center gap-3 pt-2">
            <button
              onClick={openEditProject}
              className="px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 transition-all shadow-xs"
            >
              Edit Project
            </button>
            <button
              onClick={handleDeleteProject}
              className="px-4 py-2 text-xs font-bold text-rose-600 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 rounded-lg hover:bg-rose-100 transition-all"
            >
              Delete Project
            </button>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 1: CREATE NEW PROJECT MODAL */}
      {/* ========================================================================= */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-full max-w-lg overflow-hidden shadow-2xl p-6 space-y-4 text-left">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-[#EA580C]" /> Create New Project
              </h3>
              <button onClick={() => setIsCreateModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateProject} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block text-slate-600 dark:text-slate-400 font-bold mb-1">Project Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="Enter project name"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="w-full p-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 font-bold mb-1">Client Company *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Mehta Builders"
                    value={newClient}
                    onChange={(e) => setNewClient(e.target.value)}
                    className="w-full p-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 font-bold mb-1">Location</label>
                  <input
                    type="text"
                    placeholder="e.g. Wagholi, Pune, MH"
                    value={newLocation}
                    onChange={(e) => setNewLocation(e.target.value)}
                    className="w-full p-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 font-bold mb-1">Project Manager</label>
                  <input
                    type="text"
                    placeholder="e.g. Rohit Sharma"
                    value={newManager}
                    onChange={(e) => setNewManager(e.target.value)}
                    className="w-full p-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 font-bold mb-1">Status</label>
                  <select
                    value={newStatus}
                    onChange={(e: any) => setNewStatus(e.target.value)}
                    className="w-full p-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 font-bold"
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="PLANNING">PLANNING</option>
                    <option value="ON_HOLD">ON HOLD</option>
                    <option value="COMPLETED">COMPLETED</option>
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="block text-slate-600 dark:text-slate-400 font-bold mb-1">Total Budget (₹)</label>
                  <input
                    type="number"
                    placeholder="e.g. 18500000"
                    value={newBudget}
                    onChange={(e) => setNewBudget(e.target.value ? Number(e.target.value) : '')}
                    className="w-full p-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 font-bold"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-semibold rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#0F4C81] hover:bg-[#0C3B65] dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white text-white font-bold rounded-lg shadow-sm transition-all"
                >
                  Create Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: EDIT PROJECT MODAL */}
      {/* ========================================================================= */}
      {isEditModalOpen && selectedProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="w-full max-w-lg space-y-4 overflow-hidden rounded-xl border border-slate-200 bg-white p-6 text-left shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
              <h3 className="flex items-center gap-2 text-base font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
                <Briefcase className="h-5 w-5 text-[#EA580C]" /> Edit Project
              </h3>
              <button type="button" onClick={() => setIsEditModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleEditProject} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="mb-1 block font-bold text-slate-600 dark:text-slate-400">Project Name *</label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 p-2 font-semibold text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600 dark:text-slate-400">Client Company</label>
                  <input
                    type="text"
                    value={newClient}
                    onChange={(e) => setNewClient(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 p-2 text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600 dark:text-slate-400">Location</label>
                  <input
                    type="text"
                    value={newLocation}
                    onChange={(e) => setNewLocation(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 p-2 text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600 dark:text-slate-400">Status</label>
                  <select
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value as typeof newStatus)}
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 p-2 font-bold text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="PLANNING">PLANNING</option>
                    <option value="ON_HOLD">ON HOLD</option>
                    <option value="COMPLETED">COMPLETED</option>
                    <option value="HANDED_OVER">HANDED OVER</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600 dark:text-slate-400">Total Budget</label>
                  <input
                    type="number"
                    min="0"
                    value={newBudget}
                    onChange={(e) => setNewBudget(e.target.value ? Number(e.target.value) : '')}
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 p-2 font-bold text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-200 pt-3 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="rounded-lg bg-slate-200 px-4 py-2 font-semibold text-slate-800 dark:bg-slate-800 dark:text-slate-200"
                >
                  Cancel
                </button>
                <button type="submit" className="rounded-lg bg-[#0F4C81] px-5 py-2 font-bold text-white shadow-sm transition-all hover:bg-[#0C3B65]">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
