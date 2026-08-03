'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { 
  CalendarDays, Plus, Check, X, Building, Clock, AlertCircle, ArrowRight, Filter
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface Allocation {
  id: string;
  assetId?: string;
  assetName: string;
  projectId?: string;
  projectName: string;
  startDate: string;
  endDate: string;
  allocatedBy: string;
  status: 'SCHEDULED' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
  notes?: string;
}

interface ResourceOption {
  id: string;
  name: string;
  category?: string;
  status?: string;
}

interface ProjectOption {
  id: string;
  name: string;
}

export default function AllocationsPage() {
  const [allocations, setAllocations] = useState<Allocation[]>([
    {
      id: 'alloc_1',
      assetName: 'Caterpillar 320 Excavator',
      projectName: 'Sydney Harbor Tower',
      startDate: '2026-07-20',
      endDate: '2026-08-30',
      allocatedBy: 'Mark Davis (Project Manager)',
      status: 'ACTIVE',
      notes: 'Foundation digging phase 2',
    },
    {
      id: 'alloc_2',
      assetName: 'Isuzu NPR Material Tipper',
      projectName: 'Paramatta Highway Expansion',
      startDate: '2026-08-01',
      endDate: '2026-08-15',
      allocatedBy: 'Sarah Connor',
      status: 'SCHEDULED',
      notes: 'Asphalt transport dispatch',
    },
  ]);

  const [availableAssets, setAvailableAssets] = useState<ResourceOption[]>([
    { id: 'ast_1', name: 'Scaffolding Pack V3', category: 'ASSET', status: 'AVAILABLE' },
    { id: 'ast_2', name: 'Commercial Concrete Mixer 300L', category: 'ASSET', status: 'AVAILABLE' },
    { id: 'ast_3', name: 'Digital Total Station Surveyor', category: 'ASSET', status: 'AVAILABLE' },
    { id: 'mch_1', name: 'Caterpillar 320 Excavator', category: 'MACHINERY', status: 'IN_USE' },
    { id: 'mch_2', name: 'Liebherr Tower Crane L3', category: 'MACHINERY', status: 'AVAILABLE' },
    { id: 'mch_3', name: 'Bobcat Skid Steer S450', category: 'MACHINERY', status: 'MAINTENANCE' },
    { id: 'flt_1', name: 'Toyota Hilux 4x4 Crew', category: 'FLEET', status: 'AVAILABLE' },
    { id: 'flt_2', name: 'Isuzu NPR Material Tipper', category: 'FLEET', status: 'IN_USE' },
  ]);

  const [availableProjects, setAvailableProjects] = useState<ProjectOption[]>([
    { id: 'p1', name: 'Sydney Harbor Tower' },
    { id: 'p2', name: 'Paramatta Highway Expansion' },
    { id: 'p3', name: 'Melbourne Central Commercial Complex' },
    { id: 'p4', name: 'Brisbane Logistics Hub' },
  ]);

  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [filterAvailableOnly, setFilterAvailableOnly] = useState(true);
  const [selectedAssetId, setSelectedAssetId] = useState('');
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [startDate, setStartDate] = useState('2026-08-05');
  const [endDate, setEndDate] = useState('2026-09-01');
  const [notes, setNotes] = useState('');

  const fetchAllocationsAndResources = async () => {
    try {
      setLoading(true);

      const defaultSampleAssets: ResourceOption[] = [
        { id: 'ast_1', name: 'Scaffolding Pack V3', category: 'ASSET', status: 'AVAILABLE' },
        { id: 'ast_2', name: 'Commercial Concrete Mixer 300L', category: 'ASSET', status: 'AVAILABLE' },
        { id: 'ast_3', name: 'Digital Total Station Surveyor', category: 'ASSET', status: 'AVAILABLE' },
        { id: 'mch_1', name: 'Caterpillar 320 Excavator', category: 'MACHINERY', status: 'IN_USE' },
        { id: 'mch_2', name: 'Liebherr Tower Crane L3', category: 'MACHINERY', status: 'AVAILABLE' },
        { id: 'mch_3', name: 'Bobcat Skid Steer S450', category: 'MACHINERY', status: 'MAINTENANCE' },
        { id: 'flt_1', name: 'Toyota Hilux 4x4 Crew', category: 'FLEET', status: 'AVAILABLE' },
        { id: 'flt_2', name: 'Isuzu NPR Material Tipper', category: 'FLEET', status: 'IN_USE' },
      ];

      // Fetch Assets from Next.js API proxy
      const assetRes = await fetch('/api/resources/assets').catch(() => null);
      if (assetRes && assetRes.ok) {
        const json = await assetRes.json();
        const assetData = json.data || json;
        if (Array.isArray(assetData)) {
          const fetchedAssets: ResourceOption[] = assetData.map((item: any) => ({
            id: item.id,
            name: item.name,
            category: item.category,
            status: item.status,
          }));
          setAvailableAssets(fetchedAssets);
        }
      }

      // Fetch Projects from Next.js API proxy
      const projRes = await fetch('/api/projects').catch(() => null);
      if (projRes && projRes.ok) {
        const json = await projRes.json();
        const projectData = json.data || json;
        if (Array.isArray(projectData)) {
          const fetchedProjects: ProjectOption[] = projectData.map((p: any) => ({
            id: p.id,
            name: p.name || p.title || p.code,
          }));
          setAvailableProjects(fetchedProjects);
        }
      }

      // Fetch Allocations from Next.js API proxy
      const allocRes = await fetch('/api/resources/allocations').catch(() => null);
      if (allocRes && allocRes.ok) {
        const json = await allocRes.json();
        const allocData = json.data || json;
        if (Array.isArray(allocData)) {
          const mapped: Allocation[] = allocData.map((item: any) => ({
            id: item.id,
            assetId: item.assetId,
            assetName: item.asset?.name || 'Equipment Asset',
            projectId: item.projectId,
            projectName: item.project?.name || 'Project Site',
            startDate: new Date(item.startDate).toISOString().split('T')[0],
            endDate: item.endDate ? new Date(item.endDate).toISOString().split('T')[0] : 'Ongoing',
            allocatedBy: item.allocatedBy || 'Site Admin',
            status: item.status,
            notes: item.notes,
          }));
          setAllocations(mapped);
        }
      }
    } catch (err) {
      console.warn('API Offline or loading default options:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllocationsAndResources();
  }, []);

  const openModal = async () => {
    await fetchAllocationsAndResources();
    const validAssets = filterAvailableOnly 
      ? availableAssets.filter(a => a.status === 'AVAILABLE')
      : availableAssets;

    if (validAssets.length > 0) {
      setSelectedAssetId(validAssets[0].id);
    } else if (availableAssets.length > 0) {
      setSelectedAssetId(availableAssets[0].id);
    }

    if (availableProjects.length > 0 && !selectedProjectId) {
      setSelectedProjectId(availableProjects[0].id);
    }
    setModalOpen(true);
  };

  const displayedAssets = filterAvailableOnly 
    ? availableAssets.filter(a => a.status === 'AVAILABLE')
    : availableAssets;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();

    const selectedAsset = availableAssets.find(a => a.id === selectedAssetId) || availableAssets[0];
    const selectedProject = availableProjects.find(p => p.id === selectedProjectId) || availableProjects[0];

    const assetName = selectedAsset?.name || 'Selected Asset';
    const projectName = selectedProject?.name || 'Selected Project';

    const newAlloc: Allocation = {
      id: `alloc_${Date.now()}`,
      assetId: selectedAsset?.id,
      assetName,
      projectId: selectedProject?.id,
      projectName,
      startDate,
      endDate,
      allocatedBy: 'Current User',
      status: 'ACTIVE',
      notes,
    };

    try {
      await fetch('/api/resources/allocations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          assetId: selectedAsset?.id,
          projectId: selectedProject?.id,
          startDate,
          endDate,
          notes,
        }),
      });
      fetchAllocationsAndResources();
    } catch (err) {
      setAllocations([newAlloc, ...allocations]);
    }

    setModalOpen(false);
  };

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Equipment Scheduling & Site Allocation"
        description="Schedule heavy machinery, fleet vehicles, and capital assets to active projects while avoiding schedule overlaps."
        actions={
          <button 
            onClick={openModal}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] transition-all shadow-md"
          >
            <Plus className="h-4 w-4" />
            <span>New Allocation</span>
          </button>
        }
      />

      <div className="overflow-hidden border border-border rounded-xl bg-card shadow-md">
        <table className="w-full border-collapse text-left text-xs text-foreground">
          <thead>
            <tr className="bg-secondary/40 border-b border-border font-semibold uppercase tracking-wider text-muted-foreground">
              <th className="p-4">Resource / Asset</th>
              <th className="p-4">Assigned Project</th>
              <th className="p-4">Start Date</th>
              <th className="p-4">End Date</th>
              <th className="p-4">Allocated By</th>
              <th className="p-4">Status</th>
              <th className="p-4">Notes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {allocations.length === 0 && (
              <tr>
                <td colSpan={7} className="p-8 text-center text-muted-foreground font-semibold">
                  No resource allocations found. Allocate an available asset to a project.
                </td>
              </tr>
            )}
            {allocations.map((a) => (
              <tr key={a.id} className="hover:bg-secondary/15 transition-all">
                <td className="p-4 font-bold text-foreground flex items-center gap-2">
                  <CalendarDays className="h-4 w-4 text-primary shrink-0" />
                  <span>{a.assetName}</span>
                </td>
                <td className="p-4 font-semibold text-muted-foreground">{a.projectName}</td>
                <td className="p-4">{a.startDate}</td>
                <td className="p-4">{a.endDate}</td>
                <td className="p-4 text-muted-foreground">{a.allocatedBy}</td>
                <td className="p-4">
                  <span className={cn(
                    "text-[9px] font-black px-2 py-0.5 rounded border uppercase",
                    a.status === 'ACTIVE' ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' :
                    a.status === 'SCHEDULED' ? 'bg-blue-500/10 text-blue-600 border-blue-500/20' :
                    'bg-slate-500/10 text-slate-600 border-slate-500/20'
                  )}>{a.status}</span>
                </td>
                <td className="p-4 text-muted-foreground italic">{a.notes || 'N/A'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200 text-left">
            <div className="flex items-center justify-between p-5 border-b border-border">
              <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider">Allocate Resource to Project</h3>
              <button onClick={() => setModalOpen(false)} className="p-1 rounded-md hover:bg-secondary text-muted-foreground"><X className="h-4 w-4" /></button>
            </div>
            <form onSubmit={handleCreate} className="p-5 space-y-4">
              
              {/* Asset Selection & Filter Toggle */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Select Resource Asset</label>
                  <button 
                    type="button"
                    onClick={() => setFilterAvailableOnly(!filterAvailableOnly)}
                    className={cn(
                      "text-[9px] font-bold px-2 py-0.5 rounded border flex items-center gap-1 transition-all",
                      filterAvailableOnly ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/30" : "bg-secondary text-muted-foreground border-border"
                    )}
                  >
                    <Filter className="h-3 w-3" />
                    <span>{filterAvailableOnly ? 'Filtered: Available Only' : 'Show All Assets'}</span>
                  </button>
                </div>

                <select 
                  value={selectedAssetId} 
                  onChange={e => setSelectedAssetId(e.target.value)} 
                  required 
                  className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary font-medium"
                >
                  <option value="" disabled>-- Select an Asset --</option>
                  {displayedAssets.length === 0 ? (
                    <option value="" disabled>-- No Available Assets Found --</option>
                  ) : (
                    displayedAssets.map((asset) => (
                      <option key={asset.id} value={asset.id}>
                        {asset.name} {asset.category ? `(${asset.category})` : ''} {asset.status ? `[${asset.status}]` : ''}
                      </option>
                    ))
                  )}
                </select>
                {filterAvailableOnly && (
                  <p className="text-[9px] text-muted-foreground mt-1">Showing assets with AVAILABLE status. Toggle button above to show in-use/maintenance assets.</p>
                )}
              </div>

              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase block mb-1">Select Project Site</label>
                <select 
                  value={selectedProjectId} 
                  onChange={e => setSelectedProjectId(e.target.value)} 
                  required 
                  className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary font-medium"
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
                  <label className="text-[10px] font-bold text-muted-foreground uppercase block mb-1">Start Date</label>
                  <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} required className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase block mb-1">End Date</label>
                  <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} required className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase block mb-1">Notes / Allocation Purpose</label>
                <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} placeholder="Specify site deployment phase..." className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background focus:outline-none" />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-xs font-bold rounded-lg border border-border bg-background hover:bg-secondary">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65]">Confirm Allocation</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
