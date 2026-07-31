'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Check,
  ClipboardCheck,
  ClipboardList,
  Cloud,
  CloudRain,
  FileText,
  HardHat,
  Plus,
  RefreshCcw,
  Save,
  ShieldAlert,
  ShieldCheck,
  Sun,
  Wrench,
} from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { SiteOpsProjectSelector } from '@/components/site-operations/project-selector';
import { useSiteOpsProjectStore } from '@/store/siteOpsProject.store';
import { cn } from '@/lib/utils';

type SiteOpsView = 'dpr' | 'diary' | 'work-orders' | 'quality' | 'safety' | 'incidents';

type ApiResponse<T> = {
  success?: boolean;
  data?: T;
  error?: { message?: string };
};

type SiteLog = {
  id: string;
  projectId: string;
  date: string;
  weather?: string | null;
  progressDescription: string;
  laborCount?: number | null;
  status?: string | null;
  safetyScore?: number | null;
  machineryStatus?: string | null;
  notes?: string | null;
};

type IssueTicket = {
  id: string;
  projectId: string;
  title: string;
  description?: string | null;
  severity?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' | string | null;
  status?: string | null;
  resolution?: string | null;
  createdAt?: string;
  resolvedAt?: string | null;
};

type Inspection = {
  id: string;
  projectId: string;
  title: string;
  type?: string | null;
  scheduledAt: string;
  completedAt?: string | null;
  findings?: string | null;
  score?: number | null;
  status?: string | null;
};

type ProjectTask = {
  id: string;
  projectId: string;
  projectName?: string;
  title: string;
  description?: string | null;
  status?: string | null;
  priority?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  isCriticalPath?: boolean | null;
};

const viewConfig: Record<SiteOpsView, { title: string; description: string; icon: React.ElementType }> = {
  dpr: {
    title: 'Daily Progress Reports',
    description: 'Record site progress, labour strength, weather, safety score, and material notes from live project logs.',
    icon: ClipboardList,
  },
  diary: {
    title: 'Site Diary',
    description: 'Capture daily observations and visitor movements as project-scoped site log entries.',
    icon: FileText,
  },
  'work-orders': {
    title: 'Site Work Orders',
    description: 'Assign execution work as project tasks and track delivery status from the same project timeline backend.',
    icon: Wrench,
  },
  quality: {
    title: 'Quality Control',
    description: 'Schedule QA inspections, complete checks, and raise quality NCRs against the selected project.',
    icon: ClipboardCheck,
  },
  safety: {
    title: 'Safety Management',
    description: 'Plan safety inspections and record safety violations through live issue tickets.',
    icon: ShieldCheck,
  },
  incidents: {
    title: 'Incident Reports',
    description: 'Log, review, and resolve site incidents using the operational issue register.',
    icon: ShieldAlert,
  },
};

const weatherOptions = ['Sunny', 'Overcast', 'Rainy', 'Windy'];
const severityOptions = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
const taskStatuses = ['TODO', 'IN_PROGRESS', 'BLOCKED', 'COMPLETED'];

function pickData<T>(json: ApiResponse<T> | any, fallback: T): T {
  return json?.data ?? fallback;
}

async function readApi<T>(url: string, fallback: T): Promise<T> {
  const res = await fetch(url, { cache: 'no-store' });
  const json = await res.json();
  if (!res.ok || json?.success === false) {
    throw new Error(json?.error?.message || `Request failed: ${url}`);
  }
  return pickData<T>(json, fallback);
}

async function writeApi<T>(url: string, method: 'POST' | 'PATCH', body: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  if (!res.ok || json?.success === false) {
    throw new Error(json?.error?.message || 'Request failed');
  }
  return pickData<T>(json, json);
}

function formatDate(value?: string | null) {
  if (!value) return 'Not set';
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(new Date(value));
}

function getProjectName(projects: ReturnType<typeof useSiteOpsProjectStore.getState>['projects'], projectId: string) {
  return projects.find((project) => project.id === projectId)?.name || 'Project';
}

function statusClass(status?: string | null) {
  const normalized = String(status || '').toUpperCase();
  if (['COMPLETED', 'DONE', 'RESOLVED', 'CLOSED', 'NORMAL'].includes(normalized)) return 'bg-emerald-500/10 text-emerald-700 border-emerald-500/20';
  if (['IN_PROGRESS', 'SCHEDULED', 'OPEN'].includes(normalized)) return 'bg-blue-500/10 text-blue-700 border-blue-500/20';
  if (['HIGH', 'CRITICAL', 'BLOCKED', 'DELAYED'].includes(normalized)) return 'bg-red-500/10 text-red-700 border-red-500/20';
  return 'bg-secondary text-muted-foreground border-border';
}

function severityClass(severity?: string | null) {
  const normalized = String(severity || '').toUpperCase();
  if (normalized === 'CRITICAL') return 'bg-red-600 text-white border-red-600';
  if (normalized === 'HIGH') return 'bg-red-500/10 text-red-700 border-red-500/20';
  if (normalized === 'MEDIUM') return 'bg-amber-500/10 text-amber-700 border-amber-500/20';
  return 'bg-emerald-500/10 text-emerald-700 border-emerald-500/20';
}

function taskProgress(status?: string | null) {
  const normalized = String(status || '').toUpperCase();
  if (['COMPLETED', 'DONE'].includes(normalized)) return 100;
  if (normalized === 'IN_PROGRESS') return 55;
  if (normalized === 'BLOCKED') return 25;
  return 0;
}

function WeatherIcon({ weather }: { weather?: string | null }) {
  const normalized = String(weather || '').toLowerCase();
  const Icon = normalized.includes('rain') ? CloudRain : normalized.includes('sun') ? Sun : Cloud;
  return <Icon className="h-4 w-4 text-muted-foreground" />;
}

function EmptyState({ label }: { label: string }) {
  return (
    <div className="border border-dashed border-border rounded-lg p-8 text-center">
      <p className="text-sm font-bold text-foreground">{label}</p>
      <p className="text-xs text-muted-foreground mt-1">New records will appear here after you save them.</p>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="space-y-1.5 text-left">
      <span className="text-[10px] font-bold uppercase text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

function inputClass() {
  return 'w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground outline-none focus:ring-2 focus:ring-primary/20';
}

export function SiteOperationsDesk({ view }: { view: SiteOpsView }) {
  const { selectedProjectId, projects, getSelectedProject } = useSiteOpsProjectStore();
  const [logs, setLogs] = useState<SiteLog[]>([]);
  const [issues, setIssues] = useState<IssueTicket[]>([]);
  const [inspections, setInspections] = useState<Inspection[]>([]);
  const [tasks, setTasks] = useState<ProjectTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<Record<string, string>>({});

  const currentProject = getSelectedProject();
  const isAllProjects = selectedProjectId === 'ALL';
  const realProjects = useMemo(() => projects.filter((project) => project.id !== 'ALL'), [projects]);
  const realProjectIds = useMemo(() => realProjects.map((project) => project.id), [realProjects]);
  const projectNameById = useMemo(() => {
    return projects.reduce<Record<string, string>>((acc, project) => {
      acc[project.id] = project.name;
      return acc;
    }, {});
  }, [projects]);
  const canCreate = !isAllProjects || realProjects.length === 1;
  const targetProjectId = isAllProjects ? realProjects[0]?.id : selectedProjectId;
  const config = viewConfig[view];
  const HeaderIcon = config.icon;

  const scopedLogs = useMemo(() => {
    const scoped = isAllProjects ? logs : logs.filter((log) => log.projectId === selectedProjectId);
    if (view === 'diary') return scoped.filter((log) => ['DIARY', 'VISITOR'].includes(String(log.status || '').toUpperCase()));
    if (view === 'dpr') return scoped.filter((log) => !['DIARY', 'VISITOR'].includes(String(log.status || '').toUpperCase()));
    return scoped;
  }, [isAllProjects, logs, selectedProjectId, view]);

  const qualityIssues = useMemo(() => issues.filter((issue) => issue.title.toUpperCase().startsWith('QUALITY:')), [issues]);
  const safetyIssues = useMemo(() => issues.filter((issue) => issue.title.toUpperCase().startsWith('SAFETY:')), [issues]);
  const incidentIssues = useMemo(() => issues.filter((issue) => {
    const title = issue.title.toUpperCase();
    return title.startsWith('INCIDENT:') || (!title.startsWith('QUALITY:') && !title.startsWith('SAFETY:'));
  }), [issues]);
  const qualityInspections = useMemo(() => inspections.filter((item) => String(item.type || '').toUpperCase() === 'QUALITY'), [inspections]);
  const safetyInspections = useMemo(() => inspections.filter((item) => String(item.type || '').toUpperCase() === 'SAFETY'), [inspections]);

  const projectQuery = useMemo(
    () => isAllProjects ? '' : `?projectId=${encodeURIComponent(selectedProjectId)}`,
    [isAllProjects, selectedProjectId]
  );
  const scoredInspections = useMemo(() => inspections.filter((item) => typeof item.score === 'number'), [inspections]);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [logRows, issueRows, inspectionRows] = await Promise.all([
        readApi<SiteLog[]>(`/api/site-operations/logs${projectQuery}`, []),
        readApi<IssueTicket[]>(`/api/site-operations/issues${projectQuery}`, []),
        readApi<Inspection[]>(`/api/site-operations/inspections${projectQuery}`, []),
      ]);

      setLogs(logRows);
      setIssues(issueRows);
      setInspections(inspectionRows);

      if (view === 'work-orders') {
        const taskProjectIds = isAllProjects ? realProjectIds : [selectedProjectId];
        const taskGroups = await Promise.all(taskProjectIds.map(async (projectId) => {
          const rows = await readApi<ProjectTask[]>(`/api/tasks?projectId=${encodeURIComponent(projectId)}`, []);
          return rows.map((task) => ({ ...task, projectName: projectNameById[projectId] || 'Project', projectId }));
        }));
        setTasks(taskGroups.flat());
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load site operations data');
    } finally {
      setLoading(false);
    }
  }, [isAllProjects, projectNameById, projectQuery, realProjectIds, selectedProjectId, view]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function updateForm(key: string, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function submitDpr(e: React.FormEvent) {
    e.preventDefault();
    if (!targetProjectId) return setError('Select a project before saving a DPR.');
    setSaving(true);
    try {
      await writeApi('/api/site-operations/logs', 'POST', {
        projectId: targetProjectId,
        date: new Date().toISOString(),
        weather: form.weather || 'Sunny',
        progressDescription: form.workDone,
        laborCount: Number(form.laborCount || 0),
        safetyScore: Number(form.safetyScore || 0),
        machineryStatus: form.machineryStatus || undefined,
        status: form.delayDesc ? 'DELAYED' : 'NORMAL',
        notes: [
          form.cementUsed ? `Cement used: ${form.cementUsed} bags` : '',
          form.rebarUsed ? `Rebar used: ${form.rebarUsed} MT` : '',
          form.delayDesc ? `Delay: ${form.delayDesc}` : '',
        ].filter(Boolean).join('\n') || undefined,
      });
      setForm({});
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Failed to save DPR');
    } finally {
      setSaving(false);
    }
  }

  async function submitDiary(e: React.FormEvent) {
    e.preventDefault();
    if (!targetProjectId) return setError('Select a project before saving a diary entry.');
    setSaving(true);
    try {
      await writeApi('/api/site-operations/logs', 'POST', {
        projectId: targetProjectId,
        date: new Date().toISOString(),
        weather: form.weather || undefined,
        progressDescription: form.notes || 'Daily site diary entry',
        laborCount: 0,
        status: form.visitorName ? 'VISITOR' : 'DIARY',
        notes: [
          form.visitorName ? `Visitor: ${form.visitorName}` : '',
          form.visitorCompany ? `Company: ${form.visitorCompany}` : '',
          form.visitorPurpose ? `Purpose: ${form.visitorPurpose}` : '',
        ].filter(Boolean).join('\n') || undefined,
      });
      setForm({});
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Failed to save diary entry');
    } finally {
      setSaving(false);
    }
  }

  async function submitTask(e: React.FormEvent) {
    e.preventDefault();
    if (!targetProjectId) return setError('Select a project before creating a work order.');
    setSaving(true);
    try {
      await writeApi('/api/tasks', 'POST', {
        projectId: targetProjectId,
        title: form.title,
        description: form.description,
        priority: form.priority || 'MEDIUM',
        status: 'TODO',
        startDate: new Date().toISOString(),
        endDate: form.endDate ? new Date(form.endDate).toISOString() : undefined,
        isCriticalPath: form.isCriticalPath === 'true',
      });
      setForm({});
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Failed to create work order');
    } finally {
      setSaving(false);
    }
  }

  async function submitInspection(type: 'QUALITY' | 'SAFETY', e: React.FormEvent) {
    e.preventDefault();
    if (!targetProjectId) return setError('Select a project before scheduling an inspection.');
    setSaving(true);
    try {
      await writeApi('/api/site-operations/inspections', 'POST', {
        projectId: targetProjectId,
        title: form.inspectionTitle,
        type,
        scheduledAt: form.scheduledAt ? new Date(form.scheduledAt).toISOString() : new Date().toISOString(),
        score: form.score ? Number(form.score) : undefined,
        findings: form.findings || undefined,
      });
      setForm({});
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Failed to schedule inspection');
    } finally {
      setSaving(false);
    }
  }

  async function submitIssue(prefix: 'QUALITY' | 'SAFETY' | 'INCIDENT', e: React.FormEvent) {
    e.preventDefault();
    if (!targetProjectId) return setError('Select a project before logging an issue.');
    setSaving(true);
    try {
      await writeApi('/api/site-operations/issues', 'POST', {
        projectId: targetProjectId,
        title: `${prefix}: ${form.issueTitle}`,
        description: form.issueDescription,
        severity: form.severity || 'MEDIUM',
      });
      setForm({});
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Failed to log issue');
    } finally {
      setSaving(false);
    }
  }

  async function updateTaskStatus(id: string, status: string) {
    setSaving(true);
    try {
      await writeApi('/api/tasks', 'PATCH', { id, status });
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Failed to update work order');
    } finally {
      setSaving(false);
    }
  }

  async function completeInspection(id: string) {
    setSaving(true);
    try {
      await writeApi(`/api/site-operations/inspections/${id}/complete`, 'PATCH', {
        findings: form.findings || 'Inspection completed from site operations.',
        score: form.score ? Number(form.score) : undefined,
      });
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Failed to complete inspection');
    } finally {
      setSaving(false);
    }
  }

  async function resolveIssue(id: string) {
    setSaving(true);
    try {
      await writeApi(`/api/site-operations/issues/${id}/resolve`, 'PATCH', {
        resolution: 'Resolved from site operations dashboard.',
      });
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Failed to resolve issue');
    } finally {
      setSaving(false);
    }
  }

  const renderProjectNotice = () => (
    !canCreate && (
      <div className="rounded-lg border border-amber-500/20 bg-amber-500/10 px-3 py-2 text-xs text-amber-700">
        Select one project to create a new record. All Projects is for review only.
      </div>
    )
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={config.title}
        description={config.description}
        actions={
          <div className="flex items-center gap-2">
            <SiteOpsProjectSelector />
            <button
              type="button"
              onClick={loadData}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground hover:text-foreground"
              title="Refresh"
            >
              <RefreshCcw className={cn('h-4 w-4', loading && 'animate-spin')} />
            </button>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-border bg-card p-4">
          <div className="flex items-center gap-2 text-xs font-bold text-muted-foreground uppercase">
            <HeaderIcon className="h-4 w-4" />
            Active Scope
          </div>
          <p className="mt-2 text-lg font-black text-foreground">{currentProject.name}</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <div className="text-xs font-bold text-muted-foreground uppercase">Open Issues</div>
          <p className="mt-2 text-lg font-black text-foreground">{issues.filter((issue) => String(issue.status || '').toUpperCase() === 'OPEN').length}</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <div className="text-xs font-bold text-muted-foreground uppercase">Inspection Average</div>
          <p className="mt-2 text-lg font-black text-foreground">
            {scoredInspections.length
              ? `${Math.round(scoredInspections.reduce((sum, item) => sum + Number(item.score || 0), 0) / scoredInspections.length)}%`
              : 'No scores'}
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-700">
          {error}
        </div>
      )}

      {view === 'dpr' && (
        <div className="grid gap-5 lg:grid-cols-[360px_1fr]">
          <form onSubmit={submitDpr} className="rounded-lg border border-border bg-card p-4 space-y-3">
            <div className="flex items-center gap-2 text-sm font-black text-foreground"><Plus className="h-4 w-4" /> New DPR</div>
            {renderProjectNotice()}
            <Field label="Weather">
              <select className={inputClass()} value={form.weather || 'Sunny'} onChange={(e) => updateForm('weather', e.target.value)}>
                {weatherOptions.map((item) => <option key={item}>{item}</option>)}
              </select>
            </Field>
            <Field label="Work Done">
              <textarea required className={inputClass()} rows={4} value={form.workDone || ''} onChange={(e) => updateForm('workDone', e.target.value)} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Labour"><input required className={inputClass()} type="number" min="0" value={form.laborCount || ''} onChange={(e) => updateForm('laborCount', e.target.value)} /></Field>
              <Field label="Safety Score"><input className={inputClass()} type="number" min="0" max="100" value={form.safetyScore || ''} onChange={(e) => updateForm('safetyScore', e.target.value)} /></Field>
              <Field label="Cement Bags"><input className={inputClass()} type="number" min="0" value={form.cementUsed || ''} onChange={(e) => updateForm('cementUsed', e.target.value)} /></Field>
              <Field label="Rebar MT"><input className={inputClass()} type="number" min="0" value={form.rebarUsed || ''} onChange={(e) => updateForm('rebarUsed', e.target.value)} /></Field>
            </div>
            <Field label="Machinery Status"><input className={inputClass()} value={form.machineryStatus || ''} onChange={(e) => updateForm('machineryStatus', e.target.value)} /></Field>
            <Field label="Delay Notes"><textarea className={inputClass()} rows={2} value={form.delayDesc || ''} onChange={(e) => updateForm('delayDesc', e.target.value)} /></Field>
            <button disabled={saving || !canCreate} className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0F4C81] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"><Save className="h-4 w-4" /> Save DPR</button>
          </form>
          <RecordList loading={loading} empty="No DPR records found.">
            {scopedLogs.map((log) => (
              <div key={log.id} className="rounded-lg border border-border bg-card p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-sm font-black text-foreground"><WeatherIcon weather={log.weather} /> {getProjectName(projects, log.projectId)}</div>
                  <span className={cn('rounded-full border px-2 py-1 text-[10px] font-black uppercase', statusClass(log.status))}>{log.status || 'LOGGED'}</span>
                </div>
                <p className="mt-2 text-sm text-foreground">{log.progressDescription}</p>
                <div className="mt-3 grid gap-2 text-xs text-muted-foreground sm:grid-cols-4">
                  <span>{formatDate(log.date)}</span>
                  <span>Weather: {log.weather || 'Not set'}</span>
                  <span>Labour: {log.laborCount ?? 0}</span>
                  <span>Safety: {log.safetyScore ?? 'N/A'}</span>
                </div>
                {log.notes && <pre className="mt-3 whitespace-pre-wrap rounded-lg bg-secondary/40 p-3 text-xs text-muted-foreground">{log.notes}</pre>}
              </div>
            ))}
          </RecordList>
        </div>
      )}

      {view === 'diary' && (
        <div className="grid gap-5 lg:grid-cols-[360px_1fr]">
          <form onSubmit={submitDiary} className="rounded-lg border border-border bg-card p-4 space-y-3">
            <div className="flex items-center gap-2 text-sm font-black text-foreground"><FileText className="h-4 w-4" /> New Diary Entry</div>
            {renderProjectNotice()}
            <Field label="Weather">
              <select className={inputClass()} value={form.weather || ''} onChange={(e) => updateForm('weather', e.target.value)}>
                <option value="">Not recorded</option>
                {weatherOptions.map((item) => <option key={item}>{item}</option>)}
              </select>
            </Field>
            <Field label="Daily Notes"><textarea required className={inputClass()} rows={5} value={form.notes || ''} onChange={(e) => updateForm('notes', e.target.value)} /></Field>
            <div className="grid grid-cols-1 gap-3">
              <Field label="Visitor Name"><input className={inputClass()} value={form.visitorName || ''} onChange={(e) => updateForm('visitorName', e.target.value)} /></Field>
              <Field label="Company"><input className={inputClass()} value={form.visitorCompany || ''} onChange={(e) => updateForm('visitorCompany', e.target.value)} /></Field>
              <Field label="Purpose"><input className={inputClass()} value={form.visitorPurpose || ''} onChange={(e) => updateForm('visitorPurpose', e.target.value)} /></Field>
            </div>
            <button disabled={saving || !canCreate} className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0F4C81] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"><Save className="h-4 w-4" /> Save Diary</button>
          </form>
          <RecordList loading={loading} empty="No diary entries found.">
            {scopedLogs.map((log) => (
              <div key={log.id} className="rounded-lg border border-border bg-card p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="text-sm font-black text-foreground">{getProjectName(projects, log.projectId)}</div>
                  <span className={cn('rounded-full border px-2 py-1 text-[10px] font-black uppercase', statusClass(log.status))}>{log.status}</span>
                </div>
                <p className="mt-2 text-sm text-foreground">{log.progressDescription}</p>
                <p className="mt-2 text-xs text-muted-foreground">{formatDate(log.date)} {log.weather ? `· ${log.weather}` : ''}</p>
                {log.notes && <pre className="mt-3 whitespace-pre-wrap rounded-lg bg-secondary/40 p-3 text-xs text-muted-foreground">{log.notes}</pre>}
              </div>
            ))}
          </RecordList>
        </div>
      )}

      {view === 'work-orders' && (
        <div className="grid gap-5 lg:grid-cols-[360px_1fr]">
          <form onSubmit={submitTask} className="rounded-lg border border-border bg-card p-4 space-y-3">
            <div className="flex items-center gap-2 text-sm font-black text-foreground"><Wrench className="h-4 w-4" /> New Work Order</div>
            {renderProjectNotice()}
            <Field label="Task Title"><input required className={inputClass()} value={form.title || ''} onChange={(e) => updateForm('title', e.target.value)} /></Field>
            <Field label="Description"><textarea className={inputClass()} rows={4} value={form.description || ''} onChange={(e) => updateForm('description', e.target.value)} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Priority">
                <select className={inputClass()} value={form.priority || 'MEDIUM'} onChange={(e) => updateForm('priority', e.target.value)}>
                  {['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'].map((item) => <option key={item}>{item}</option>)}
                </select>
              </Field>
              <Field label="Due Date"><input className={inputClass()} type="date" value={form.endDate || ''} onChange={(e) => updateForm('endDate', e.target.value)} /></Field>
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
              <input type="checkbox" checked={form.isCriticalPath === 'true'} onChange={(e) => updateForm('isCriticalPath', String(e.target.checked))} />
              Critical path work
            </label>
            <button disabled={saving || !canCreate} className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0F4C81] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"><Plus className="h-4 w-4" /> Create Work Order</button>
          </form>
          <RecordList loading={loading} empty="No work orders found.">
            {tasks.map((task) => (
              <div key={task.id} className="rounded-lg border border-border bg-card p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-black text-foreground">{task.title}</p>
                    <p className="text-xs text-muted-foreground">{task.projectName || getProjectName(projects, task.projectId)} · Due {formatDate(task.endDate)}</p>
                  </div>
                  <select value={task.status || 'TODO'} onChange={(e) => updateTaskStatus(task.id, e.target.value)} className={cn(inputClass(), 'w-40')}>
                    {taskStatuses.map((status) => <option key={status}>{status}</option>)}
                  </select>
                </div>
                {task.description && <p className="mt-3 text-sm text-muted-foreground">{task.description}</p>}
                <div className="mt-4 h-2 rounded-full bg-secondary">
                  <div className="h-full rounded-full bg-[#0F4C81]" style={{ width: `${taskProgress(task.status)}%` }} />
                </div>
              </div>
            ))}
          </RecordList>
        </div>
      )}

      {view === 'quality' && (
        <InspectionAndIssueView
          loading={loading}
          saving={saving}
          form={form}
          updateForm={updateForm}
          projects={projects}
          inspections={qualityInspections}
          issues={qualityIssues}
          type="QUALITY"
          icon={ClipboardCheck}
          canCreate={canCreate}
          onSubmitInspection={submitInspection}
          onSubmitIssue={submitIssue}
          onCompleteInspection={completeInspection}
          onResolveIssue={resolveIssue}
          notice={renderProjectNotice()}
        />
      )}

      {view === 'safety' && (
        <InspectionAndIssueView
          loading={loading}
          saving={saving}
          form={form}
          updateForm={updateForm}
          projects={projects}
          inspections={safetyInspections}
          issues={safetyIssues}
          type="SAFETY"
          icon={HardHat}
          canCreate={canCreate}
          onSubmitInspection={submitInspection}
          onSubmitIssue={submitIssue}
          onCompleteInspection={completeInspection}
          onResolveIssue={resolveIssue}
          notice={renderProjectNotice()}
        />
      )}

      {view === 'incidents' && (
        <div className="grid gap-5 lg:grid-cols-[360px_1fr]">
          <form onSubmit={(e) => submitIssue('INCIDENT', e)} className="rounded-lg border border-border bg-card p-4 space-y-3">
            <div className="flex items-center gap-2 text-sm font-black text-foreground"><AlertTriangle className="h-4 w-4" /> New Incident</div>
            {renderProjectNotice()}
            <Field label="Incident Title"><input required className={inputClass()} value={form.issueTitle || ''} onChange={(e) => updateForm('issueTitle', e.target.value)} /></Field>
            <Field label="Severity">
              <select className={inputClass()} value={form.severity || 'HIGH'} onChange={(e) => updateForm('severity', e.target.value)}>
                {severityOptions.map((item) => <option key={item}>{item}</option>)}
              </select>
            </Field>
            <Field label="Description"><textarea required className={inputClass()} rows={5} value={form.issueDescription || ''} onChange={(e) => updateForm('issueDescription', e.target.value)} /></Field>
            <button disabled={saving || !canCreate} className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0F4C81] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"><Plus className="h-4 w-4" /> Log Incident</button>
          </form>
          <IssueList title="Incident Register" issues={incidentIssues} projects={projects} loading={loading} empty="No incidents found." onResolveIssue={resolveIssue} />
        </div>
      )}
    </div>
  );
}

function RecordList({ children, loading, empty }: { children: React.ReactNode; loading: boolean; empty: string }) {
  const items = React.Children.toArray(children);
  if (loading) return <div className="rounded-lg border border-border bg-card p-6 text-xs font-bold text-muted-foreground">Loading site operations data...</div>;
  if (items.length === 0) return <EmptyState label={empty} />;
  return <div className="space-y-3">{children}</div>;
}

function InspectionAndIssueView({
  loading,
  saving,
  form,
  updateForm,
  projects,
  inspections,
  issues,
  type,
  icon: Icon,
  canCreate,
  onSubmitInspection,
  onSubmitIssue,
  onCompleteInspection,
  onResolveIssue,
  notice,
}: {
  loading: boolean;
  saving: boolean;
  form: Record<string, string>;
  updateForm: (key: string, value: string) => void;
  projects: ReturnType<typeof useSiteOpsProjectStore.getState>['projects'];
  inspections: Inspection[];
  issues: IssueTicket[];
  type: 'QUALITY' | 'SAFETY';
  icon: React.ElementType;
  canCreate: boolean;
  onSubmitInspection: (type: 'QUALITY' | 'SAFETY', e: React.FormEvent) => void;
  onSubmitIssue: (prefix: 'QUALITY' | 'SAFETY' | 'INCIDENT', e: React.FormEvent) => void;
  onCompleteInspection: (id: string) => void;
  onResolveIssue: (id: string) => void;
  notice: React.ReactNode;
}) {
  return (
    <div className="grid gap-5 lg:grid-cols-[360px_1fr]">
      <div className="space-y-4">
        <form onSubmit={(e) => onSubmitInspection(type, e)} className="rounded-lg border border-border bg-card p-4 space-y-3">
          <div className="flex items-center gap-2 text-sm font-black text-foreground"><Icon className="h-4 w-4" /> Schedule Inspection</div>
          {notice}
          <Field label="Inspection Title"><input required className={inputClass()} value={form.inspectionTitle || ''} onChange={(e) => updateForm('inspectionTitle', e.target.value)} /></Field>
          <Field label="Scheduled Date"><input className={inputClass()} type="datetime-local" value={form.scheduledAt || ''} onChange={(e) => updateForm('scheduledAt', e.target.value)} /></Field>
          <Field label="Findings"><textarea className={inputClass()} rows={3} value={form.findings || ''} onChange={(e) => updateForm('findings', e.target.value)} /></Field>
          <Field label="Score"><input className={inputClass()} type="number" min="0" max="100" value={form.score || ''} onChange={(e) => updateForm('score', e.target.value)} /></Field>
          <button disabled={saving || !canCreate} className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0F4C81] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"><Calendar className="h-4 w-4" /> Schedule</button>
        </form>

        <form onSubmit={(e) => onSubmitIssue(type, e)} className="rounded-lg border border-border bg-card p-4 space-y-3">
          <div className="flex items-center gap-2 text-sm font-black text-foreground"><ShieldAlert className="h-4 w-4" /> Raise {type === 'QUALITY' ? 'NCR' : 'Violation'}</div>
          <Field label="Title"><input required className={inputClass()} value={form.issueTitle || ''} onChange={(e) => updateForm('issueTitle', e.target.value)} /></Field>
          <Field label="Severity">
            <select className={inputClass()} value={form.severity || 'MEDIUM'} onChange={(e) => updateForm('severity', e.target.value)}>
              {severityOptions.map((item) => <option key={item}>{item}</option>)}
            </select>
          </Field>
          <Field label="Description"><textarea required className={inputClass()} rows={4} value={form.issueDescription || ''} onChange={(e) => updateForm('issueDescription', e.target.value)} /></Field>
          <button disabled={saving || !canCreate} className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-xs font-bold text-white disabled:opacity-50"><Plus className="h-4 w-4" /> Raise</button>
        </form>
      </div>

      <div className="space-y-4">
        <RecordList loading={loading} empty={`No ${type.toLowerCase()} inspections found.`}>
          {inspections.map((inspection) => (
            <div key={inspection.id} className="rounded-lg border border-border bg-card p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-black text-foreground">{inspection.title}</p>
                  <p className="text-xs text-muted-foreground">{getProjectName(projects, inspection.projectId)} · {formatDate(inspection.scheduledAt)}</p>
                </div>
                <span className={cn('rounded-full border px-2 py-1 text-[10px] font-black uppercase', statusClass(inspection.status))}>{inspection.status || 'SCHEDULED'}</span>
              </div>
              {inspection.findings && <p className="mt-3 text-sm text-muted-foreground">{inspection.findings}</p>}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
                <span>Score: {inspection.score ?? 'N/A'}</span>
                {String(inspection.status || '').toUpperCase() !== 'COMPLETED' && (
                  <button onClick={() => onCompleteInspection(inspection.id)} className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 font-bold text-foreground hover:bg-secondary">
                    <Check className="h-3.5 w-3.5" /> Complete
                  </button>
                )}
              </div>
            </div>
          ))}
        </RecordList>

        <IssueList
          title={type === 'QUALITY' ? 'NCR Register' : 'Safety Violation Register'}
          issues={issues}
          projects={projects}
          loading={loading}
          empty={`No ${type.toLowerCase()} issues found.`}
          onResolveIssue={onResolveIssue}
        />
      </div>
    </div>
  );
}

function IssueList({
  title,
  issues,
  projects,
  loading,
  empty,
  onResolveIssue,
}: {
  title: string;
  issues: IssueTicket[];
  projects: ReturnType<typeof useSiteOpsProjectStore.getState>['projects'];
  loading: boolean;
  empty: string;
  onResolveIssue: (id: string) => void;
}) {
  if (loading) return <div className="rounded-lg border border-border bg-card p-6 text-xs font-bold text-muted-foreground">Loading issue register...</div>;
  if (issues.length === 0) return <EmptyState label={empty} />;

  return (
    <div className="rounded-lg border border-border bg-card">
      <div className="border-b border-border px-4 py-3 text-sm font-black text-foreground">{title}</div>
      <div className="divide-y divide-border">
        {issues.map((issue) => (
          <div key={issue.id} className="p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-sm font-black text-foreground">{issue.title.replace(/^(QUALITY|SAFETY|INCIDENT):\s*/i, '')}</p>
                <p className="text-xs text-muted-foreground">{getProjectName(projects, issue.projectId)} · {formatDate(issue.createdAt)}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className={cn('rounded-full border px-2 py-1 text-[10px] font-black uppercase', severityClass(issue.severity))}>{issue.severity || 'MEDIUM'}</span>
                <span className={cn('rounded-full border px-2 py-1 text-[10px] font-black uppercase', statusClass(issue.status))}>{issue.status || 'OPEN'}</span>
              </div>
            </div>
            {issue.description && <p className="mt-3 text-sm text-muted-foreground">{issue.description}</p>}
            {issue.resolution && <p className="mt-3 rounded-lg bg-emerald-500/10 p-3 text-xs text-emerald-700">{issue.resolution}</p>}
            {!['RESOLVED', 'CLOSED'].includes(String(issue.status || '').toUpperCase()) && (
              <button onClick={() => onResolveIssue(issue.id)} className="mt-3 inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-xs font-bold text-foreground hover:bg-secondary">
                <Check className="h-3.5 w-3.5" /> Resolve
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
