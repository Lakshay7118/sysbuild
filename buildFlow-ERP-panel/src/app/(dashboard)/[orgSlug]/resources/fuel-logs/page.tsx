'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { 
  Fuel, Plus, X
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
  const [logs, setLogs] = useState<FuelEntry[]>([
    {
      id: 'fuel_1',
      assetName: 'Caterpillar 320 Excavator',
      projectName: 'Sydney Harbor Tower',
      date: '2026-07-29',
      liters: 120,
      costPerLiter: 1.85,
      totalCost: 222.0,
      odometerOrHours: 1240,
      loggedBy: 'James Carter',
      notes: 'Full tank fill at Shell Depot',
    },
    {
      id: 'fuel_2',
      assetName: 'Toyota Hilux 4x4 Crew',
      projectName: 'Paramatta Highway Expansion',
      date: '2026-07-28',
      liters: 65,
      costPerLiter: 1.90,
      totalCost: 123.5,
      odometerOrHours: 142400,
      loggedBy: 'Dave Miller',
      notes: 'Regular diesel fill',
    },
  ]);

  const [availableAssets, setAvailableAssets] = useState<ResourceOption[]>([
    { id: 'ast_1', name: 'Scaffolding Pack V3', category: 'ASSET' },
    { id: 'ast_2', name: 'Commercial Concrete Mixer 300L', category: 'ASSET' },
    { id: 'ast_3', name: 'Digital Total Station Surveyor', category: 'ASSET' },
    { id: 'mch_1', name: 'Caterpillar 320 Excavator', category: 'MACHINERY' },
    { id: 'mch_2', name: 'Liebherr Tower Crane L3', category: 'MACHINERY' },
    { id: 'mch_3', name: 'Bobcat Skid Steer S450', category: 'MACHINERY' },
    { id: 'flt_1', name: 'Toyota Hilux 4x4 Crew', category: 'FLEET' },
    { id: 'flt_2', name: 'Isuzu NPR Material Tipper', category: 'FLEET' },
  ]);

  const [availableProjects, setAvailableProjects] = useState<ProjectOption[]>([
    { id: 'p1', name: 'Sydney Harbor Tower' },
    { id: 'p2', name: 'Paramatta Highway Expansion' },
    { id: 'p3', name: 'Melbourne Central Commercial Complex' },
  ]);

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedAssetId, setSelectedAssetId] = useState('');
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [date, setDate] = useState('2026-07-30');
  const [liters, setLiters] = useState(50);
  const [costPerLiter, setCostPerLiter] = useState(1.85);
  const [odometerOrHours, setOdometerOrHours] = useState(420);
  const [loggedBy, setLoggedBy] = useState('Operator John');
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
      console.warn('API Offline or using mock defaults:', err);
    }
  };

  useEffect(() => {
    fetchFuelLogsAndOptions();
  }, []);

  const openModal = () => {
    if (availableAssets.length > 0 && !selectedAssetId) setSelectedAssetId(availableAssets[0].id);
    if (availableProjects.length > 0 && !selectedProjectId) setSelectedProjectId(availableProjects[0].id);
    setModalOpen(true);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const selectedAsset = availableAssets.find(a => a.id === selectedAssetId) || availableAssets[0];
    const selectedProject = availableProjects.find(p => p.id === selectedProjectId) || availableProjects[0];

    const assetName = selectedAsset?.name || 'Selected Asset';
    const projectName = selectedProject?.name || 'Selected Project';

    const newLog: FuelEntry = {
      id: `fuel_${Date.now()}`,
      assetId: selectedAsset?.id,
      assetName,
      projectId: selectedProject?.id,
      projectName,
      date,
      liters,
      costPerLiter,
      totalCost: liters * costPerLiter,
      odometerOrHours,
      loggedBy,
      notes,
    };

    try {
      await fetch('/api/resources/fuel-logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
        assetId: selectedAsset?.id,
        projectId: selectedProject?.id,
        logDate: date,
        fuelLiters: liters,
        costPerLiter,
        odometerOrHours,
        loggedBy,
        notes,
        }),
      });
      fetchFuelLogsAndOptions();
    } catch (err) {
      setLogs([newLog, ...logs]);
    }

    setModalOpen(false);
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
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {logs.length === 0 && (
              <tr>
                <td colSpan={9} className="p-8 text-center text-muted-foreground font-semibold">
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
                  required 
                  className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none font-medium"
                >
                  <option value="" disabled>-- Select a Project Site --</option>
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
