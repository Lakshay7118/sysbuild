'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { 
  Building, User, MapPin, ClipboardList, ShieldCheck, HelpCircle, Truck, Clock, AlertCircle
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
  const [vehicles] = useState<FleetVehicle[]>([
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

  const [trips] = useState([
    { time: 'Today, 9:00 AM', vehicle: 'Toyota Hilux', route: 'Depot A to Block C Site', status: 'COMPLETED' },
    { time: 'Today, 10:15 AM', vehicle: 'Isuzu Tipper', route: 'Cement Mill to Sydney North Yard', status: 'IN_TRANSIT' }
  ]);

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Fleet Telemetry & Vehicles Tracker"
        description="Verify active service fleet coordinates, check insurance expiry policies, and audit trip schedules."
      />

      <div className="grid gap-6 md:grid-cols-3">
        {/* Vehicles list */}
        <div className="md:col-span-2 space-y-4">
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
    </div>
  );
}
