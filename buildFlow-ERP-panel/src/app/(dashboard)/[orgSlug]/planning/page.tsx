'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { PageHeader } from '@/components/layout/page-header';
import { CalendarDays, CheckCircle2, Circle, Plus, AlertCircle } from 'lucide-react';

type Project = { id: string; name: string; code?: string };
type Task = { id: string; title: string; description?: string; assignee?: string; status: string; startDate?: string; endDate?: string; isCriticalPath?: boolean };
type Milestone = { id: string; title: string; dueDate?: string; completed?: boolean };

function listFrom(payload: any): any[] {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.data?.data)) return payload.data.data;
  return [];
}

export default function PlanningPage() {
  const params = useParams();
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectId, setProjectId] = useState('');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [title, setTitle] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const loadProjectData = async (id: string) => {
    if (!id) return;
    setLoading(true);
    setError('');
    const [tasksRes, milestonesRes] = await Promise.all([fetch(`/api/tasks?projectId=${encodeURIComponent(id)}`), fetch(`/api/milestones?projectId=${encodeURIComponent(id)}`)]);
    const [tasksPayload, milestonesPayload] = await Promise.all([tasksRes.json().catch(() => null), milestonesRes.json().catch(() => null)]);
    if (!tasksRes.ok || !milestonesRes.ok || tasksPayload?.success === false || milestonesPayload?.success === false) {
      setError(tasksPayload?.error?.message || milestonesPayload?.error?.message || 'Failed to load planning data');
    } else {
      setTasks(listFrom(tasksPayload));
      setMilestones(listFrom(milestonesPayload));
    }
    setLoading(false);
  };

  useEffect(() => {
    fetch('/api/projects?limit=100')
      .then((response) => response.json().then((payload) => ({ response, payload })))
      .then(({ response, payload }) => {
        if (!response.ok || payload?.success === false) throw new Error(payload?.error?.message || 'Failed to load projects');
        const records = listFrom(payload);
        setProjects(records);
        if (records[0]?.id) setProjectId(records[0].id);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { loadProjectData(projectId); }, [projectId]);

  const createTask = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!projectId || !title.trim()) return;
    const response = await fetch('/api/tasks', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ projectId, title: title.trim(), description: '', assignee: '', status: 'TODO' }) });
    const payload = await response.json().catch(() => null);
    if (!response.ok || payload?.success === false) { setError(payload?.error?.message || 'Failed to create task'); return; }
    setTitle('');
    await loadProjectData(projectId);
  };

  const updateTask = async (task: Task, status: string) => {
    const response = await fetch('/api/tasks', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: task.id, status }) });
    const payload = await response.json().catch(() => null);
    if (!response.ok || payload?.success === false) { setError(payload?.error?.message || 'Failed to update task'); return; }
    await loadProjectData(projectId);
  };

  const toggleMilestone = async (milestone: Milestone) => {
    const response = await fetch('/api/milestones', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: milestone.id, isComplete: !milestone.completed }) });
    const payload = await response.json().catch(() => null);
    if (!response.ok || payload?.success === false) { setError(payload?.error?.message || 'Failed to update milestone'); return; }
    await loadProjectData(projectId);
  };

  return (
    <div className="space-y-6 text-left">
      <PageHeader title="Planning & Scheduling" description="Manage tasks and milestones for the selected backend project." />
      {error && <div className="flex items-center gap-2 border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-600"><AlertCircle className="h-4 w-4" />{error}</div>}
      <div className="flex flex-wrap items-center gap-3 border-b border-border pb-4">
        <label className="text-xs font-semibold text-muted-foreground" htmlFor="planning-project">Project</label>
        <select id="planning-project" value={projectId} onChange={(event) => setProjectId(event.target.value)} className="min-w-64 rounded border border-border bg-background px-3 py-2 text-xs">
          {projects.map((project) => <option key={project.id} value={project.id}>{project.code ? `${project.code} - ` : ''}{project.name}</option>)}
        </select>
      </div>
      {loading ? <div className="p-10 text-center text-xs text-muted-foreground">Loading planning data...</div> : (
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-xl border border-border bg-card p-5 space-y-4">
            <div className="flex items-center justify-between"><h3 className="font-bold">Tasks</h3><span className="text-xs text-muted-foreground">{tasks.length} records</span></div>
            <form onSubmit={createTask} className="flex gap-2"><input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="New task title" className="min-w-0 flex-1 rounded border border-border bg-background px-3 py-2 text-xs" /><button className="flex items-center gap-1 rounded bg-primary px-3 py-2 text-xs font-bold text-primary-foreground"><Plus className="h-3.5 w-3.5" /> Add</button></form>
            <div className="space-y-2">{tasks.length ? tasks.map((task) => <div key={task.id} className="flex items-center justify-between gap-3 rounded border border-border p-3"><div className="min-w-0"><div className="truncate text-xs font-semibold">{task.title}</div><div className="text-[10px] text-muted-foreground">{task.assignee || 'Unassigned'}{task.isCriticalPath ? ' - Critical path' : ''}</div></div><select value={task.status} onChange={(event) => updateTask(task, event.target.value)} className="rounded border border-border bg-background px-2 py-1 text-[10px]"><option>TODO</option><option>IN_PROGRESS</option><option>REVIEW</option><option>DONE</option></select></div>) : <div className="py-8 text-center text-xs text-muted-foreground">No tasks returned for this project.</div>}</div>
          </section>
          <section className="rounded-xl border border-border bg-card p-5 space-y-4">
            <div className="flex items-center justify-between"><h3 className="font-bold">Milestones</h3><CalendarDays className="h-4 w-4 text-primary" /></div>
            <div className="space-y-2">{milestones.length ? milestones.map((milestone) => <button type="button" key={milestone.id} onClick={() => toggleMilestone(milestone)} className="flex w-full items-center justify-between gap-3 rounded border border-border p-3 text-left"><span className="flex items-center gap-2 text-xs font-semibold">{milestone.completed ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : <Circle className="h-4 w-4 text-muted-foreground" />}{milestone.title}</span><span className="text-[10px] text-muted-foreground">{milestone.dueDate || 'No due date'}</span></button>) : <div className="py-8 text-center text-xs text-muted-foreground">No milestones returned for this project.</div>}</div>
          </section>
        </div>
      )}
    </div>
  );
}
