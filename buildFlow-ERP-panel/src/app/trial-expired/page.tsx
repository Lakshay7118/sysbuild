'use client';

import React from 'react';
import Link from 'next/link';
import { CreditCard, Mail, ArrowRight, Shield, Zap, Users, BarChart2 } from 'lucide-react';

export default function TrialExpiredPage() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="w-full max-w-lg space-y-8">
        {/* Header */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center justify-center h-16 w-16 rounded-2xl bg-primary/10 border border-primary/20 mx-auto mb-2">
            <CreditCard className="h-8 w-8 text-primary" />
          </div>
          <h1 className="text-2xl font-black text-foreground">Trial Expired</h1>
          <p className="text-sm text-muted-foreground max-w-sm mx-auto leading-relaxed">
            Your 14-day free trial has ended. Upgrade to a paid plan to continue accessing BuildFlow ERP and retain all your data.
          </p>
        </div>

        {/* Feature Highlights */}
        <div className="grid grid-cols-2 gap-3">
          {[
            { icon: Shield, label: 'Your Data is Safe', desc: 'All your data is preserved and waiting' },
            { icon: Zap, label: 'Instant Activation', desc: 'Resume access within minutes of payment' },
            { icon: Users, label: 'All Modules', desc: 'Full access to CRM, Projects, Finance & more' },
            { icon: BarChart2, label: 'AI-Powered', desc: 'AI assistant and analytics included' },
          ].map(item => (
            <div key={item.label} className="p-4 rounded-xl border border-border bg-card">
              <item.icon className="h-5 w-5 text-primary mb-2" />
              <p className="text-xs font-bold text-foreground">{item.label}</p>
              <p className="text-[10px] text-muted-foreground mt-0.5">{item.desc}</p>
            </div>
          ))}
        </div>

        {/* CTA Buttons */}
        <div className="space-y-3">
          <Link href="/subscription" className="flex items-center justify-center gap-2 w-full py-3 text-sm font-bold rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 transition-all shadow-lg shadow-primary/20">
            <CreditCard className="h-4 w-4" />
            <span>Upgrade Plan</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
          <a href="mailto:support@buildflow.io" className="flex items-center justify-center gap-2 w-full py-3 text-sm font-semibold rounded-xl border border-border bg-card hover:bg-secondary text-foreground transition-all">
            <Mail className="h-4 w-4" />
            <span>Contact Sales</span>
          </a>
        </div>

        <p className="text-center text-[10px] text-muted-foreground">
          Need an extension? Contact{' '}
          <a href="mailto:support@buildflow.io" className="text-primary underline">support@buildflow.io</a>
        </p>
      </div>
    </div>
  );
}
