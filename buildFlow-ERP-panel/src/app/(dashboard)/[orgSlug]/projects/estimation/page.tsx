'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { 
  Layers, DollarSign, Calculator, Save, CheckCircle2, ShieldCheck, FileCheck
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { fetchProjectOptions, persistSelectedProjectId, resolveSelectedProjectId, type ProjectOption } from '@/lib/project-flow';

export default function EstimationPage() {
  const [projectsList, setProjectsList] = useState<ProjectOption[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  
  const [materialCost, setMaterialCost] = useState(0);
  const [labourCost, setLabourCost] = useState(0);
  const [equipmentCost, setEquipmentCost] = useState(0);
  const [transportCost, setTransportCost] = useState(0);
  const [overheadCost, setOverheadCost] = useState(0);
  const [profitMargin, setProfitMargin] = useState(15); // %
  const [estimationStatus, setEstimationStatus] = useState<'DRAFT' | 'APPROVED_BASELINE'>('DRAFT');


  useEffect(() => {
    fetchProjectOptions().then((list) => {
      setProjectsList(list);
      setSelectedProjectId(resolveSelectedProjectId(list));
    });
  }, []);

  useEffect(() => {
    const loadEstimation = async () => {
      if (!selectedProjectId) return;

      const res = await fetch(`/api/estimation?projectId=${encodeURIComponent(selectedProjectId)}`);
      const json = await res.json();
      const estimate = json?.data;

      if (json?.success && estimate) {
        setMaterialCost(Number(estimate.materialCost || 0));
        setLabourCost(Number(estimate.labourCost || 0));
        setEquipmentCost(Number(estimate.equipmentCost || 0));
        setTransportCost(Number(estimate.transportCost || 0));
        setOverheadCost(Number(estimate.overheadCost || 0));
        setProfitMargin(Number(estimate.profitMargin || 0));
        setEstimationStatus(estimate.status || 'DRAFT');
      } else {
        setMaterialCost(0);
        setLabourCost(0);
        setEquipmentCost(0);
        setTransportCost(0);
        setOverheadCost(0);
        setProfitMargin(15);
        setEstimationStatus('DRAFT');
      }
    };

    loadEstimation().catch((err) => console.error('Failed to load estimation:', err));
  }, [selectedProjectId]);

  const handleSelectProject = (id: string) => {
    setSelectedProjectId(id);
    persistSelectedProjectId(id);
  };

  const calculateSubtotal = () => {
    return materialCost + labourCost + equipmentCost + transportCost + overheadCost;
  };

  const calculateGrandTotal = () => {
    const sub = calculateSubtotal();
    const profitVal = (sub * profitMargin) / 100;
    return sub + profitVal;
  };

  const handleSave = async () => {
    try {
      const res = await fetch('/api/estimation', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: selectedProjectId,
          materialCost,
          labourCost,
          equipmentCost,
          transportCost,
          overheadCost,
          profitMargin,
          status: 'DRAFT'
        })
      });
      if (!res.ok) {
        const errorBody = await res.json().catch(() => null);
        throw new Error(errorBody?.error?.message || 'Failed to save estimate');
      }
      setEstimationStatus('DRAFT');
      alert(`Cost estimate saved for selected project! Estimated cost updated to ${formatCurrency(calculateGrandTotal())}.`);
    } catch (err) {
      console.error('Failed to save estimate:', err);
    }
  };

  const handleApproveBaseline = async () => {
    try {
      const res = await fetch('/api/estimation', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: selectedProjectId,
          materialCost,
          labourCost,
          equipmentCost,
          transportCost,
          overheadCost,
          profitMargin,
          status: 'APPROVED_BASELINE'
        })
      });
      if (!res.ok) {
        const errorBody = await res.json().catch(() => null);
        throw new Error(errorBody?.error?.message || 'Failed to approve baseline');
      }
      setEstimationStatus('APPROVED_BASELINE');
      alert(`PM Sign-off Complete! Cost Estimate of ${formatCurrency(calculateGrandTotal())} locked as contractual V1.0 Baseline for project.`);
    } catch (err) {
      console.error('Failed to approve baseline:', err);
    }
  };

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="2.2 Project Cost Estimation & Baseline Desk"
        description="Build cost estimate breakouts for material supply, labor, machinery leases, and overhead allocations, then apply profit margin variables before locking PM baseline."
        actions={
          <div className="flex flex-wrap items-center gap-3">
            {/* Project Selector Dropdown */}
            <div className="flex items-center gap-1.5 bg-card border border-border rounded-lg px-3 py-1.5 shadow-xs">
              <span className="text-[10px] font-extrabold uppercase text-muted-foreground tracking-wider">Project:</span>
              <select
                value={selectedProjectId}
                onChange={(e) => handleSelectProject(e.target.value)}
                className="bg-transparent text-xs font-bold text-foreground focus:outline-none cursor-pointer"
              >
                {projectsList.map((p) => (
                  <option key={p.id} value={p.id} className="bg-card text-foreground">
                    {p.name} ({p.code || 'PRJ'})
                  </option>
                ))}
              </select>
            </div>

            <button 
              onClick={handleSave}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg border border-border bg-card hover:bg-secondary text-foreground transition-all cursor-pointer shadow-xs"
            >
              <Save className="h-4 w-4" />
              <span>Save Draft Estimate</span>
            </button>
            <button 
              onClick={handleApproveBaseline}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition-all shadow-md cursor-pointer"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>Approve V1.0 Baseline</span>
            </button>
          </div>
        }
      />

      <div className="grid gap-6 md:grid-cols-3">
        {/* Estimator inputs form */}
        <div className="md:col-span-2 p-5 rounded-xl border border-border bg-card shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-2.5">
            <h4 className="text-xs font-black text-foreground uppercase tracking-wide flex items-center gap-1.5">
              <Calculator className="h-4.5 w-4.5 text-[#0F4C81]" /> Cost Breakdown Calculator
            </h4>
            <span className={cn(
              "text-[9px] font-black px-2 py-0.5 rounded border uppercase",
              estimationStatus === 'APPROVED_BASELINE' ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' : 'bg-amber-500/10 text-amber-600 border-amber-500/20'
            )}>
              {estimationStatus.replace('_', ' ')}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-[10px] font-bold text-muted-foreground uppercase">Material Supply Cost ($)</label>
              <input 
                type="number" 
                value={materialCost} 
                onChange={e => setMaterialCost(Number(e.target.value))} 
                className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none focus:border-primary/50 text-foreground font-semibold" 
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-muted-foreground uppercase">Labour Workforce Offset ($)</label>
              <input 
                type="number" 
                value={labourCost} 
                onChange={e => setLabourCost(Number(e.target.value))} 
                className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none focus:border-primary/50 text-foreground font-semibold" 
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
                className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none focus:border-primary/50 text-foreground font-semibold" 
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-muted-foreground uppercase">Transportation & Logistics ($)</label>
              <input 
                type="number" 
                value={transportCost} 
                onChange={e => setTransportCost(Number(e.target.value))} 
                className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none focus:border-primary/50 text-foreground font-semibold" 
              />
            </div>
          </div>

          <div>
            <label className="text-[10px] font-bold text-muted-foreground uppercase">Site Overheads & Safety Contingency ($)</label>
            <input 
              type="number" 
              value={overheadCost} 
              onChange={e => setOverheadCost(Number(e.target.value))} 
              className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none focus:border-primary/50 text-foreground font-semibold" 
            />
          </div>

          {/* Margin Slider */}
          <div className="pt-2 border-t border-border/80 space-y-2">
            <div className="flex justify-between text-[10px] font-bold text-muted-foreground uppercase">
              <span>Applied Profit Margin:</span>
              <span className="text-[#0F4C81] font-extrabold">{profitMargin}%</span>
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
            <h4 className="text-xs font-black text-foreground uppercase tracking-wide border-b border-border pb-2.5">Baseline Summary</h4>
            
            <div className="text-xs space-y-3.5 text-muted-foreground">
              <div className="flex justify-between">
                <span>Total Base Subtotal:</span>
                <span className="font-semibold text-foreground">{formatCurrency(calculateSubtotal())}</span>
              </div>
              <div className="flex justify-between">
                <span>Profit Margin ({profitMargin}%):</span>
                <span className="font-semibold text-emerald-500">+{formatCurrency((calculateSubtotal() * profitMargin) / 100)}</span>
              </div>
              <div className="flex justify-between border-t border-border/80 pt-3">
                <span className="font-bold text-foreground text-[11px] uppercase">Final Baseline Target:</span>
                <span className="font-black text-[#0F4C81] text-sm">{formatCurrency(calculateGrandTotal())}</span>
              </div>
            </div>
          </div>

          <button 
            onClick={handleApproveBaseline}
            className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <FileCheck className="h-4 w-4" /> Lock Contractual Baseline
          </button>
        </div>
      </div>
    </div>
  );
}
