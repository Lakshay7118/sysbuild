'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { 
  Building, Sliders, Palette, ShieldCheck, Mail, Database, Globe
} from 'lucide-react';
import { cn } from '@/lib/utils';

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<'COMPANY' | 'BRANDING' | 'TAXES' | 'EMAIL' | 'INTEGRATIONS' | 'SECURITY'>('COMPANY');

  const [companyName, setCompanyName] = useState('BuildIntegrity Pty Ltd');
  const [brandingAccent, setBrandingAccent] = useState('#0F4C81');
  const [taxRate, setTaxRate] = useState(10); // 10% GST
  const [currency, setCurrency] = useState('AUD ($)');

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="ERP Workspace Configurations Settings"
        description="Verify system core settings, taxes brackets, branding palettes, and third-party API keys."
      />

      <div className="grid gap-6 md:grid-cols-4">
        {/* Left side configurations tabs */}
        <div className="p-4 rounded-xl border border-border bg-card/65 flex flex-col space-y-1.5">
          <span className="text-[9px] font-black text-muted-foreground uppercase tracking-wider block mb-2">Workspace Categories</span>
          {[
            { id: 'COMPANY', label: 'Company Profile', icon: Building },
            { id: 'BRANDING', label: 'Accent Branding', icon: Palette },
            { id: 'TAXES', label: 'Taxes & Currency', icon: Sliders },
            { id: 'EMAIL', label: 'Email, SMS, WA', icon: Mail },
            { id: 'SECURITY', label: 'Workspace Security', icon: ShieldCheck },
            { id: 'INTEGRATIONS', label: 'Integrations Desk', icon: Globe }
          ].map(tab => {
            const Icon = tab.icon;
            return (
              <button 
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={cn(
                  "w-full px-3 py-2 rounded-lg text-xs font-bold text-left transition-all flex items-center gap-2.5",
                  activeTab === tab.id 
                    ? "bg-[#0F4C81]/10 text-primary" 
                    : "hover:bg-secondary/15 text-muted-foreground"
                )}
              >
                <Icon className="h-4.5 w-4.5 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Right side config panel viewport */}
        <div className="md:col-span-3 p-5 rounded-xl border border-border bg-card shadow-sm flex flex-col text-xs text-foreground">
          <h4 className="font-extrabold text-xs text-foreground uppercase tracking-wide border-b border-border pb-2.5 mb-4">Configuration Panel Settings</h4>

          {activeTab === 'COMPANY' && (
            <div className="space-y-4">
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase block mb-1.5">Company Legal Title</label>
                <input type="text" value={companyName} onChange={e => setCompanyName(e.target.value)} className="w-full max-w-sm px-3 py-2 text-xs rounded-md border border-border bg-background focus:outline-none" />
              </div>
              <span className="text-[10px] text-muted-foreground font-semibold">Changes are logged in the administration audit ledger trails.</span>
            </div>
          )}

          {activeTab === 'BRANDING' && (
            <div className="space-y-4">
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase block mb-1.5">Branding Primary Accent Hex</label>
                <input type="color" value={brandingAccent} onChange={e => setBrandingAccent(e.target.value)} className="h-9 w-24 rounded border border-border bg-background focus:outline-none" />
              </div>
            </div>
          )}

          {activeTab === 'TAXES' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 max-w-md">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase block mb-1.5">Taxes (GST %)</label>
                  <input type="number" value={taxRate} onChange={e => setTaxRate(Number(e.target.value))} className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase block mb-1.5">Currency Reference</label>
                  <select value={currency} onChange={e => setCurrency(e.target.value)} className="w-full px-2 py-2 text-xs rounded-md border border-border bg-background focus:outline-none">
                    <option value="AUD ($)">Australian Dollar (AUD)</option>
                    <option value="USD ($)">US Dollar (USD)</option>
                    <option value="EUR (€)">Euro (EUR)</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'EMAIL' && (
            <div className="space-y-3">
              <div className="p-3 border border-border rounded-lg bg-secondary/15 flex justify-between items-center">
                <span className="font-bold">Email Dispatch Server SMTP</span>
                <span className="text-[8px] font-black px-1.5 py-0.5 rounded border bg-emerald-500/10 text-emerald-600 border-emerald-500/20 uppercase">Connected</span>
              </div>
              <div className="p-3 border border-border rounded-lg bg-secondary/15 flex justify-between items-center">
                <span className="font-bold">SMS Provider Gateway API Hook</span>
                <span className="text-[8px] font-black px-1.5 py-0.5 rounded border bg-emerald-500/10 text-emerald-600 border-emerald-500/20 uppercase">Connected</span>
              </div>
            </div>
          )}

          {activeTab === 'SECURITY' && (
            <div className="space-y-3">
              <div className="p-3 border border-border rounded-lg bg-secondary/15 flex justify-between items-center">
                <span className="font-bold">MFA Dual Authentication enforcement</span>
                <span className="text-[8px] font-black px-1.5 py-0.5 rounded border bg-emerald-500/10 text-emerald-600 border-emerald-500/20 uppercase">ACTIVE</span>
              </div>
            </div>
          )}

          {activeTab === 'INTEGRATIONS' && (
            <div className="space-y-2">
              <div className="p-3 border border-border rounded bg-secondary/15 flex justify-between items-center">
                <span>Google Drive Storage Link</span>
                <span className="font-bold text-primary">Connected</span>
              </div>
              <div className="p-3 border border-border rounded bg-secondary/15 flex justify-between items-center">
                <span>Slack Workspace Alerts</span>
                <span className="font-bold text-primary">Connected</span>
              </div>
            </div>
          )}

          <div className="pt-5 border-t border-border mt-5 flex justify-end">
            <button 
              onClick={() => alert('Workspace setting specifications saved successfully!')}
              className="px-4 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65]"
            >
              Save Configurations
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
