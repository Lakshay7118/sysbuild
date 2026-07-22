'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { 
  Bell, Mail, MessageSquare, Smartphone, Check, ShieldCheck
} from 'lucide-react';
import { cn } from '@/lib/utils';

export default function NotificationsPage() {
  const [channels, setChannels] = useState({
    inApp: true,
    email: true,
    sms: false,
    whatsapp: true,
    push: false
  });

  const [categories, setCategories] = useState({
    approvals: { email: true, push: true, sms: false },
    leads: { email: false, push: false, sms: false },
    projects: { email: true, push: true, sms: true },
    inventory: { email: true, push: false, sms: false },
    finance: { email: true, push: true, sms: false },
    safety: { email: true, push: true, sms: true },
    hr: { email: false, push: false, sms: false }
  });

  const toggleChannel = (channel: keyof typeof channels) => {
    setChannels(prev => ({ ...prev, [channel]: !prev[channel] }));
  };

  const toggleCategory = (cat: keyof typeof categories, channel: 'email' | 'push' | 'sms') => {
    setCategories(prev => ({
      ...prev,
      [cat]: {
        ...prev[cat],
        [channel]: !prev[cat][channel]
      }
    }));
  };

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Notification Center Configurations"
        description="Configure communication channels for in-app alert prompts, email summaries, SMS dispatch, WhatsApp status alerts, and push updates."
      />

      <div className="grid gap-6 md:grid-cols-3 text-xs text-foreground">
        {/* Channels toggles */}
        <div className="p-5 rounded-xl border border-border bg-card shadow-sm space-y-4">
          <h4 className="font-extrabold text-xs text-foreground uppercase tracking-wide border-b border-border pb-2.5 flex items-center gap-1.5">
            <Bell className="h-4.5 w-4.5 text-primary animate-pulse" /> Alert Delivery Channels
          </h4>
          <div className="space-y-3">
            {[
              { id: 'inApp', label: 'In-App Alerts Dashboard', icon: Bell },
              { id: 'email', label: 'Email Notifications Summary', icon: Mail },
              { id: 'sms', label: 'SMS Dispatch Messages', icon: Smartphone },
              { id: 'whatsapp', label: 'WhatsApp Status Alerts', icon: MessageSquare },
              { id: 'push', label: 'Browser Push Notifications', icon: Bell }
            ].map((channel) => {
              const Icon = channel.icon;
              const isEnabled = channels[channel.id as keyof typeof channels];

              return (
                <div 
                  key={channel.id}
                  onClick={() => toggleChannel(channel.id as any)}
                  className="p-3 border border-border rounded-lg bg-secondary/15 flex items-center justify-between cursor-pointer hover:bg-secondary/25 transition-all"
                >
                  <span className="flex items-center gap-2"><Icon className="h-4 w-4 text-primary shrink-0" /> {channel.label}</span>
                  <span className={cn(
                    "text-[8px] font-black px-1.5 py-0.5 rounded border uppercase",
                    isEnabled ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' : 'bg-secondary border-border text-muted-foreground'
                  )}>{isEnabled ? 'Enabled':'Disabled'}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Matrix settings */}
        <div className="md:col-span-2 p-5 rounded-xl border border-border bg-card shadow-sm space-y-4 text-left">
          <h4 className="font-extrabold text-xs text-foreground uppercase tracking-wide border-b border-border pb-2.5">Alert Categories Channels Mapping</h4>
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border text-muted-foreground font-semibold">
                <th className="pb-2.5">Category Name</th>
                <th className="pb-2.5 text-center">Email</th>
                <th className="pb-2.5 text-center">Push Notifications</th>
                <th className="pb-2.5 text-center">SMS Alert</th>
              </tr>
            </thead>
            <tbody>
              {Object.keys(categories).map((catName) => {
                const catObj = categories[catName as keyof typeof categories];

                return (
                  <tr key={catName} className="border-b border-border/40 hover:bg-secondary/10">
                    <td className="py-3 font-bold text-foreground capitalize">{catName} Alerts</td>
                    <td className="py-3 text-center">
                      <input 
                        type="checkbox" 
                        checked={catObj.email} 
                        onChange={() => toggleCategory(catName as any, 'email')}
                        className="rounded border-border text-primary"
                      />
                    </td>
                    <td className="py-3 text-center">
                      <input 
                        type="checkbox" 
                        checked={catObj.push} 
                        onChange={() => toggleCategory(catName as any, 'push')}
                        className="rounded border-border text-primary"
                      />
                    </td>
                    <td className="py-3 text-center">
                      <input 
                        type="checkbox" 
                        checked={catObj.sms} 
                        onChange={() => toggleCategory(catName as any, 'sms')}
                        className="rounded border-border text-primary"
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
