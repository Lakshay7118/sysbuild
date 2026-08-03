'use client';

import React, { useEffect, useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { Calendar, AlertCircle } from 'lucide-react';

function listFrom(payload: any): any[] { return Array.isArray(payload?.data) ? payload.data : Array.isArray(payload) ? payload : Array.isArray(payload?.data?.data) ? payload.data.data : []; }

export default function CalendarPage() {
  const [events, setEvents] = useState<any[]>([]); const [error, setError] = useState('');
  useEffect(() => {
    fetch('/api/projects?limit=100').then(async (response) => { const projectsPayload = await response.json(); if (!response.ok || projectsPayload?.success === false) throw new Error('Failed to load projects for calendar'); const projects = listFrom(projectsPayload); const milestonePayloads = await Promise.all(projects.map((project) => fetch(`/api/milestones?projectId=${encodeURIComponent(project.id)}`).then((res) => res.json()))); const milestones = milestonePayloads.flatMap((payload, index) => listFrom(payload).map((milestone) => ({ id: milestone.id, title: milestone.title, category: 'Milestone', date: milestone.dueDate, project: projects[index]?.name }))); setEvents(milestones.filter((event) => event.date)); }).catch((err: any) => setError(err.message));
  }, []);
  return <div className="space-y-6 text-left"><PageHeader title="Project Calendar & Schedules" description="Milestone dates loaded from active backend projects." />{error && <div className="flex items-center gap-2 border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-600"><AlertCircle className="h-4 w-4" />{error}</div>}<div className="rounded-xl border border-border bg-card p-5"><div className="mb-4 flex items-center gap-2 font-bold"><Calendar className="h-4 w-4 text-primary" />Backend milestone schedule</div><div className="space-y-2">{events.map((event) => <div key={event.id} className="flex items-center justify-between rounded border border-border p-3 text-xs"><span className="font-semibold">{event.title}<span className="ml-2 text-muted-foreground">{event.project}</span></span><span className="text-muted-foreground">{event.date}</span></div>)}{!error && events.length === 0 && <div className="p-8 text-center text-xs text-muted-foreground">No backend milestone events found.</div>}</div></div></div>;
}
