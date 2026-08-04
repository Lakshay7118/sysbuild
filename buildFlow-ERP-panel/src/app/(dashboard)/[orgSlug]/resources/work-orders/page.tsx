'use client';

import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { 
  Plus, X
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface WorkOrder {
  id: string;
  workOrderNumber: string;
  assetId?: string;
  assetName: string;
  title: string;
  serviceType: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  cost: number;
  scheduledDate: string;
  assignedTo: string;
}

interface ResourceOption {
  id: string;
  name: string;
  category?: string;
}

interface OrganizationMember {
  id: string;
  name: string;
}

export default function WorkOrdersPage() {
  const searchParams = useSearchParams();
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>([]);
  const [availableAssets, setAvailableAssets] = useState<ResourceOption[]>([]);
  const [members, setMembers] = useState<OrganizationMember[]>([]);

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedAssetId, setSelectedAssetId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [serviceType, setServiceType] = useState('PREVENTIVE');
  const [priority, setPriority] = useState<WorkOrder['priority']>('MEDIUM');
  const [cost, setCost] = useState(0);
  const [scheduledDate, setScheduledDate] = useState('');
  const [assignedTo, setAssignedTo] = useState('');

  const fetchWorkOrdersAndAssets = async () => {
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

      const woRes = await fetch('/api/resources/work-orders').catch(() => null);
      if (woRes && woRes.ok) {
        const json = await woRes.json();
        const data = json.data || json;
        if (Array.isArray(data)) {
          const mapped: WorkOrder[] = data.map((item: any) => ({
            id: item.id,
            workOrderNumber: item.workOrderNumber,
            assetId: item.assetId,
            assetName: item.asset?.name || 'Asset',
            title: item.title,
            serviceType: item.serviceType || 'PREVENTIVE',
            priority: item.priority as any,
            status: item.status as any,
            cost: Number(item.cost),
            scheduledDate: new Date(item.scheduledDate).toISOString().split('T')[0],
            assignedTo: item.assignedTo || 'Unassigned',
          }));
          setWorkOrders(mapped);
        }
      }
    } catch (err) {
      console.error('Failed to load work orders and assets:', err);
    }
  };

  useEffect(() => {
    fetchWorkOrdersAndAssets();
    fetch('/api/members').then(res => res.json()).then(payload => {
      const data = Array.isArray(payload) ? payload : payload?.data || [];
      setMembers(data.map((item: any) => ({ id: item.user?.id || item.id, name: `${item.user?.firstName || item.firstName || ''} ${item.user?.lastName || item.lastName || ''}`.trim() || item.user?.email || item.email })).filter((item: OrganizationMember) => item.id && item.name));
    }).catch(() => setMembers([]));
  }, []);

  const openModal = () => {
    const requestedAssetId = searchParams.get('assetId');
    if (requestedAssetId && availableAssets.some(asset => asset.id === requestedAssetId)) setSelectedAssetId(requestedAssetId);
    else if (availableAssets.length > 0 && !selectedAssetId) setSelectedAssetId(availableAssets[0].id);
    setModalOpen(true);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const selectedAsset = availableAssets.find(a => a.id === selectedAssetId) || availableAssets[0];
    try {
      const response = await fetch('/api/resources/work-orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
        assetId: selectedAsset?.id,
        title,
        description,
        serviceType,
        priority,
        cost,
        scheduledDate,
        assignedTo,
        }),
      });
      if (!response.ok) throw new Error('Failed to save work order');
      await fetchWorkOrdersAndAssets();
    } catch (err) {
      console.error('Failed to save work order:', err);
      return;
    }

    setModalOpen(false);
  };

  const toggleStatus = async (id: string, newStatus: WorkOrder['status']) => {
    try {
      const response = await fetch(`/api/resources/work-orders/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus, ...(newStatus === 'COMPLETED' ? { completedDate: new Date().toISOString() } : {}) }),
      });
      if (!response.ok) throw new Error('Failed to update work order');
      await fetchWorkOrdersAndAssets();
    } catch (err) {
      console.error('Failed to sync status to backend API:', err);
    }
  };

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Maintenance Work Orders & Servicing Desk"
        description="Schedule preventive maintenance, track breakdown repairs, manage workshop mechanics, and audit servicing expenditures."
        actions={
          <button 
            onClick={openModal}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] transition-all shadow-md"
          >
            <Plus className="h-4 w-4" />
            <span>Raise Work Order</span>
          </button>
        }
      />

      <div className="overflow-hidden border border-border rounded-xl bg-card shadow-md">
        <table className="w-full border-collapse text-left text-xs text-foreground">
          <thead>
            <tr className="bg-secondary/40 border-b border-border font-semibold uppercase tracking-wider text-muted-foreground">
              <th className="p-4">WO Code</th>
              <th className="p-4">Equipment Asset</th>
              <th className="p-4">Maintenance Title</th>
              <th className="p-4">Service Type</th>
              <th className="p-4">Priority</th>
              <th className="p-4">Scheduled Date</th>
              <th className="p-4 text-right">Est. Cost</th>
              <th className="p-4">Assigned Crew</th>
              <th className="p-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {workOrders.length === 0 && (
              <tr>
                <td colSpan={9} className="p-8 text-center text-muted-foreground font-semibold">
                  No work orders found. Raise a maintenance work order for an asset.
                </td>
              </tr>
            )}
            {workOrders.map((wo) => (
              <tr key={wo.id} className="hover:bg-secondary/15 transition-all">
                <td className="p-4 font-mono font-bold text-primary">{wo.workOrderNumber}</td>
                <td className="p-4 font-bold text-foreground">{wo.assetName}</td>
                <td className="p-4 font-semibold text-foreground">{wo.title}</td>
                <td className="p-4 text-muted-foreground">{wo.serviceType}</td>
                <td className="p-4">
                  <span className={cn(
                    "text-[9px] font-black px-2 py-0.5 rounded border uppercase",
                    wo.priority === 'HIGH' || wo.priority === 'URGENT' ? 'bg-red-500/10 text-red-600 border-red-500/20' : 'bg-amber-500/10 text-amber-600 border-amber-500/20'
                  )}>{wo.priority}</span>
                </td>
                <td className="p-4">{wo.scheduledDate}</td>
                <td className="p-4 text-right font-extrabold text-foreground">{formatCurrency(wo.cost)}</td>
                <td className="p-4 text-muted-foreground">{wo.assignedTo}</td>
                <td className="p-4">
                  <select 
                    value={wo.status}
                    onChange={(e) => toggleStatus(wo.id, e.target.value as any)}
                    className="bg-background border border-border text-[11px] font-bold rounded px-2 py-1 focus:outline-none"
                  >
                    <option value="PENDING">Pending</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="COMPLETED">Completed</option>
                    <option value="CANCELLED">Cancelled</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200 text-left">
            <div className="flex items-center justify-between p-5 border-b border-border">
              <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider">Raise Maintenance Work Order</h3>
              <button onClick={() => setModalOpen(false)} className="p-1 rounded-md hover:bg-secondary text-muted-foreground"><X className="h-4 w-4" /></button>
            </div>
            <form onSubmit={handleCreate} className="p-5 space-y-4">
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase block mb-1">Select Target Asset</label>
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
                <label className="text-[10px] font-bold text-muted-foreground uppercase block mb-1">Work Order Title</label>
                <input type="text" value={title} onChange={e => setTitle(e.target.value)} required className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background focus:outline-none" />
              </div>

              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase block mb-1">Description / Service Scope</label>
                <textarea value={description} onChange={e => setDescription(e.target.value)} rows={2} placeholder="Describe the maintenance or repair work" className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background focus:outline-none" />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase block mb-1">Service Type</label>
                  <select value={serviceType} onChange={e => setServiceType(e.target.value)} className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background focus:outline-none font-medium">
                    <option value="PREVENTIVE">Preventive</option>
                    <option value="CORRECTIVE">Corrective / Breakdown</option>
                    <option value="INSPECTION">Inspection</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase block mb-1">Priority</label>
                  <select value={priority} onChange={e => setPriority(e.target.value as any)} className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background focus:outline-none font-medium">
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="URGENT">Urgent</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase block mb-1">Scheduled Date</label>
                  <input type="date" value={scheduledDate} onChange={e => setScheduledDate(e.target.value)} required className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase block mb-1">Estimated Cost ($)</label>
                  <input type="number" value={cost} onChange={e => setCost(Number(e.target.value))} required className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase block mb-1">Assigned Crew / Mechanics</label>
                <select value={assignedTo} onChange={e => setAssignedTo(e.target.value)} className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background focus:outline-none">
                  <option value="">Unassigned</option>
                  {members.map(member => <option key={member.id} value={member.name}>{member.name}</option>)}
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-xs font-bold rounded-lg border border-border bg-background hover:bg-secondary">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65]">Dispatch Work Order</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
