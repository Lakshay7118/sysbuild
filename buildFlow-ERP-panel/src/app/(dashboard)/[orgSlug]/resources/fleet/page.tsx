'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { 
  Building, User, MapPin, ClipboardList, ShieldCheck, HelpCircle, Truck, Clock, AlertCircle, Plus, X
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface FleetVehicle {
  id: string;
  name: string;
  plate: string;
  gps: string; // coordinates
  driver: string;
  insurancePolicy: string;
  insuranceExpiry: string;
  nextServiceKm: number;
  odometerKm: number;
}

export default function FleetPage() {
  const [vehicles, setVehicles] = useState<FleetVehicle[]>([
    {
      id: '1',
      name: 'Toyota Hilux 4x4 Crew',
      plate: 'NSW-FLE-902',
      gps: '-33.8688° S, 151.2093° E',
      driver: 'Dave Miller',
      insurancePolicy: 'POL-NSW-90212',
      insuranceExpiry: '2026-11-20',
      nextServiceKm: 150000,
      odometerKm: 142400
    },
    {
      id: '2',
      name: 'Isuzu NPR Material Tipper',
      plate: 'NSW-FLE-104',
      gps: '-33.8291° S, 151.1092° E',
      driver: 'James Carter',
      insurancePolicy: 'POL-NSW-00452',
      insuranceExpiry: '2026-09-15',
      nextServiceKm: 85000,
      odometerKm: 82100
    }
  ]);

  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [licensePlate, setLicensePlate] = useState('');
  const [driverName, setDriverName] = useState('');
  const [gpsCoordinates, setGpsCoordinates] = useState('-33.8688° S, 151.2093° E');
  const [insurancePolicy, setInsurancePolicy] = useState('POL-NSW-10022');
  const [insuranceExpiry, setInsuranceExpiry] = useState('2026-12-31');
  const [odometerKm, setOdometerKm] = useState(0);
  const [nextServiceKm, setNextServiceKm] = useState(10000);
  const [acquisitionCost, setAcquisitionCost] = useState(25000);

  const fetchFleet = () => {
    fetch('/api/resources/fleet')
      .then(res => res.json())
      .then(json => {
        const data = json.data || json;
        if (Array.isArray(data)) {
          const mapped: FleetVehicle[] = data.map((item: any) => ({
            id: item.id,
            name: item.asset?.name || 'Vehicle',
            plate: item.licensePlate,
            gps: item.gpsCoordinates || 'Depot Yard',
            driver: item.driverName || 'Unassigned',
            insurancePolicy: item.insurancePolicy || 'POL-REF-001',
            insuranceExpiry: item.insuranceExpiry ? new Date(item.insuranceExpiry).toISOString().split('T')[0] : '2026-12-31',
            nextServiceKm: item.nextServiceKm || 10000,
            odometerKm: item.odometerKm || 0,
          }));
          setVehicles(mapped);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    fetchFleet();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const newVehicle: FleetVehicle = {
      id: `flt_${Date.now()}`,
      name,
      plate: licensePlate,
      gps: gpsCoordinates,
      driver: driverName || 'Unassigned',
      insurancePolicy,
      insuranceExpiry,
      nextServiceKm,
      odometerKm,
    };

    try {
      const res = await fetch('/api/resources/fleet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          serialNumber: serialNumber || `FLT-${Date.now().toString().slice(-5)}`,
          licensePlate,
          gpsCoordinates,
          driverName,
          insurancePolicy,
          insuranceExpiry,
          odometerKm,
          nextServiceKm,
          acquisitionCost,
        }),
      });

      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        if (res.status === 409 || json?.error?.code === 'P2002') {
          alert(`Serial Code "${serialNumber}" already exists in the database. Please enter a unique serial code.`);
          return;
        }
      }

      fetchFleet();
    } catch (err) {
      setVehicles([newVehicle, ...vehicles]);
    }

    setModalOpen(false);
  };

  const [trips] = useState([
    { time: 'Today, 9:00 AM', vehicle: 'Toyota Hilux', route: 'Depot A to Block C Site', status: 'COMPLETED' },
    { time: 'Today, 10:15 AM', vehicle: 'Isuzu Tipper', route: 'Cement Mill to Sydney North Yard', status: 'IN_TRANSIT' }
  ]);

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Fleet Telemetry & Vehicles Tracker"
        description="Verify active service fleet coordinates, check insurance expiry policies, and audit trip schedules."
        actions={
          <button 
            onClick={() => { setName(''); setSerialNumber(''); setLicensePlate(''); setModalOpen(true); }}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] transition-all shadow-md"
          >
            <Plus className="h-4 w-4" />
            <span>Onboard Fleet Vehicle</span>
          </button>
        }
      />

      <div className="grid gap-6 md:grid-cols-3">
        {/* Vehicles list */}
        <div className="md:col-span-2 space-y-4">
          {vehicles.length === 0 && (
            <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center text-xs font-semibold text-muted-foreground">
              No fleet vehicles found. Onboard a vehicle to start fleet tracking.
            </div>
          )}
          {vehicles.map((v) => {
            const serviceDue = v.nextServiceKm - v.odometerKm;
            const needsService = serviceDue <= 3000;

            return (
              <div key={v.id} className="p-5 rounded-xl border border-border bg-card shadow-sm flex flex-col space-y-3 hover:border-primary/20 transition-all text-left relative">
                <div className="flex items-start justify-between border-b border-border pb-2.5">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Truck className="h-4.5 w-4.5 text-primary" />
                      <h4 className="font-extrabold text-xs text-foreground uppercase tracking-wide">{v.name}</h4>
                    </div>
                    <span className="text-[10px] text-muted-foreground block font-bold">Plate: {v.plate}</span>
                  </div>
                  {needsService && (
                    <span className="text-[8px] font-black px-1.5 py-0.5 rounded border uppercase bg-amber-500/10 text-amber-600 border-amber-500/20 animate-pulse flex items-center gap-0.5">
                      <AlertCircle className="h-3 w-3 shrink-0" /> Service Due Soon
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4 text-xs text-muted-foreground">
                  <div className="space-y-0.5">
                    <span className="text-[9px] font-bold uppercase block">GPS Coordinates:</span>
                    <span className="font-semibold text-foreground flex items-center gap-1"><MapPin className="h-3.5 w-3.5 text-primary shrink-0" /> {v.gps}</span>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-[9px] font-bold uppercase block">Insurance Details:</span>
                    <span className="font-semibold text-foreground block">Ref: {v.insurancePolicy} (Exp: {v.insuranceExpiry})</span>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-[9px] font-bold uppercase block">Odometer / Service Target:</span>
                    <span className="font-semibold text-foreground block">{v.odometerKm.toLocaleString()} Km / {v.nextServiceKm.toLocaleString()} Km</span>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-[9px] font-bold uppercase block">Assigned Driver:</span>
                    <span className="font-semibold text-foreground block">{v.driver}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Trips log */}
        <div className="p-5 rounded-xl border border-border bg-card shadow-sm space-y-4">
          <h4 className="text-xs font-black text-foreground uppercase tracking-wide border-b border-border pb-2.5 flex items-center gap-1.5">
            <Clock className="h-4.5 w-4.5 text-primary" /> Active Trips Log
          </h4>
          <div className="divide-y divide-border">
            {trips.map((trip, idx) => (
              <div key={idx} className="py-3 flex items-center justify-between text-xs hover:bg-secondary/10 px-2 rounded transition-all">
                <div className="space-y-1">
                  <span className="font-bold text-foreground block">{trip.vehicle}</span>
                  <span className="text-[10px] text-muted-foreground block">{trip.route}</span>
                  <span className="text-[8px] text-muted-foreground block">{trip.time}</span>
                </div>
                <span className={cn(
                  "text-[8px] font-black px-1.5 py-0.5 rounded border uppercase shrink-0",
                  trip.status === 'COMPLETED' ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' : 'bg-blue-500/10 text-blue-600 border-blue-500/20 animate-pulse'
                )}>{trip.status.replace('_', ' ')}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200 text-left">
            <div className="flex items-center justify-between p-5 border-b border-border">
              <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider">Onboard Fleet Vehicle</h3>
              <button onClick={() => setModalOpen(false)} className="p-1 rounded-md hover:bg-secondary text-muted-foreground"><X className="h-4 w-4" /></button>
            </div>
            <form onSubmit={handleCreate} className="p-5 space-y-4">
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Vehicle Name</label>
                <input type="text" value={name} onChange={e => setName(e.target.value)} required placeholder="e.g. Isuzu NPR Tipper" className="w-full px-3 py-2 mt-1 text-xs rounded-md border border-border bg-background focus:outline-none" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Serial Code</label>
                  <input type="text" value={serialNumber} onChange={e => setSerialNumber(e.target.value)} required placeholder="FLT-00451" className="w-full px-3 py-2 mt-1 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">License Plate</label>
                  <input type="text" value={licensePlate} onChange={e => setLicensePlate(e.target.value)} required placeholder="NSW-FLE-902" className="w-full px-3 py-2 mt-1 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Assigned Driver</label>
                  <input type="text" value={driverName} onChange={e => setDriverName(e.target.value)} placeholder="Driver Name" className="w-full px-3 py-2 mt-1 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Insurance Policy Ref</label>
                  <input type="text" value={insurancePolicy} onChange={e => setInsurancePolicy(e.target.value)} required className="w-full px-3 py-2 mt-1 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Insurance Expiry Date</label>
                  <input type="date" value={insuranceExpiry} onChange={e => setInsuranceExpiry(e.target.value)} required className="w-full px-3 py-2 mt-1 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Odometer Reading (Km)</label>
                  <input type="number" value={odometerKm} onChange={e => setOdometerKm(Number(e.target.value))} required className="w-full px-3 py-2 mt-1 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Next Service Target (Km)</label>
                  <input type="number" value={nextServiceKm} onChange={e => setNextServiceKm(Number(e.target.value))} required className="w-full px-3 py-2 mt-1 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Acquisition Cost ($)</label>
                  <input type="number" value={acquisitionCost} onChange={e => setAcquisitionCost(Number(e.target.value))} required className="w-full px-3 py-2 mt-1 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-xs font-bold rounded-lg border border-border bg-background hover:bg-secondary">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65]">Save Fleet Vehicle</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
