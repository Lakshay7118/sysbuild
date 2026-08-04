'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { 
  Calendar, Clock, AlertTriangle, AlertCircle, ChevronLeft, ChevronRight, Plus, RefreshCw, X, Flame, ShieldAlert
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { fetchProjectOptions, persistSelectedProjectId, resolveSelectedProjectId, type ProjectOption } from '@/lib/project-flow';

interface TaskItem {
  id: string;
  projectId: string;
  title: string;
  startDate: string;
  endDate: string;
  status: 'TODO' | 'IN_PROGRESS' | 'COMPLETED' | 'BLOCKED';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  isCriticalPath: boolean;
  assigneeName: string;
}

const TASK_STATUS_OPTIONS: TaskItem['status'][] = ['TODO', 'IN_PROGRESS', 'COMPLETED', 'BLOCKED'];

export default function TimelinePage() {
  const today = new Date().toISOString().split('T')[0];
  const [projectsList, setProjectsList] = useState<ProjectOption[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');

  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);
  const [criticalPathOnly, setCriticalPathOnly] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  // Form Fields
  const [formTitle, setFormTitle] = useState('');
  const [formStartDate, setFormStartDate] = useState(today);
  const [formEndDate, setFormEndDate] = useState(today);
  const [formPriority, setFormPriority] = useState<TaskItem['priority']>('HIGH');
  const [formIsCritical, setFormIsCritical] = useState(true);
  const [formAssignee, setFormAssignee] = useState('');


  useEffect(() => {
    fetchProjectOptions().then((list) => {
      setProjectsList(list);
      setSelectedProjectId(resolveSelectedProjectId(list));
    });
  }, []);

  const handleSelectProject = (id: string) => {
    setSelectedProjectId(id);
    persistSelectedProjectId(id);
  };

  const fetchTasks = async () => {
    try {
      setIsLoading(true);
      if (!selectedProjectId) {
        setTasks([]);
        return;
      }
      const res = await fetch(`/api/tasks?projectId=${encodeURIComponent(selectedProjectId)}`);
      const json = await res.json();
      if (json && json.success && Array.isArray(json.data)) {
        const mapped = json.data.map((t: any) => ({
          id: t.id,
          projectId: t.projectId || selectedProjectId,
          title: t.title || 'Project Task',
          startDate: t.startDate ? new Date(t.startDate).toISOString().split('T')[0] : '',
          endDate: t.endDate ? new Date(t.endDate).toISOString().split('T')[0] : '',
          status: (t.status || 'IN_PROGRESS').toUpperCase() as any,
          priority: (t.priority || 'HIGH').toUpperCase() as any,
          isCriticalPath: t.isCriticalPath ?? true,
          assigneeName: t.assignee?.firstName ? `${t.assignee.firstName} ${t.assignee.lastName}` : (t.assigneeName || 'Unassigned')
        }));
        setTasks(mapped);
      } else {
        setTasks([]);
      }
    } catch (err) {
      console.error('Failed to fetch tasks:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, [selectedProjectId]);

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;

    try {
      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: selectedProjectId,
          title: formTitle,
          startDate: formStartDate,
          endDate: formEndDate,
          status: 'IN_PROGRESS',
          priority: formPriority,
          isCriticalPath: formIsCritical
        })
      });
      if (!res.ok) throw new Error('Failed to create task');
      setModalOpen(false);
      fetchTasks();
    } catch (err) {
      console.error('Failed to post task:', err);
    }
  };

  const handleUpdateTaskStatus = async (taskId: string, status: TaskItem['status']) => {
    const previousTasks = tasks;

    try {
      setUpdatingTaskId(taskId);
      setTasks(prev => prev.map(task => task.id === taskId ? { ...task, status } : task));

      const res = await fetch('/api/tasks', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: taskId, status })
      });

      if (!res.ok) throw new Error('Failed to update task status');
    } catch (err) {
      console.error('Failed to update task status:', err);
      setTasks(previousTasks);
    } finally {
      setUpdatingTaskId(null);
    }
  };

  const filteredTasks = criticalPathOnly ? tasks.filter(t => t.isCriticalPath) : tasks;

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="2.5 Interactive Gantt Chart & Critical Path Timeline"
        description="Schedule project tasks, track critical path dependencies, and prevent deadline slippage across active site operations."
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
              onClick={() => setCriticalPathOnly(!criticalPathOnly)}
              className={cn(
                "flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg border transition-all cursor-pointer",
                criticalPathOnly 
                  ? "bg-red-500/15 text-red-600 border-red-500/30" 
                  : "bg-card border-border hover:bg-secondary text-muted-foreground"
              )}
            >
              <Flame className="h-4 w-4" />
              <span>{criticalPathOnly ? 'Showing Critical Path Only' : 'Filter Critical Path'}</span>
            </button>
            <button 
              onClick={() => {
                setFormTitle('');
                setFormStartDate(today);
                setFormEndDate(today);
                setFormPriority('HIGH');
                setFormIsCritical(true);
                setModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] transition-all shadow-md cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Add WBS Task</span>
            </button>
          </div>
        }
      />

      {/* Interactive Task Schedule Table */}
      <div className="overflow-hidden border border-border rounded-xl bg-card shadow-md">
        <table className="w-full border-collapse text-left text-xs text-foreground">
          <thead>
            <tr className="bg-secondary/40 border-b border-border font-semibold uppercase tracking-wider text-muted-foreground">
              <th className="p-4">Task Name & Critical Flag</th>
              <th className="p-4">Assigned Engineer</th>
              <th className="p-4">Start Date</th>
              <th className="p-4">End Date</th>
              <th className="p-4">Priority</th>
              <th className="p-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filteredTasks.map((t) => (
              <tr key={t.id} className="hover:bg-secondary/15 transition-all">
                <td className="p-4">
                  <div className="flex items-center gap-2">
                    {t.isCriticalPath && (
                      <span className="text-[8px] font-black px-1.5 py-0.5 rounded bg-red-500/10 text-red-600 border border-red-500/20 uppercase shrink-0 flex items-center gap-1">
                        <Flame className="w-3 h-3" /> Critical Path
                      </span>
                    )}
                    <span className="font-extrabold text-foreground">{t.title}</span>
                  </div>
                </td>
                <td className="p-4 font-semibold text-muted-foreground">{t.assigneeName}</td>
                <td className="p-4 text-muted-foreground">{t.startDate}</td>
                <td className="p-4 font-semibold text-foreground">{t.endDate}</td>
                <td className="p-4">
                  <span className={cn(
                    "text-[8px] font-black px-2 py-0.5 rounded uppercase border",
                    t.priority === 'CRITICAL' ? 'bg-red-500/10 text-red-600 border-red-500/20' :
                    t.priority === 'HIGH' ? 'bg-amber-500/10 text-amber-600 border-amber-500/20' :
                    'bg-secondary border-border text-muted-foreground'
                  )}>
                    {t.priority}
                  </span>
                </td>
                <td className="p-4">
                  <select
                    value={t.status}
                    disabled={updatingTaskId === t.id}
                    onChange={(e) => handleUpdateTaskStatus(t.id, e.target.value as TaskItem['status'])}
                    className={cn(
                      "min-w-[132px] rounded border px-2 py-1 text-[9px] font-black uppercase focus:outline-none cursor-pointer disabled:cursor-wait disabled:opacity-70",
                      t.status === 'COMPLETED' ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' :
                      t.status === 'IN_PROGRESS' ? 'bg-blue-500/10 text-blue-600 border-blue-500/20' :
                      t.status === 'BLOCKED' ? 'bg-red-500/10 text-red-600 border-red-500/20' :
                      'bg-secondary border-border text-muted-foreground'
                    )}
                  >
                    {TASK_STATUS_OPTIONS.map((status) => (
                      <option key={status} value={status} className="bg-card text-foreground">
                        {status.replace('_', ' ')}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Create Task Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-border bg-card">
              <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider flex items-center gap-2">
                <Calendar className="h-4 w-4 text-[#0F4C81]" />
                Add Task to Critical Timeline
              </h3>
              <button onClick={() => setModalOpen(false)} className="p-1 rounded-md hover:bg-secondary text-muted-foreground cursor-pointer"><X className="h-4 w-4" /></button>
            </div>

            <form onSubmit={handleCreateTask} className="p-5 space-y-4 text-left">
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Task Title</label>
                <input 
                  type="text" 
                  required
                  placeholder="e.g. Structural Steel Column Erection"
                  value={formTitle} 
                  onChange={e => setFormTitle(e.target.value)} 
                  className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" 
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Start Date</label>
                  <input 
                    type="date" 
                    value={formStartDate} 
                    onChange={e => setFormStartDate(e.target.value)} 
                    className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" 
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">End Date</label>
                  <input 
                    type="date" 
                    value={formEndDate} 
                    onChange={e => setFormEndDate(e.target.value)} 
                    className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" 
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Priority</label>
                  <select 
                    value={formPriority} 
                    onChange={e => setFormPriority(e.target.value as any)}
                    className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none"
                  >
                    <option value="LOW">LOW</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="HIGH">HIGH</option>
                    <option value="CRITICAL">CRITICAL</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Assignee</label>
                  <input 
                    type="text" 
                    value={formAssignee} 
                    onChange={e => setFormAssignee(e.target.value)} 
                    className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" 
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input 
                  type="checkbox"
                  id="criticalChk"
                  checked={formIsCritical}
                  onChange={e => setFormIsCritical(e.target.checked)}
                  className="rounded border-border"
                />
                <label htmlFor="criticalChk" className="text-xs font-semibold text-foreground cursor-pointer">
                  Mark on Critical Path (Flagged for delay alerts)
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-xs rounded-lg border border-border hover:bg-secondary cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] font-bold cursor-pointer shadow-md">Add Task</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
