'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { AlertCircle, Edit2, MapPin, Plus, Save, Truck, X } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';

type ResourceStatus = 'AVAILABLE' | 'IN_USE' | 'MAINTENANCE' | 'DISPOSED';

interface FleetVehicle {
  id: string;
  assetId: string;
  name: string;
  serialNumber: string;
  plate: string;
  gps: string;
  driver: string;
  insurancePolicy: string;
  insuranceExpiry: string;
  nextServiceKm: number;
  odometerKm: number;
  acquisitionCost: number;
  status: ResourceStatus;
}

interface OrganizationMember {
  id: string;
  name: string;
}

const emptyForm = {
  name: '', serialNumber: '', licensePlate: '', driverName: '', gpsCoordinates: '',
  insurancePolicy: '', insuranceExpiry: '', odometerKm: 0, nextServiceKm: 10000,
  acquisitionCost: 0, status: 'AVAILABLE' as ResourceStatus,
};

export default function FleetPage() {
  const params = useParams();
  const router = useRouter();
  const slug = params.orgSlug as string;
  const [vehicles, setVehicles] = useState<FleetVehicle[]>([]);
  const [members, setMembers] = useState<OrganizationMember[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const fetchFleet = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/resources/fleet');
      const payload = await response.json().catch(() => null);
      if (!response.ok) throw new Error(payload?.error?.message || 'Failed to load fleet');
      const data = Array.isArray(payload) ? payload : payload?.data || [];
      setVehicles(data.map((item: any) => ({
        id: item.id,
        assetId: item.assetId,
        name: item.asset?.name || item.name || 'Fleet vehicle',
        serialNumber: item.asset?.serialNumber || '',
        plate: item.licensePlate || '',
        gps: item.gpsCoordinates || '',
        driver: item.driverName || '',
        insurancePolicy: item.insurancePolicy || '',
        insuranceExpiry: item.insuranceExpiry ? new Date(item.insuranceExpiry).toISOString().slice(0, 10) : '',
        nextServiceKm: Number(item.nextServiceKm || 0),
        odometerKm: Number(item.odometerKm || 0),
        acquisitionCost: Number(item.asset?.acquisitionCost || 0),
        status: item.asset?.status || 'AVAILABLE',
      })));
      setError('');
    } catch (err: any) {
      setError(err.message || 'Failed to load fleet');
      setVehicles([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFleet();
    fetch('/api/members').then((res) => res.json()).then((payload) => {
      const data = Array.isArray(payload) ? payload : payload?.data || [];
      setMembers(data.map((item: any) => ({
        id: item.user?.id || item.id,
        name: `${item.user?.firstName || item.firstName || ''} ${item.user?.lastName || item.lastName || ''}`.trim() || item.user?.email || item.email,
      })).filter((item: OrganizationMember) => item.id && item.name));
    }).catch(() => setMembers([]));
  }, []);

  const updateForm = (key: keyof typeof emptyForm, value: string | number) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setError('');
    setModalOpen(true);
  };

  const openEdit = (vehicle: FleetVehicle) => {
    setEditingId(vehicle.id);
    setForm({
      name: vehicle.name, serialNumber: vehicle.serialNumber, licensePlate: vehicle.plate,
      driverName: vehicle.driver, gpsCoordinates: vehicle.gps, insurancePolicy: vehicle.insurancePolicy,
      insuranceExpiry: vehicle.insuranceExpiry, odometerKm: vehicle.odometerKm,
      nextServiceKm: vehicle.nextServiceKm, acquisitionCost: vehicle.acquisitionCost, status: vehicle.status,
    });
    setError('');
    setModalOpen(true);
  };

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      const body = editingId ? {
        licensePlate: form.licensePlate,
        gpsCoordinates: form.gpsCoordinates || undefined,
        driverName: form.driverName || undefined,
        insurancePolicy: form.insurancePolicy || undefined,
        insuranceExpiry: form.insuranceExpiry || undefined,
        odometerKm: form.odometerKm,
        nextServiceKm: form.nextServiceKm,
        status: form.status,
      } : {
        ...form,
        acquisitionCost: form.acquisitionCost,
      };
      const response = await fetch(editingId ? `/api/resources/fleet/${editingId}` : '/api/resources/fleet', {
        method: editingId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) throw new Error(payload?.error?.message || 'Failed to save vehicle');
      setModalOpen(false);
      await fetchFleet();
    } catch (err: any) {
      setError(err.message || 'Failed to save vehicle');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 text-left">
      <PageHeader title="Fleet Vehicles" description="Manage company vehicles, service thresholds, insurance, drivers, and operating status." actions={<button onClick={openCreate} className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white"><Plus className="h-4 w-4" /> Onboard Vehicle</button>} />
      {error && <div className="flex items-center gap-2 border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-600"><AlertCircle className="h-4 w-4" />{error}</div>}
      {loading ? <div className="rounded-xl border border-border bg-card p-10 text-center text-xs text-muted-foreground">Loading fleet vehicles...</div> : vehicles.length === 0 ? <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center text-xs font-semibold text-muted-foreground">No fleet vehicles found. Onboard a vehicle to start tracking.</div> : <div className="grid gap-4 md:grid-cols-2">{vehicles.map((vehicle) => {
        const serviceDue = vehicle.nextServiceKm - vehicle.odometerKm;
        return <div key={vehicle.id} className="p-5 rounded-xl border border-border bg-card shadow-sm space-y-3">
          <div className="flex items-start justify-between border-b border-border pb-2.5"><div><div className="flex items-center gap-2"><Truck className="h-4 w-4 text-primary" /><h4 className="font-extrabold text-xs uppercase">{vehicle.name}</h4></div><span className="text-[10px] text-muted-foreground">Plate: {vehicle.plate} · Serial: {vehicle.serialNumber || 'Not recorded'}</span></div><span className="text-[8px] font-black px-1.5 py-0.5 rounded border uppercase">{vehicle.status.replace('_', ' ')}</span></div>
          <div className="grid grid-cols-2 gap-4 text-xs text-muted-foreground"><div><span className="text-[9px] font-bold uppercase block">GPS coordinates</span><span className="font-semibold text-foreground flex items-center gap-1"><MapPin className="h-3.5 w-3.5 text-primary" />{vehicle.gps || 'Not recorded'}</span></div><div><span className="text-[9px] font-bold uppercase block">Insurance</span><span className="font-semibold text-foreground">{vehicle.insurancePolicy || 'Not recorded'}{vehicle.insuranceExpiry && ` · Exp ${vehicle.insuranceExpiry}`}</span></div><div><span className="text-[9px] font-bold uppercase block">Odometer / service due</span><span className="font-semibold text-foreground">{vehicle.odometerKm.toLocaleString()} / {vehicle.nextServiceKm.toLocaleString()} km</span>{serviceDue > 0 && serviceDue <= 3000 && <span className="block text-amber-600">Service due in {serviceDue.toLocaleString()} km</span>}</div><div><span className="text-[9px] font-bold uppercase block">Driver / cost</span><span className="font-semibold text-foreground">{vehicle.driver || 'Unassigned'} · {formatCurrency(vehicle.acquisitionCost)}</span></div></div>
          <div className="flex justify-end gap-2 border-t border-border pt-3"><button onClick={() => openEdit(vehicle)} className="inline-flex items-center gap-1 px-3 py-1.5 text-[10px] font-bold rounded border border-border hover:bg-secondary"><Edit2 className="h-3 w-3" /> Edit</button><button onClick={() => router.push(`/${slug}/resources/work-orders?assetId=${vehicle.assetId}`)} className="px-3 py-1.5 text-[10px] font-bold rounded border border-border hover:bg-secondary">Service Order</button></div>
        </div>;
      })}</div>}
      {modalOpen && <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60"><div className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-card border border-border rounded-xl shadow-2xl"><div className="flex items-center justify-between p-5 border-b border-border"><h3 className="text-sm font-extrabold uppercase">{editingId ? 'Edit Fleet Vehicle' : 'Register Fleet Vehicle'}</h3><button onClick={() => setModalOpen(false)}><X className="h-4 w-4" /></button></div><form onSubmit={handleSave} className="p-5 space-y-4">
        <div className="grid grid-cols-2 gap-3"><label className="text-[10px] font-bold text-muted-foreground uppercase">Vehicle name<input required disabled={Boolean(editingId)} value={form.name} onChange={(e) => updateForm('name', e.target.value)} className="w-full px-3 py-2 mt-1 text-xs rounded border border-border bg-background disabled:opacity-60" /></label><label className="text-[10px] font-bold text-muted-foreground uppercase">Serial number<input required disabled={Boolean(editingId)} value={form.serialNumber} onChange={(e) => updateForm('serialNumber', e.target.value)} className="w-full px-3 py-2 mt-1 text-xs rounded border border-border bg-background disabled:opacity-60" /></label></div>
        <div className="grid grid-cols-2 gap-3"><label className="text-[10px] font-bold text-muted-foreground uppercase">License plate<input required value={form.licensePlate} onChange={(e) => updateForm('licensePlate', e.target.value)} className="w-full px-3 py-2 mt-1 text-xs rounded border border-border bg-background" /></label><label className="text-[10px] font-bold text-muted-foreground uppercase">Driver / operator<select value={form.driverName} onChange={(e) => updateForm('driverName', e.target.value)} className="w-full px-3 py-2 mt-1 text-xs rounded border border-border bg-background"><option value="">Unassigned</option>{members.map((member) => <option key={member.id} value={member.name}>{member.name}</option>)}</select></label></div>
        <label className="text-[10px] font-bold text-muted-foreground uppercase block">GPS coordinates<input placeholder="Leave empty until a device provides coordinates" value={form.gpsCoordinates} onChange={(e) => updateForm('gpsCoordinates', e.target.value)} className="w-full px-3 py-2 mt-1 text-xs rounded border border-border bg-background" /></label>
        <div className="grid grid-cols-2 gap-3"><label className="text-[10px] font-bold text-muted-foreground uppercase">Insurance policy<input value={form.insurancePolicy} onChange={(e) => updateForm('insurancePolicy', e.target.value)} className="w-full px-3 py-2 mt-1 text-xs rounded border border-border bg-background" /></label><label className="text-[10px] font-bold text-muted-foreground uppercase">Insurance expiry<input type="date" value={form.insuranceExpiry} onChange={(e) => updateForm('insuranceExpiry', e.target.value)} className="w-full px-3 py-2 mt-1 text-xs rounded border border-border bg-background" /></label></div>
        <div className="grid grid-cols-3 gap-3"><label className="text-[10px] font-bold text-muted-foreground uppercase">Current odometer (km)<input type="number" min="0" required value={form.odometerKm} onChange={(e) => updateForm('odometerKm', Number(e.target.value))} className="w-full px-2 py-2 mt-1 text-xs rounded border border-border bg-background" /></label><label className="text-[10px] font-bold text-muted-foreground uppercase">Next service due at (km)<input type="number" min="1" required value={form.nextServiceKm} onChange={(e) => updateForm('nextServiceKm', Number(e.target.value))} className="w-full px-2 py-2 mt-1 text-xs rounded border border-border bg-background" /></label><label className="text-[10px] font-bold text-muted-foreground uppercase">Acquisition cost<input type="number" min="0.01" step="0.01" required disabled={Boolean(editingId)} value={form.acquisitionCost} onChange={(e) => updateForm('acquisitionCost', Number(e.target.value))} className="w-full px-2 py-2 mt-1 text-xs rounded border border-border bg-background disabled:opacity-60" /></label></div>
        {editingId && <label className="text-[10px] font-bold text-muted-foreground uppercase block">Status<select value={form.status} onChange={(e) => updateForm('status', e.target.value)} className="w-full px-3 py-2 mt-1 text-xs rounded border border-border bg-background"><option value="AVAILABLE">Available</option><option value="IN_USE">In use</option><option value="MAINTENANCE">Maintenance</option><option value="DISPOSED">Disposed</option></select></label>}
        <div className="flex justify-end gap-2 pt-2 border-t border-border"><button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-xs font-bold rounded border border-border">Cancel</button><button type="submit" disabled={saving} className="inline-flex items-center gap-1 px-4 py-2 text-xs font-bold rounded bg-primary text-primary-foreground disabled:opacity-60"><Save className="h-3 w-3" />{saving ? 'Saving...' : editingId ? 'Save Changes' : 'Save Vehicle'}</button></div>
      </form></div></div>}
    </div>
  );
}
