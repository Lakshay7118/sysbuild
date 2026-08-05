'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { 
  Fuel, Plus, Trash2, X
} from 'lucide-react';

interface FuelEntry {
  id: string;
  assetId?: string;
  assetName: string;
  projectId?: string;
  projectName?: string;
  date: string;
  liters: number;
  costPerLiter: number;
  totalCost: number;
  odometerOrHours: number;
  loggedBy: string;
  notes?: string;
}

interface ResourceOption {
  id: string;
  name: string;
  category?: string;
}

interface ProjectOption {
  id: string;
  name: string;
}

export default function FuelLogsPage() {
  const [logs, setLogs] = useState<FuelEntry[]>([]);
  const [availableAssets, setAvailableAssets] = useState<ResourceOption[]>([]);
  const [availableProjects, setAvailableProjects] = useState<ProjectOption[]>([]);

  const [modalOpen, setModalOpen] = useState(false);
  const [error, setError] = useState('');
  const [selectedAssetId, setSelectedAssetId] = useState('');
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [liters, setLiters] = useState(0);
  const [costPerLiter, setCostPerLiter] = useState(0);
  const [odometerOrHours, setOdometerOrHours] = useState(0);
  const [loggedBy, setLoggedBy] = useState('');
  const [notes, setNotes] = useState('');

  const fetchFuelLogsAndOptions = async () => {
    try {
      const assetRes = await fetch('/api/resources/assets').catch(() => null);
      if (assetRes && assetRes.ok) {
        const json = await assetRes.json();
        const assetData = json.data || json;
        if (Array.isArray(assetData)) {
          const fetched: ResourceOption[] = assetData.map((item: any) => ({
            id: item.id,
            name: item.name,
            category: item.category,
          }));
          setAvailableAssets(fetched);
        }
      }

      const projRes = await fetch('/api/projects').catch(() => null);
      if (projRes && projRes.ok) {
        const json = await projRes.json();
        const projectData = json.data || json;
        if (Array.isArray(projectData)) {
          const fetched: ProjectOption[] = projectData.map((p: any) => ({
            id: p.id,
            name: p.name || p.title || p.code,
          }));
          setAvailableProjects(fetched);
        }
      }

      const fuelRes = await fetch('/api/resources/fuel-logs').catch(() => null);
      if (fuelRes && fuelRes.ok) {
        const json = await fuelRes.json();
        const data = json.data || json;
        if (Array.isArray(data)) {
          const mapped: FuelEntry[] = data.map((item: any) => ({
            id: item.id,
            assetId: item.assetId,
            assetName: item.asset?.name || 'Asset',
            projectId: item.projectId,
            projectName: item.project?.name || 'Project Site',
            date: new Date(item.logDate).toISOString().split('T')[0],
            liters: Number(item.fuelLiters),
            costPerLiter: Number(item.costPerLiter),
            totalCost: Number(item.totalCost),
            odometerOrHours: item.odometerOrHours || 0,
            loggedBy: item.loggedBy || 'Operator',
            notes: item.notes,
          }));
          setLogs(mapped);
        }
      }
    } catch (err) {
      console.error('Failed to load fuel logs and resource options:', err);
    }
  };

  useEffect(() => {
    fetchFuelLogsAndOptions();
  }, []);

  const openModal = () => {
    setError('');
    if (availableAssets.length > 0 && !selectedAssetId) setSelectedAssetId(availableAssets[0].id);
    if (availableProjects.length > 0 && !selectedProjectId) setSelectedProjectId(availableProjects[0].id);
    setModalOpen(true);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const selectedAsset = availableAssets.find(a => a.id === selectedAssetId) || availableAssets[0];
    try {
      const response = await fetch('/api/resources/fuel-logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
        assetId: selectedAsset?.id,
        projectId: selectedProjectId || undefined,
        logDate: date,
        fuelLiters: liters,
        costPerLiter,
        odometerOrHours,
        loggedBy,
        notes,
        }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) throw new Error(payload?.error?.message || 'Failed to save fuel log');
      await fetchFuelLogsAndOptions();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save fuel log');
      return;
    }

    setModalOpen(false);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this fuel log?')) return;
    const response = await fetch(`/api/resources/fuel-logs/${id}`, { method: 'DELETE' });
    const payload = await response.json().catch(() => null);
    if (!response.ok) { setError(payload?.error?.message || 'Failed to delete fuel log'); return; }
    await fetchFuelLogsAndOptions();
  };

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Fuel Consumption & Efficiency Desk"
        description="Audit fuel fill-ups, track fuel efficiency per machine/vehicle, and calculate project operational fuel expenses."
        actions={
          <button 
            onClick={openModal}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] transition-all shadow-md"
          >
            <Plus className="h-4 w-4" />
            <span>Log Fuel Fill-Up</span>
          </button>
        }
      />
      {error && <div className="border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-600">{error}</div>}

      <div className="overflow-hidden border border-border rounded-xl bg-card shadow-md">
        <table className="w-full border-collapse text-left text-xs text-foreground">
          <thead>
            <tr className="bg-secondary/40 border-b border-border font-semibold uppercase tracking-wider text-muted-foreground">
              <th className="p-4">Asset / Equipment</th>
              <th className="p-4">Project Site</th>
              <th className="p-4">Fill-Up Date</th>
              <th className="p-4 text-right">Liters Filled</th>
              <th className="p-4 text-right">Cost / Liter</th>
              <th className="p-4 text-right">Total Cost</th>
              <th className="p-4 text-right">Odometer / Hours</th>
              <th className="p-4">Logged By</th>
              <th className="p-4">Notes</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {logs.length === 0 && (
              <tr>
                <td colSpan={10} className="p-8 text-center text-muted-foreground font-semibold">
                  No fuel logs found. Log a fill-up against an asset.
                </td>
              </tr>
            )}
            {logs.map((l) => (
              <tr key={l.id} className="hover:bg-secondary/15 transition-all">
                <td className="p-4 font-bold text-foreground flex items-center gap-2">
                  <Fuel className="h-4 w-4 text-amber-500 shrink-0" />
                  <span>{l.assetName}</span>
                </td>
                <td className="p-4 font-semibold text-muted-foreground">{l.projectName || 'General Yard'}</td>
                <td className="p-4">{l.date}</td>
                <td className="p-4 text-right font-black text-foreground">{l.liters} L</td>
                <td className="p-4 text-right font-medium">{formatCurrency(l.costPerLiter)}</td>
                <td className="p-4 text-right font-extrabold text-primary">{formatCurrency(l.totalCost)}</td>
                <td className="p-4 text-right font-mono">{l.odometerOrHours.toLocaleString()}</td>
                <td className="p-4 text-muted-foreground">{l.loggedBy}</td>
                <td className="p-4 text-muted-foreground italic">{l.notes || 'N/A'}</td>
                <td className="p-4 text-right"><button onClick={() => handleDelete(l.id)} title="Delete fuel log" className="p-1.5 rounded hover:bg-red-500/10 text-red-600"><Trash2 className="h-3.5 w-3.5" /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200 text-left">
            <div className="flex items-center justify-between p-5 border-b border-border">
              <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider">Log Fuel Consumption</h3>
              <button onClick={() => setModalOpen(false)} className="p-1 rounded-md hover:bg-secondary text-muted-foreground"><X className="h-4 w-4" /></button>
            </div>
            <form onSubmit={handleCreate} className="p-5 space-y-4">
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase block mb-1">Select Asset / Equipment</label>
                <select 
                  value={selectedAssetId} 
                  onChange={e => setSelectedAssetId(e.target.value)} 
                  required 
                  className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none font-medium"
                >
                  <option value="" disabled>-- Select an Asset --</option>
                  {availableAssets.map((asset) => (
                    <option key={asset.id} value={asset.id}>
                      {asset.name} {asset.category ? `(${asset.category})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase block mb-1">Select Project Site</label>
                <select 
                  value={selectedProjectId} 
                  onChange={e => setSelectedProjectId(e.target.value)} 
                  className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none font-medium"
                >
                  <option value="">General / Unassigned Project</option>
                  {availableProjects.map((proj) => (
                    <option key={proj.id} value={proj.id}>
                      {proj.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase block mb-1">Fill-Up Date</label>
                  <input type="date" value={date} onChange={e => setDate(e.target.value)} required className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase block mb-1">Odometer / Engine Hrs</label>
                  <input type="number" value={odometerOrHours} onChange={e => setOdometerOrHours(Number(e.target.value))} required className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase block mb-1">Fuel Liters</label>
                  <input type="number" value={liters} onChange={e => setLiters(Number(e.target.value))} required className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase block mb-1">Cost per Liter ($)</label>
                  <input type="number" step="0.01" value={costPerLiter} onChange={e => setCostPerLiter(Number(e.target.value))} required className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase block mb-1">Logged By (Driver/Operator)</label>
                <input type="text" value={loggedBy} onChange={e => setLoggedBy(e.target.value)} required className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background focus:outline-none" />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-xs font-bold rounded-lg border border-border bg-background hover:bg-secondary">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65]">Save Log</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
