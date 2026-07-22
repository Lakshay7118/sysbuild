'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { 
  Layers, DollarSign, Calculator, HelpCircle, Save, CheckCircle
} from 'lucide-react';
import { cn } from '@/lib/utils';

export default function EstimationPage() {
  const [materialCost, setMaterialCost] = useState(850000);
  const [labourCost, setLabourCost] = useState(250000);
  const [equipmentCost, setEquipmentCost] = useState(180000);
  const [transportCost, setTransportCost] = useState(45000);
  const [overheadCost, setOverheadCost] = useState(120000);
  const [profitMargin, setProfitMargin] = useState(15); // %

  const calculateSubtotal = () => {
    return materialCost + labourCost + equipmentCost + transportCost + overheadCost;
  };

  const calculateGrandTotal = () => {
    const sub = calculateSubtotal();
    const profitVal = (sub * profitMargin) / 100;
    return sub + profitVal;
  };

  const handleSave = () => {
    alert('Project estimate saved and locked under V1.0-draft database schema!');
  };

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Project Cost Estimation Desk"
        description="Run cost breakouts for materials, labor, equipment leases, and overhead allocations, then apply profit margin variables."
      />

      <div className="grid gap-6 md:grid-cols-3">
        {/* Estimator inputs form */}
        <div className="md:col-span-2 p-5 rounded-xl border border-border bg-card shadow-sm space-y-4">
          <h4 className="text-xs font-black text-foreground uppercase tracking-wide border-b border-border pb-2.5 flex items-center gap-1">
            <Calculator className="h-4.5 w-4.5 text-primary" /> Cost Breakdown Calculator
          </h4>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-[10px] font-bold text-muted-foreground uppercase">Material Supply Cost ($)</label>
              <input 
                type="number" 
                value={materialCost} 
                onChange={e => setMaterialCost(Number(e.target.value))} 
                className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none focus:border-primary/50 text-foreground" 
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-muted-foreground uppercase">Labour Workforce Offset ($)</label>
              <input 
                type="number" 
                value={labourCost} 
                onChange={e => setLabourCost(Number(e.target.value))} 
                className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none focus:border-primary/50 text-foreground" 
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-[10px] font-bold text-muted-foreground uppercase">Machinery & Heavy Equipment ($)</label>
              <input 
                type="number" 
                value={equipmentCost} 
                onChange={e => setEquipmentCost(Number(e.target.value))} 
                className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none focus:border-primary/50 text-foreground" 
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-muted-foreground uppercase">Transportation & Logistics ($)</label>
              <input 
                type="number" 
                value={transportCost} 
                onChange={e => setTransportCost(Number(e.target.value))} 
                className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none focus:border-primary/50 text-foreground" 
              />
            </div>
          </div>

          <div>
            <label className="text-[10px] font-bold text-muted-foreground uppercase">Site Overheads & Safety Contingency ($)</label>
            <input 
              type="number" 
              value={overheadCost} 
              onChange={e => setOverheadCost(Number(e.target.value))} 
              className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none focus:border-primary/50 text-foreground" 
            />
          </div>

          {/* Margin Slider */}
          <div className="pt-2 border-t border-border/80 space-y-2">
            <div className="flex justify-between text-[10px] font-bold text-muted-foreground uppercase">
              <span>Applied Profit Margin:</span>
              <span className="text-primary font-extrabold">{profitMargin}%</span>
            </div>
            <input 
              type="range" 
              min="0" 
              max="50" 
              value={profitMargin} 
              onChange={e => setProfitMargin(Number(e.target.value))}
              className="w-full h-1.5 bg-secondary rounded-lg appearance-none cursor-pointer accent-[#0F4C81]"
            />
          </div>
        </div>

        {/* Estimate Invoice Summary desk */}
        <div className="p-5 rounded-xl border border-border bg-card shadow-sm flex flex-col justify-between h-full space-y-6">
          <div className="space-y-4">
            <h4 className="text-xs font-black text-foreground uppercase tracking-wide border-b border-border pb-2.5">Estimation Summary</h4>
            
            <div className="text-xs space-y-3.5 text-muted-foreground">
              <div className="flex justify-between">
                <span>Total Project Base Subtotal:</span>
                <span className="font-semibold text-foreground">{formatCurrency(calculateSubtotal())}</span>
              </div>
              <div className="flex justify-between">
                <span>Profit Yield ({profitMargin}%):</span>
                <span className="font-semibold text-emerald-500">+{formatCurrency((calculateSubtotal() * profitMargin) / 100)}</span>
              </div>
              <div className="flex justify-between border-t border-border/80 pt-3">
                <span className="font-bold text-foreground text-[11px] uppercase">Final Estimated Bid:</span>
                <span className="font-black text-primary text-sm">{formatCurrency(calculateGrandTotal())}</span>
              </div>
            </div>
          </div>

          <button 
            onClick={handleSave}
            className="w-full py-2.5 rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] text-xs font-bold shadow-md flex items-center justify-center gap-1.5"
          >
            <Save className="h-4 w-4" /> Save Estimate Layout
          </button>
        </div>
      </div>
    </div>
  );
}
