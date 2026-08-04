'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

function listFrom(payload: any): any[] {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.data?.data)) return payload.data.data;
  return [];
}

function progressFor(task: any) {
  if (typeof task.progress === 'number') return Math.max(0, Math.min(100, task.progress));
  return ['DONE', 'COMPLETED'].includes(String(task.status || '').toUpperCase()) ? 100 : String(task.status || '').toUpperCase() === 'IN_PROGRESS' ? 50 : 0;
}

export default function PlanningPage() {
  const [projects, setProjects] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [highlightCritical, setHighlightCritical] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/projects?limit=1000').then(async (response) => {
      const payload = await response.json().catch(() => null);
      if (!response.ok) throw new Error(payload?.error?.message || 'Failed to load projects');
      const rows = listFrom(payload);
      setProjects(rows);
      setSelectedProjectId(rows[0]?.id || '');
    }).catch((err: any) => setError(err.message || 'Failed to load projects'));
  }, []);

  useEffect(() => {
    if (!selectedProjectId) { setTasks([]); return; }
    fetch(`/api/tasks?projectId=${encodeURIComponent(selectedProjectId)}`).then(async (response) => {
      const payload = await response.json().catch(() => null);
      if (!response.ok) throw new Error(payload?.error?.message || 'Failed to load planning tasks');
      setTasks(listFrom(payload));
    }).catch((err: any) => { setTasks([]); setError(err.message || 'Failed to load planning tasks'); });
  }, [selectedProjectId]);

  const rows = useMemo(() => tasks.map((task, index) => ({
    ...task,
    displayName: task.name || task.title || `Task ${index + 1}`,
    progress: progressFor(task),
    critical: Boolean(task.critical || task.isCriticalPath),
    deadline: task.endDate || task.dueDate || '',
    dependencies: Array.isArray(task.dependencies) ? task.dependencies : [],
    startCol: (index % 8) + 1,
    spanCol: Math.min(8 - (index % 8), 2),
  })), [tasks]);

  return (
    <div className="space-y-6 text-left">
      <PageHeader title="Planning Schedules & Gantt Chart" description="Planning tasks loaded from the active project API." actions={<div className="flex items-center gap-2"><select value={selectedProjectId} onChange={(event) => setSelectedProjectId(event.target.value)} className="px-3 py-2 text-xs rounded border border-border bg-card" disabled={projects.length === 0}><option value="">Select project</option>{projects.map((project) => <option key={project.id} value={project.id}>{project.name || project.code || project.id}</option>)}</select><button onClick={() => setHighlightCritical(!highlightCritical)} className={cn('px-3 py-2 text-xs font-bold rounded border', highlightCritical ? 'bg-red-500/10 text-red-600 border-red-500/25' : 'bg-card border-border')}>{highlightCritical ? 'Critical Path On' : 'Critical Path'}</button></div>} />
      {error && <div className="flex items-center gap-2 border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-600"><AlertCircle className="h-4 w-4" />{error}</div>}
      {rows.length === 0 ? <div className="p-10 text-center border border-dashed border-border bg-card text-xs text-muted-foreground">No planning tasks returned for the selected project.</div> : <div className="grid gap-6 md:grid-cols-3"><div className="md:col-span-2 p-5 rounded-xl border border-border bg-card shadow-sm space-y-4"><h4 className="text-xs font-black uppercase border-b border-border pb-2.5">Schedule Gantt Timeline</h4><div className="grid grid-cols-12 text-[9px] font-bold text-muted-foreground border-b border-border/60 pb-1.5 uppercase text-center"><div className="col-span-4 text-left">Task Item</div>{Array.from({ length: 8 }, (_, index) => <div key={index}>W{index + 1}</div>)}</div><div className="space-y-4 pt-2">{rows.map((task) => <div key={task.id} className="grid grid-cols-12 items-center text-xs"><div className="col-span-4 pr-2 font-bold truncate text-[11px]" title={task.displayName}>{task.displayName}</div><div className="col-span-8 grid grid-cols-8 gap-1 h-6 relative bg-secondary/15 rounded"><div className={cn('h-full rounded flex items-center justify-between px-2 font-semibold text-[8px] text-white shadow-sm', highlightCritical && task.critical ? 'bg-red-500/80' : task.progress === 100 ? 'bg-emerald-500/85' : 'bg-[#0F4C81]/85')} style={{ gridColumnStart: task.startCol, gridColumnEnd: task.startCol + task.spanCol }}><span>{task.progress}%</span><span className="hidden sm:inline opacity-75">{task.deadline}</span></div></div></div>)}</div></div><div className="p-5 rounded-xl border border-border bg-card shadow-sm space-y-4"><h4 className="text-xs font-black uppercase border-b border-border pb-2.5">Task Dependencies</h4>{rows.map((task) => <div key={task.id} className="p-3 border border-border rounded-lg bg-secondary/15 text-[11px] space-y-1"><div className="font-bold">{task.displayName}</div><div className="text-[10px] text-muted-foreground">{task.dependencies.length ? `Depends on: ${task.dependencies.join(', ')}` : 'No dependencies'}</div><div className="text-[9px] font-bold text-muted-foreground">Deadline: {task.deadline || 'Not recorded'}</div></div>)}</div></div>}
    </div>
  );
}
