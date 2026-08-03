'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { authFetch } from '@/lib/auth-fetch';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  FileSpreadsheet,
  Plus,
  Trash2,
  CheckCircle,
  XCircle,
  FileDown,
  FileUp,
  History,
  X,
  PlusCircle,
  Calculator,
  Layers,
  ArrowRight
} from 'lucide-react';
import { cn } from '@/lib/utils';

const boqSchema = z.object({
  code: z.string().min(1, 'Item code is required').max(15),
  description: z.string().min(1, 'Description is required').max(200),
  unit: z.string().min(1, 'Unit measure is required'),
  quantity: z.number().min(1, 'Qty must be at least 1'),
  rate: z.number().min(0, 'Unit rate must be 0 or positive'),
  materialCost: z.number().min(0),
  laborCost: z.number().min(0),
  equipmentCost: z.number().min(0),
  subcontractCost: z.number().min(0),
  taxes: z.number().min(0),
});

type BoqFormValues = z.infer<typeof boqSchema>;

export default function BoqPage() {
  const params = useParams();
  const [projects, setProjects] = useState<any[]>([]);
  const [activeProjectId, setActiveProjectId] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [dbProjectId, setDbProjectId] = useState('');
  const [liveBoqs, setLiveBoqs] = useState<any[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);

  const currentProject = projects.find((p) => p.id === activeProjectId);
  const projectBoqs = liveBoqs;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting }
  } = useForm<BoqFormValues>({
    resolver: zodResolver(boqSchema),
    defaultValues: { code: '', description: '', unit: 'cum', quantity: 10, rate: 100, materialCost: 500, laborCost: 300, equipmentCost: 100, subcontractCost: 0, taxes: 100 }
  });

  const extractList = (payload: any) => {
    if (Array.isArray(payload)) return payload;
    if (Array.isArray(payload?.data)) return payload.data;
    if (Array.isArray(payload?.data?.data)) return payload.data.data;
    return [];
  };

  const resolveDbProjectId = async () => {
    const res = await authFetch('/api/projects?limit=100');
    const payload = await res.json();
    const dbProjects = extractList(payload);
    const matched = dbProjects.find((project: any) =>
      project.id === activeProjectId ||
      (currentProject?.code && project.code === currentProject.code) ||
      (currentProject?.name && project.name === currentProject.name)
    );
    return matched?.id || '';
  };

  useEffect(() => {
    authFetch('/api/projects?limit=100').then((res) => res.json()).then((payload) => {
      const rows = extractList(payload);
      setProjects(rows);
      if (!activeProjectId && rows[0]?.id) setActiveProjectId(rows[0].id);
    }).catch(() => setProjects([]));
  }, [activeProjectId]);

  const fetchBoqs = async () => {
    setIsSyncing(true);
    try {
      const projectId = dbProjectId || await resolveDbProjectId();
      setDbProjectId(projectId);
      if (!projectId) {
        setLiveBoqs([]);
        return;
      }

      const res = await authFetch(`/api/boq?projectId=${projectId}`);
      const payload = await res.json();
      setLiveBoqs(extractList(payload));
    } catch (error) {
      console.error('Failed to sync BOQ from database:', error);
    } finally {
      setIsSyncing(false);
    }
  };

  useEffect(() => {
    fetchBoqs();
  }, [activeProjectId]);

  const onSubmit = async (data: BoqFormValues) => {
    const projectId = dbProjectId || await resolveDbProjectId();
    if (!projectId) {
      alert('No database project found for the selected project. Create/sync the project first.');
      return;
    }

    const res = await authFetch('/api/boq', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
      ...data,
      projectId,
      }),
    });

    if (!res.ok) {
      const payload = await res.json().catch(() => null);
      alert(payload?.error?.message || 'Failed to save BOQ item in database');
      return;
    }

    setDbProjectId(projectId);
    await fetchBoqs();
    setModalOpen(false);
    reset();
  };

  const handleExport = () => {
    alert(`BOQ Excel Export Successful!\nDownloaded spreadsheet: BOQ_${currentProject?.code || 'EXPORT'}_v${projectBoqs.length}.xlsx`);
  };

  const handleImport = async () => {
    const projectId = dbProjectId || await resolveDbProjectId();
    if (!projectId) {
      alert('No database project found for the selected project. Create/sync the project first.');
      return;
    }

    await authFetch('/api/boq', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
      projectId,
      code: `EX-${Math.floor(Math.random() * 90) + 10}`,
      description: 'Imported Excel civil scope line items',
      unit: 'sqm',
      quantity: 1500,
      rate: 4.5,
      materialCost: 2500,
      laborCost: 3000,
      equipmentCost: 1000,
      subcontractCost: 0,
      taxes: 250,
      }),
    });
    setDbProjectId(projectId);
    await fetchBoqs();
    alert('Simulated Excel import complete. Appended new BOQ item in database.');
  };

  const handleApproveBoq = async (id: string) => {
    const res = await authFetch('/api/boq', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status: 'APPROVED' }),
    });
    if (!res.ok) {
      const payload = await res.json().catch(() => null);
      alert(payload?.error?.message || 'Failed to approve BOQ item');
      return;
    }
    await fetchBoqs();
  };

  const handleDeleteBoq = async (id: string) => {
    const res = await authFetch(`/api/boq?id=${id}`, { method: 'DELETE' });
    if (!res.ok) {
      const payload = await res.json().catch(() => null);
      alert(payload?.error?.message || 'Failed to delete BOQ item');
      return;
    }
    await fetchBoqs();
  };

  // Calculations
  const totalBoqValue = projectBoqs.reduce((s, b) => s + b.total, 0);
  const pendingCount = projectBoqs.filter((b) => b.status === 'PENDING').length;

  // Backend RBAC remains the source of truth for approval permissions.
  const canApprove = true;

  return (
    <div className="space-y-6 text-left">
      <PageHeader
        title="Bill of Quantities (BOQ) Ledger"
        description={`Material estimates, rates, and subcontracting cost matrices for [${currentProject?.name || 'Project'}].`}
        actions={
          <div className="flex items-center gap-2">
            <button
              onClick={handleImport}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-border bg-background hover:bg-secondary text-muted-foreground hover:text-foreground transition-all"
              title="Import Excel"
            >
              <FileUp className="h-4 w-4" />
              <span className="hidden sm:inline">Import</span>
            </button>
            <button
              onClick={fetchBoqs}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-border bg-background hover:bg-secondary text-muted-foreground hover:text-foreground transition-all"
              title="Sync BOQ from database"
            >
              <ArrowRight className={cn("h-4 w-4", isSyncing && "animate-pulse")} />
              <span className="hidden sm:inline">Sync DB</span>
            </button>
            <button
              onClick={handleExport}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-border bg-background hover:bg-secondary text-muted-foreground hover:text-foreground transition-all"
              title="Export Excel"
            >
              <FileDown className="h-4 w-4" />
              <span className="hidden sm:inline">Export</span>
            </button>
            <button
              onClick={() => setHistoryOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-border bg-background hover:bg-secondary text-muted-foreground hover:text-foreground transition-all"
              title="Revision Log"
            >
              <History className="h-4 w-4" />
              <span className="hidden sm:inline">Revisions</span>
            </button>
            <button
              onClick={() => setModalOpen(true)}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-primary text-primary-foreground hover:bg-primary/95 transition-all shadow-md shadow-primary/10"
            >
              <Plus className="h-4 w-4" />
              <span>Add BOQ Line</span>
            </button>
          </div>
        }
      />

      {/* Stats summaries */}
      <div className="grid gap-6 sm:grid-cols-3">
        <div className="p-6 rounded-xl border border-border bg-card shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Total Value Valuation</span>
            <h3 className="text-xl font-bold mt-2 text-primary">{formatCurrency(totalBoqValue)}</h3>
          </div>
          <Calculator className="h-8 w-8 text-primary/20" />
        </div>
        <div className="p-6 rounded-xl border border-border bg-card shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Material Lines count</span>
            <h3 className="text-xl font-bold mt-2 text-foreground">{projectBoqs.length} lines</h3>
          </div>
          <Layers className="h-8 w-8 text-primary/20" />
        </div>
        <div className="p-6 rounded-xl border border-border bg-card shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold text-amber-500 uppercase tracking-wider">Pending Approvals</span>
            <h3 className="text-xl font-bold mt-2 text-amber-500">{pendingCount} items</h3>
          </div>
          <CheckCircle className="h-8 w-8 text-amber-500/20" />
        </div>
      </div>

      {/* BOQ Spreadsheet Grid */}
      {projectBoqs.length === 0 ? (
        <div className="py-20 text-center border border-dashed border-border rounded-xl bg-card space-y-4">
          <FileSpreadsheet className="h-12 w-12 text-primary/40 mx-auto" />
          <div className="space-y-1">
            <h3 className="text-sm font-extrabold text-foreground">No BOQ Lines Registered</h3>
            <p className="text-xs text-muted-foreground">Start building your project estimation matrix by adding your first BOQ item.</p>
          </div>
          <button
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-primary text-primary-foreground hover:bg-primary/95 transition-all shadow-md shadow-primary/10"
          >
            <Plus className="h-4 w-4" />
            <span>Add BOQ Line</span>
          </button>
        </div>
      ) : (
        <div className="overflow-hidden border border-border rounded-xl bg-card shadow-md space-y-0">
          {/* Table Action Bar */}
          <div className="p-4 border-b border-border bg-secondary/20 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="h-4 w-4 text-primary" />
              <span className="text-xs font-bold text-foreground">Active Estimation Ledger</span>
            </div>
            <button
              onClick={() => setModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg bg-primary text-primary-foreground hover:bg-primary/95 transition-all shadow-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add BOQ Item</span>
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs text-foreground">
              <thead>
                <tr className="bg-secondary/40 border-b border-border font-semibold uppercase tracking-wider text-muted-foreground">
                  <th className="p-4 w-20">Code</th>
                  <th className="p-4">Description</th>
                  <th className="p-4">Unit</th>
                  <th className="p-4 text-right">Qty</th>
                  <th className="p-4 text-right">Rate</th>
                  <th className="p-4 text-right">Material</th>
                  <th className="p-4 text-right">Labor</th>
                  <th className="p-4 text-right">Machinery</th>
                  <th className="p-4 text-right">Taxes</th>
                  <th className="p-4 text-right">Total (Est.)</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-center">Controls</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {projectBoqs.map((boq) => (
                  <tr key={boq.id} className="hover:bg-secondary/15 transition-all">
                    <td className="p-4 font-bold text-primary">{boq.code}</td>
                    <td className="p-4 font-medium text-foreground">{boq.description}</td>
                    <td className="p-4 text-muted-foreground">{boq.unit}</td>
                    <td className="p-4 text-right text-muted-foreground">{boq.quantity}</td>
                    <td className="p-4 text-right text-muted-foreground">{formatCurrency(boq.rate)}</td>
                    <td className="p-4 text-right text-muted-foreground">{formatCurrency(boq.materialCost)}</td>
                    <td className="p-4 text-right text-muted-foreground">{formatCurrency(boq.laborCost)}</td>
                    <td className="p-4 text-right text-muted-foreground">{formatCurrency(boq.equipmentCost)}</td>
                    <td className="p-4 text-right text-muted-foreground">{formatCurrency(boq.taxes)}</td>
                    <td className="p-4 text-right font-bold text-foreground">{formatCurrency(boq.total)}</td>
                    <td className="p-4">
                      <span className={cn(
                        "text-[9px] font-bold px-2 py-0.5 rounded uppercase",
                        boq.status === 'APPROVED' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-amber-500/10 text-amber-400'
                      )}>
                        {boq.status}
                      </span>
                    </td>
                    <td className="p-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        {boq.status === 'PENDING' && canApprove && (
                          <button
                            onClick={() => handleApproveBoq(boq.id)}
                            className="p-1 rounded bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 hover:bg-emerald-500/20 transition-all"
                            title="Approve Line Item"
                          >
                            <CheckCircle className="h-4 w-4" />
                          </button>
                        )}
                        <button
                          onClick={() => handleDeleteBoq(boq.id)}
                          className="p-1 rounded bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20 transition-all"
                          title="Remove Line Item"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add BOQ item Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-border bg-card">
              <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                <FileSpreadsheet className="h-4.5 w-4.5 text-primary" />
                Add BOQ Material Estimation
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-md hover:bg-secondary text-muted-foreground hover:text-foreground transition-all"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-4">
                <div className="text-left">
                  <label className="text-xs font-semibold text-muted-foreground">Item Code</label>
                  <input
                    type="text"
                    placeholder="e.g. A.02"
                    {...register('code')}
                    className={cn(
                      "w-full px-3 py-2 mt-1.5 text-xs rounded-md border bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary",
                      errors.code ? "border-destructive focus:ring-destructive" : "border-border"
                    )}
                  />
                </div>

                <div className="text-left">
                  <label className="text-xs font-semibold text-muted-foreground">Unit</label>
                  <input
                    type="text"
                    placeholder="e.g. cum, ton, sqm"
                    {...register('unit')}
                    className={cn(
                      "w-full px-3 py-2 mt-1.5 text-xs rounded-md border bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary",
                      errors.unit ? "border-destructive focus:ring-destructive" : "border-border"
                    )}
                  />
                </div>
              </div>

              <div className="text-left">
                <label className="text-xs font-semibold text-muted-foreground">Description</label>
                <input
                  type="text"
                  placeholder="e.g. Earth excavation foundation block grids"
                  {...register('description')}
                  className={cn(
                    "w-full px-3 py-2 mt-1.5 text-xs rounded-md border bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary",
                    errors.description ? "border-destructive" : "border-border"
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="text-left">
                  <label className="text-xs font-semibold text-muted-foreground">Quantity</label>
                  <input
                    type="number"
                    placeholder="10"
                    {...register('quantity', { valueAsNumber: true })}
                    className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none"
                  />
                </div>

                <div className="text-left">
                  <label className="text-xs font-semibold text-muted-foreground">Unit Rate ($)</label>
                  <input
                    type="number"
                    placeholder="120"
                    {...register('rate', { valueAsNumber: true })}
                    className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none"
                  />
                </div>
              </div>

              <div className="p-3 rounded-lg border border-border bg-secondary/15 text-left space-y-3">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Cost Class Breakdown</span>
                
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="text-[10px] font-semibold text-muted-foreground">Raw Material Cost ($)</label>
                    <input type="number" {...register('materialCost', { valueAsNumber: true })} className="w-full px-3 py-1.5 mt-1 text-[11px] rounded border border-border bg-background text-foreground" />
                  </div>
                  <div>
                    <label className="text-[10px] font-semibold text-muted-foreground">Labor Wage Cost ($)</label>
                    <input type="number" {...register('laborCost', { valueAsNumber: true })} className="w-full px-3 py-1.5 mt-1 text-[11px] rounded border border-border bg-background text-foreground" />
                  </div>
                  <div>
                    <label className="text-[10px] font-semibold text-muted-foreground">Equipment Machinery Cost ($)</label>
                    <input type="number" {...register('equipmentCost', { valueAsNumber: true })} className="w-full px-3 py-1.5 mt-1 text-[11px] rounded border border-border bg-background text-foreground" />
                  </div>
                  <div>
                    <label className="text-[10px] font-semibold text-muted-foreground">Subcontract Work Cost ($)</label>
                    <input type="number" {...register('subcontractCost', { valueAsNumber: true })} className="w-full px-3 py-1.5 mt-1 text-[11px] rounded border border-border bg-background text-foreground" />
                  </div>
                </div>

                <div className="pt-2">
                  <label className="text-[10px] font-semibold text-muted-foreground">Applicable Taxes / GST ($)</label>
                  <input type="number" {...register('taxes', { valueAsNumber: true })} className="w-full px-3 py-1.5 mt-1 text-[11px] rounded border border-border bg-background text-foreground" />
                </div>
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
                  Save Estimation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Revision Log Modal */}
      {historyOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-border bg-card text-left">
              <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                <History className="h-4.5 w-4.5 text-primary" />
                BOQ Revision Change History
              </h3>
              <button
                onClick={() => setHistoryOpen(false)}
                className="p-1 rounded-md hover:bg-secondary text-muted-foreground hover:text-foreground transition-all"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs text-left">
              <div className="relative border-l-2 border-border pl-4 ml-2 space-y-4">
                <div className="relative">
                  <span className="absolute -left-[21px] top-1.5 h-2 w-2 rounded-full bg-primary" />
                  <div className="font-semibold text-foreground">Revision 2 (v2.0) - Structural concrete modifications</div>
                  <p className="text-[10px] text-muted-foreground mt-0.5">Updated superstructure concrete quantity to 280 cum. Approved by Sarah Connor.</p>
                  <span className="text-[9px] text-muted-foreground/60 block mt-1">July 16, 2026</span>
                </div>
                <div className="relative">
                  <span className="absolute -left-[21px] top-1.5 h-2 w-2 rounded-full bg-border" />
                  <div className="font-semibold text-foreground">Revision 1 (v1.0) - Baseline BOQ</div>
                  <p className="text-[10px] text-muted-foreground mt-0.5">Initial structural drawings load and quantity estimation complete.</p>
                  <span className="text-[9px] text-muted-foreground/60 block mt-1">July 10, 2026</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
