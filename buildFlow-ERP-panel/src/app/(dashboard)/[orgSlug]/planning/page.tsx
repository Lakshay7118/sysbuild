'use client';

import React, { useState } from 'react';
import { useErpStore } from '@/store/useErpStore';
import { useParams } from 'next/navigation';
import { PageHeader } from '@/components/layout/page-header';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  CalendarDays,
  LayoutGrid,
  ListTodo,
  Plus,
  User,
  Calendar,
  X,
  PlusCircle,
  Clock,
  ArrowRight,
  TrendingUp,
  AlertCircle
} from 'lucide-react';
import { cn } from '@/lib/utils';

const taskSchema = z.object({
  title: z.string().min(1, 'Task title is required').max(100),
  description: z.string().min(1, 'Description is required').max(300),
  assignee: z.string().min(1, 'Assignee is required'),
  status: z.enum(['TODO', 'IN_PROGRESS', 'REVIEW', 'DONE']),
  startDate: z.string().min(10, 'Start date is required'),
  endDate: z.string().min(10, 'End date is required'),
  isCriticalPath: z.boolean(),
});

type TaskFormValues = z.infer<typeof taskSchema>;

export default function PlanningPage() {
  const params = useParams();
  const {
    projects,
    planningTasks,
    activeProjectId,
    addTask,
    updateTask,
    deleteTask,
    updateProject
  } = useErpStore();

  const [activeTab, setActiveTab] = useState<'gantt' | 'kanban' | 'milestones'>('gantt');
  const [modalOpen, setModalOpen] = useState(false);

  const currentProject = projects.find((p) => p.id === activeProjectId);
  const projectTasks = planningTasks.filter((t) => t.projectId === activeProjectId);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting }
  } = useForm<TaskFormValues>({
    resolver: zodResolver(taskSchema),
    defaultValues: { title: '', description: '', assignee: '', status: 'TODO', startDate: '', endDate: '', isCriticalPath: false }
  });

  const onSubmit = (data: TaskFormValues) => {
    addTask({
      ...data,
      projectId: activeProjectId,
      dependencies: []
    });
    setModalOpen(false);
    reset();
  };

  const handleStatusChange = (id: string, newStatus: 'TODO' | 'IN_PROGRESS' | 'REVIEW' | 'DONE') => {
    updateTask(id, { status: newStatus });
  };

  const handleToggleMilestone = (milestoneId: string) => {
    if (!currentProject) return;
    const updatedMilestones = currentProject.milestones.map((m) =>
      m.id === milestoneId ? { ...m, completed: !m.completed } : m
    );
    // Simple recalculation of project progress based on milestones completed
    const completedCount = updatedMilestones.filter((m) => m.completed).length;
    const totalCount = updatedMilestones.length;
    const progress = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

    updateProject(currentProject.id, {
      milestones: updatedMilestones,
      progress
    });
  };

  return (
    <div className="space-y-6 text-left">
      <PageHeader
        title="Gantt Scheduling & Task Boards"
        description={`Audit structural milestones, map dependencies, and manage daily task pipelines for [${currentProject?.name || 'Project'}].`}
        actions={
          <button
            onClick={() => setModalOpen(true)}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-primary text-primary-foreground hover:bg-primary/95 transition-all shadow-md shadow-primary/10"
          >
            <Plus className="h-4 w-4" />
            <span>Create Task</span>
          </button>
        }
      />

      {/* Tabs selectors */}
      <div className="flex border-b border-border">
        <button
          onClick={() => setActiveTab('gantt')}
          className={cn(
            "flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold border-b-2 transition-all",
            activeTab === 'gantt' ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          <CalendarDays className="h-4 w-4" />
          <span>Gantt Chart</span>
        </button>
        <button
          onClick={() => setActiveTab('kanban')}
          className={cn(
            "flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold border-b-2 transition-all",
            activeTab === 'kanban' ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          <LayoutGrid className="h-4 w-4" />
          <span>Task Board (Kanban)</span>
        </button>
        <button
          onClick={() => setActiveTab('milestones')}
          className={cn(
            "flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold border-b-2 transition-all",
            activeTab === 'milestones' ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          <ListTodo className="h-4 w-4" />
          <span>Project Milestones</span>
        </button>
      </div>

      {/* Tab Contents */}
      {projectTasks.length === 0 && activeTab !== 'milestones' ? (
        <div className="py-20 text-center border border-dashed border-border rounded-xl bg-card">
          <CalendarDays className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
          <h3 className="text-sm font-bold text-foreground">No Tasks Registered</h3>
          <p className="text-xs text-muted-foreground mt-1">Add tasks to populate Gantt and Kanban boards.</p>
        </div>
      ) : (
        <>
          {/* Gantt Chart View */}
          {activeTab === 'gantt' && (
            <div className="p-6 rounded-xl border border-border bg-card shadow-md space-y-6 overflow-hidden">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="flex items-center gap-2"><Clock className="h-4 w-4 text-primary" /> Visual Scheduling Timeline</span>
                <span className="flex items-center gap-1.5"><AlertCircle className="h-4 w-4 text-red-500" /> Critical Path Highlighted</span>
              </div>

              {/* Gantt Bar list */}
              <div className="space-y-4">
                {projectTasks.map((t) => (
                  <div key={t.id} className="grid grid-cols-6 items-center gap-4 text-xs">
                    <div className="col-span-2 text-left">
                      <div className="font-bold text-foreground flex items-center gap-1.5">
                        <span className={cn("h-2 w-2 rounded-full", t.isCriticalPath ? "bg-red-500" : "bg-primary")} />
                        {t.title}
                      </div>
                      <span className="text-[10px] text-muted-foreground mt-0.5 block truncate">Assignee: {t.assignee}</span>
                    </div>

                    {/* Timeline bar representing progress */}
                    <div className="col-span-4 relative h-8 bg-secondary/35 rounded border border-border/80 flex items-center px-4 overflow-hidden">
                      <div
                        className={cn(
                          "absolute h-full top-0 left-0 rounded-r opacity-35",
                          t.isCriticalPath ? "bg-red-500" : "bg-primary"
                        )}
                        style={{ width: t.status === 'DONE' ? '100%' : t.status === 'IN_PROGRESS' ? '50%' : '5%' }}
                      />
                      <span className="relative font-semibold text-[10px] text-muted-foreground truncate">
                        {t.startDate} to {t.endDate} • {t.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Kanban Board View */}
          {activeTab === 'kanban' && (
            <div className="grid gap-6 sm:grid-cols-4">
              {(['TODO', 'IN_PROGRESS', 'REVIEW', 'DONE'] as const).map((status) => {
                const tasks = projectTasks.filter((t) => t.status === status);
                return (
                  <div key={status} className="p-4 rounded-xl border border-border bg-card/50 flex flex-col min-h-[350px]">
                    <div className="flex items-center justify-between border-b border-border pb-2 mb-3">
                      <h4 className="text-xs font-bold text-foreground uppercase tracking-wide">{status}</h4>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-secondary text-muted-foreground">
                        {tasks.length}
                      </span>
                    </div>

                    <div className="flex-1 space-y-3 overflow-y-auto">
                      {tasks.map((t) => (
                        <div key={t.id} className="p-3.5 rounded-lg border border-border bg-card text-left space-y-2 relative group hover:border-primary/20 transition-all">
                          <h5 className="font-bold text-foreground line-clamp-1">{t.title}</h5>
                          <p className="text-[10px] text-muted-foreground line-clamp-2 leading-relaxed">{t.description}</p>
                          
                          <div className="flex items-center justify-between text-[9px] text-muted-foreground pt-1.5 border-t border-border/60">
                            <span className="flex items-center gap-1"><User className="h-3 w-3" /> {t.assignee}</span>
                            <span className={cn("px-1 py-0.2 rounded font-bold text-[8px]", t.isCriticalPath ? "bg-red-500/10 text-red-400 border border-red-500/10" : "bg-primary/10 text-primary border border-primary/10")}>
                              {t.isCriticalPath ? 'CRITICAL' : 'CIVIL'}
                            </span>
                          </div>

                          {/* Quick stage toggle buttons */}
                          <div className="absolute right-2 top-2 hidden group-hover:flex items-center gap-1 bg-card/85 p-0.5 rounded border border-border">
                            {status !== 'TODO' && (
                              <button
                                onClick={() => handleStatusChange(t.id, status === 'IN_PROGRESS' ? 'TODO' : status === 'REVIEW' ? 'IN_PROGRESS' : 'REVIEW')}
                                className="p-0.5 hover:bg-secondary text-muted-foreground"
                                title="Move Left"
                              >
                                &larr;
                              </button>
                            )}
                            {status !== 'DONE' && (
                              <button
                                onClick={() => handleStatusChange(t.id, status === 'TODO' ? 'IN_PROGRESS' : status === 'IN_PROGRESS' ? 'REVIEW' : 'DONE')}
                                className="p-0.5 hover:bg-secondary text-muted-foreground"
                                title="Move Right"
                              >
                                &rarr;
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
          )}

          {/* Milestones checklist view */}
          {activeTab === 'milestones' && (
            <div className="p-6 rounded-xl border border-border bg-card shadow-md space-y-6 text-left">
              <div>
                <h4 className="text-xs font-bold text-foreground">Target Milestones checklist</h4>
                <p className="text-[10px] text-muted-foreground mt-0.5">Toggle completion status to update overall project percentages.</p>
              </div>

              {!currentProject || currentProject.milestones.length === 0 ? (
                <p className="text-xs text-muted-foreground italic">No milestones registered for this project.</p>
              ) : (
                <div className="divide-y divide-border">
                  {currentProject.milestones.map((ms) => (
                    <div key={ms.id} className="flex items-center justify-between py-3">
                      <div className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          checked={ms.completed}
                          onChange={() => handleToggleMilestone(ms.id)}
                          className="h-4.5 w-4.5 text-primary bg-background border-border rounded focus:ring-1 focus:ring-primary"
                        />
                        <div>
                          <div className={cn("text-xs font-bold", ms.completed ? "line-through text-muted-foreground" : "text-foreground")}>
                            {ms.title}
                          </div>
                          <span className="text-[9px] text-muted-foreground/60 mt-0.5 block">Due Target Date: {ms.dueDate}</span>
                        </div>
                      </div>

                      <span className={cn(
                        "text-[9px] font-bold px-2 py-0.5 rounded uppercase border",
                        ms.completed ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20" : "bg-slate-500/10 text-slate-400 border-slate-500/20"
                      )}>
                        {ms.completed ? 'Achieved' : 'Scheduled'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Add Task Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-border bg-card">
              <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                <CalendarDays className="h-4.5 w-4.5 text-primary" />
                Create Planning Task
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-md hover:bg-secondary text-muted-foreground hover:text-foreground transition-all"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="p-5 space-y-4">
              <div className="text-left">
                <label className="text-xs font-semibold text-muted-foreground">Task Title</label>
                <input
                  type="text"
                  placeholder="e.g. Core superstructure slab concrete pour"
                  {...register('title')}
                  className={cn(
                    "w-full px-3 py-2 mt-1.5 text-xs rounded-md border bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary",
                    errors.title ? "border-destructive focus:ring-destructive" : "border-border"
                  )}
                />
              </div>

              <div className="text-left">
                <label className="text-xs font-semibold text-muted-foreground">Description</label>
                <input
                  type="text"
                  placeholder="e.g. Concrete slab cast details and safety shutter checks"
                  {...register('description')}
                  className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="text-left">
                  <label className="text-xs font-semibold text-muted-foreground">Assignee</label>
                  <input
                    type="text"
                    placeholder="e.g. Dave Miller"
                    {...register('assignee')}
                    className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none"
                  />
                </div>

                <div className="text-left">
                  <label className="text-xs font-semibold text-muted-foreground">Status</label>
                  <select
                    {...register('status')}
                    className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                  >
                    <option value="TODO">TODO</option>
                    <option value="IN_PROGRESS">IN_PROGRESS</option>
                    <option value="REVIEW">REVIEW</option>
                    <option value="DONE">DONE</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="text-left">
                  <label className="text-xs font-semibold text-muted-foreground">Start Date</label>
                  <input type="date" {...register('startDate')} className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none" />
                </div>
                <div className="text-left">
                  <label className="text-xs font-semibold text-muted-foreground">End Date</label>
                  <input type="date" {...register('endDate')} className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none" />
                </div>
              </div>

              <div className="flex items-center gap-2 p-3 rounded-lg border border-border bg-secondary/15 text-left">
                <input
                  type="checkbox"
                  id="isCriticalPath"
                  {...register('isCriticalPath')}
                  className="h-4.5 w-4.5 text-primary bg-background border-border rounded focus:ring-1 focus:ring-primary"
                />
                <label htmlFor="isCriticalPath" className="text-xs font-semibold text-foreground">
                  Flag as Critical Path schedule item
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-lg border border-border bg-background hover:bg-secondary text-muted-foreground hover:text-foreground transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-primary text-primary-foreground hover:bg-primary/95 transition-all shadow-md shadow-primary/10"
                >
                  Register Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
