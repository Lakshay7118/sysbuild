'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Calendar, Clock, Edit2, Fuel, Plus, User, Wrench, X } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { cn } from '@/lib/utils';

type ResourceStatus = 'AVAILABLE' | 'IN_USE' | 'MAINTENANCE' | 'DISPOSED';

interface HeavyMachinery {
  id: string;
  assetId: string;
  name: string;
  serialNumber: string;
  runningHours: number;
  fuelLevel: number;
  maintenanceDate: string;
  driver: string;
  status: ResourceStatus;
}

const emptyForm = { name: '', serialNumber: '', operatorName: '', runningHours: 0, fuelLevelPercent: 100, nextServiceDate: '', acquisitionCost: 0, status: 'AVAILABLE' as ResourceStatus };

export default function MachineryPage() {
  const params = useParams();
  const router = useRouter();
  const slug = params.orgSlug as string;
  const [machineries, setMachineries] = useState<HeavyMachinery[]>([]);
  const [members, setMembers] = useState<{ id: string; name: string }[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');

  const fetchMachinery = async () => {
    const response = await fetch('/api/resources/machinery');
    const payload = await response.json().catch(() => null);
    if (!response.ok) throw new Error(payload?.error?.message || 'Failed to load machinery');
    const data = Array.isArray(payload) ? payload : payload?.data || [];
    setMachineries(data.map((item: any) => ({
      id: item.id, assetId: item.assetId, name: item.asset?.name || 'Machinery', serialNumber: item.asset?.serialNumber || '',
      runningHours: Number(item.runningHours || 0), fuelLevel: Number(item.fuelLevelPercent ?? 100),
      maintenanceDate: item.nextServiceDate ? new Date(item.nextServiceDate).toISOString().split('T')[0] : '',
      driver: item.operatorName || '', status: item.asset?.status || 'AVAILABLE',
    })));
  };

  useEffect(() => {
    fetchMachinery().catch((err) => { setMachineries([]); setError(err.message || 'Failed to load machinery'); });
    fetch('/api/members').then(res => res.json()).then(payload => {
      const data = Array.isArray(payload) ? payload : payload?.data || [];
      setMembers(data.map((item: any) => ({ id: item.user?.id || item.id, name: `${item.user?.firstName || item.firstName || ''} ${item.user?.lastName || item.lastName || ''}`.trim() || item.user?.email || item.email })).filter((item: { id: string; name: string }) => item.id && item.name));
    }).catch(() => setMembers([]));
  }, []);

  const openCreate = () => { setEditingId(null); setForm(emptyForm); setError(''); setModalOpen(true); };
  const openEdit = (machinery: HeavyMachinery) => {
    setEditingId(machinery.id); setForm({ name: machinery.name, serialNumber: machinery.serialNumber, operatorName: machinery.driver, runningHours: machinery.runningHours, fuelLevelPercent: machinery.fuelLevel, nextServiceDate: machinery.maintenanceDate, acquisitionCost: 0, status: machinery.status }); setError(''); setModalOpen(true);
  };
  const updateForm = (key: keyof typeof emptyForm, value: string | number) => setForm(current => ({ ...current, [key]: value }));

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault(); setError('');
    const body = editingId ? { operatorName: form.operatorName || undefined, runningHours: form.runningHours, fuelLevelPercent: form.fuelLevelPercent, nextServiceDate: form.nextServiceDate || undefined, status: form.status } : { ...form, acquisitionCost: form.acquisitionCost };
    const response = await fetch(editingId ? `/api/resources/machinery/${editingId}` : '/api/resources/machinery', { method: editingId ? 'PATCH' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const payload = await response.json().catch(() => null);
    if (!response.ok) { setError(payload?.error?.message || 'Failed to save machinery'); return; }
    setModalOpen(false); await fetchMachinery();
  };

  const toggleStatus = async (id: string, status: ResourceStatus) => {
    const response = await fetch(`/api/resources/machinery/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) });
    const payload = await response.json().catch(() => null);
    if (!response.ok) { setError(payload?.error?.message || 'Failed to update machinery status'); return; }
    await fetchMachinery();
  };

  return <div className="space-y-6 text-left">
    <PageHeader title="Heavy Machinery Roster" description="Track machinery availability, engine hours, fuel levels, operators, and maintenance schedules." actions={<button onClick={openCreate} className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white"><Plus className="h-4 w-4" /> Onboard Machinery</button>} />
    {error && <div className="border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-600">{error}</div>}
    <div className="grid gap-6 md:grid-cols-3">{machineries.length === 0 ? <div className="md:col-span-3 rounded-xl border border-dashed border-border bg-card p-10 text-center text-xs font-semibold text-muted-foreground">No machinery found. Onboard machinery to begin tracking.</div> : machineries.map((machine) => <div key={machine.id} className="p-5 rounded-xl border border-border bg-card shadow-sm flex flex-col space-y-4"><div className="flex items-start justify-between border-b border-border pb-3"><div><h4 className="font-extrabold text-xs uppercase">{machine.name}</h4><span className="text-[10px] text-muted-foreground">Serial: {machine.serialNumber || 'Not recorded'}</span><span className="text-[10px] text-muted-foreground flex items-center gap-1"><User className="h-3 w-3" /> {machine.driver || 'Unassigned'}</span></div><span className="text-[8px] font-black px-1.5 py-0.5 rounded border uppercase">{machine.status.replace('_', ' ')}</span></div><div className="text-xs space-y-3 text-muted-foreground"><div className="flex justify-between"><span className="flex items-center gap-1.5"><Clock className="h-4 w-4" /> Engine hours</span><strong className="text-foreground">{machine.runningHours.toLocaleString()} hrs</strong></div><div><div className="flex justify-between text-[10px] font-bold"><span className="flex items-center gap-1"><Fuel className="h-3.5 w-3.5" /> Fuel level</span><span className="text-foreground">{machine.fuelLevel}%</span></div><div className="w-full bg-secondary h-1.5 rounded-full overflow-hidden mt-1"><div className={cn('h-full', machine.fuelLevel < 20 ? 'bg-red-500' : 'bg-primary')} style={{ width: `${machine.fuelLevel}%` }} /></div></div><div className="flex justify-between items-center pt-2 border-t border-border"><span>Next service</span><strong className="text-foreground flex items-center gap-1"><Calendar className="h-3.5 w-3.5" /> {machine.maintenanceDate || 'Not scheduled'}</strong></div></div><div className="pt-3 border-t border-border flex items-center justify-between gap-2"><select value={machine.status} onChange={e => toggleStatus(machine.id, e.target.value as ResourceStatus)} className="bg-background border border-border rounded px-2 py-1 text-[10px] font-bold"><option value="AVAILABLE">Available</option><option value="IN_USE">In use</option><option value="MAINTENANCE">Maintenance</option><option value="DISPOSED">Disposed</option></select><div className="flex gap-1"><button onClick={() => router.push(`/${slug}/resources/work-orders?assetId=${machine.assetId}`)} className="px-2.5 py-1.5 rounded border border-border text-[10px] font-bold hover:bg-secondary">Schedule service</button><button onClick={() => openEdit(machine)} title="Edit machinery" className="p-1.5 rounded border border-border hover:bg-secondary"><Edit2 className="h-3 w-3" /></button></div></div></div>)}</div>
    {modalOpen && <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60"><div className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-card border border-border rounded-xl shadow-2xl"><div className="flex items-center justify-between p-5 border-b border-border"><h3 className="text-sm font-extrabold uppercase">{editingId ? 'Edit Heavy Machinery' : 'Onboard Heavy Machinery'}</h3><button onClick={() => setModalOpen(false)}><X className="h-4 w-4" /></button></div><form onSubmit={handleSave} className="p-5 space-y-4"><label className="text-[10px] font-bold text-muted-foreground uppercase block">Machinery name<input required disabled={Boolean(editingId)} value={form.name} onChange={e => updateForm('name', e.target.value)} placeholder="e.g. Excavator" className="w-full px-3 py-2 mt-1 text-xs rounded border border-border bg-background disabled:opacity-60" /></label><div className="grid grid-cols-2 gap-4"><label className="text-[10px] font-bold text-muted-foreground uppercase">Serial number<input required disabled={Boolean(editingId)} value={form.serialNumber} onChange={e => updateForm('serialNumber', e.target.value)} placeholder="Serial number" className="w-full px-3 py-2 mt-1 text-xs rounded border border-border bg-background disabled:opacity-60" /></label><label className="text-[10px] font-bold text-muted-foreground uppercase">Operator<select value={form.operatorName} onChange={e => updateForm('operatorName', e.target.value)} className="w-full px-3 py-2 mt-1 text-xs rounded border border-border bg-background"><option value="">Unassigned</option>{members.map(member => <option key={member.id} value={member.name}>{member.name}</option>)}</select></label></div><div className="grid grid-cols-2 gap-4"><label className="text-[10px] font-bold text-muted-foreground uppercase">Engine hours<input type="number" min="0" required value={form.runningHours} onChange={e => updateForm('runningHours', Number(e.target.value))} className="w-full px-3 py-2 mt-1 text-xs rounded border border-border bg-background" /></label><label className="text-[10px] font-bold text-muted-foreground uppercase">Fuel level (%)<input type="number" min="0" max="100" required value={form.fuelLevelPercent} onChange={e => updateForm('fuelLevelPercent', Number(e.target.value))} className="w-full px-3 py-2 mt-1 text-xs rounded border border-border bg-background" /></label></div><div className="grid grid-cols-2 gap-4"><label className="text-[10px] font-bold text-muted-foreground uppercase">Acquisition cost<input type="number" min="0.01" step="0.01" required disabled={Boolean(editingId)} value={form.acquisitionCost} onChange={e => updateForm('acquisitionCost', Number(e.target.value))} className="w-full px-3 py-2 mt-1 text-xs rounded border border-border bg-background disabled:opacity-60" /></label><label className="text-[10px] font-bold text-muted-foreground uppercase">Next service date<input type="date" required value={form.nextServiceDate} onChange={e => updateForm('nextServiceDate', e.target.value)} className="w-full px-3 py-2 mt-1 text-xs rounded border border-border bg-background" /></label></div>{editingId && <label className="text-[10px] font-bold text-muted-foreground uppercase block">Status<select value={form.status} onChange={e => updateForm('status', e.target.value)} className="w-full px-3 py-2 mt-1 text-xs rounded border border-border bg-background"><option value="AVAILABLE">Available</option><option value="IN_USE">In use</option><option value="MAINTENANCE">Maintenance</option><option value="DISPOSED">Disposed</option></select></label>}<div className="flex justify-end gap-2 pt-2 border-t border-border"><button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-xs font-bold rounded border border-border">Cancel</button><button type="submit" className="px-4 py-2 text-xs font-bold rounded bg-primary text-primary-foreground">{editingId ? 'Save Changes' : 'Save Machinery'}</button></div></form></div></div>}
  </div>;
}
