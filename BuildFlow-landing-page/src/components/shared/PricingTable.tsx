'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Check, HelpCircle, Shield, Award, CheckCircle2, Zap, Sparkles } from 'lucide-react';
import Link from 'next/link';

interface FeatureGroup {
  name: string;
  trial: boolean | string;
  starter: boolean | string;
  professional: boolean | string;
  enterprise: boolean | string;
}

const COMPARISON_ROWS: FeatureGroup[] = [
  { name: 'CRM & Leads', trial: true, starter: true, professional: true, enterprise: true },
  { name: 'Projects & Tasks', trial: 'Sample Only', starter: 'Unlimited', professional: 'Unlimited', enterprise: 'Unlimited' },
  { name: 'Procurement & RFQs', trial: true, starter: true, professional: true, enterprise: true },
  { name: 'Inventory & Warehouse', trial: true, starter: true, professional: true, enterprise: true },
  { name: 'HR & Workforce', trial: false, starter: true, professional: true, enterprise: true },
  { name: 'Finance & Invoices', trial: true, starter: true, professional: true, enterprise: true },
  { name: 'Reports & Analytics', trial: 'Basic', starter: 'Basic', professional: 'Advanced', enterprise: 'Custom' },
  { name: 'Approval Workflows', trial: false, starter: false, professional: true, enterprise: true },
  { name: 'Audit Logs', trial: false, starter: false, professional: true, enterprise: true },
  { name: 'Vendor Portal', trial: false, starter: false, professional: true, enterprise: true },
  { name: 'Customer Portal', trial: false, starter: false, professional: true, enterprise: true },
  { name: 'API Access', trial: false, starter: false, professional: false, enterprise: true },
  { name: 'SSO (SAML)', trial: false, starter: false, professional: false, enterprise: true },
  { name: 'White Label', trial: false, starter: false, professional: false, enterprise: true },
  { name: 'AI Coprocessor', trial: false, starter: false, professional: 'Add-on', enterprise: true }
];

export default function PricingTable() {
  return (
    <section id="pricing" className="bg-slate-50/50 py-24 border-b border-slate-200 relative overflow-hidden bg-dot-pattern">
      <div className="absolute inset-0 bg-gradient-to-b from-white/80 via-transparent to-slate-50/80 pointer-events-none" />
      
      <div className="relative z-10 mx-auto max-w-7xl px-6 md:px-12 space-y-24">
        
        {/* Header Section */}
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 tracking-tight leading-tight">
            Simple Pricing for Every Construction Business
          </h2>
          <p className="text-sm sm:text-base text-slate-500 font-light leading-relaxed">
            Start free, scale with your projects, and upgrade only when your business grows.
          </p>
        </div>

        {/* 4 Premium Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch pt-8">
          
          {/* Card 1: FREE TRIAL */}
          <motion.div 
            whileHover={{ y: -5 }}
            transition={{ type: 'spring', stiffness: 300, damping: 20 }}
            className="bg-white border border-slate-200/80 rounded-[22px] p-6 shadow-sm shadow-slate-100 flex flex-col justify-between"
          >
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Free Trial</span>
                <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-100/50 uppercase tracking-wide">
                  14 Days
                </span>
              </div>
              <div className="space-y-1 text-left">
                <h4 className="text-3xl font-black text-slate-900 font-mono">Free</h4>
                <p className="text-xs text-slate-500 font-light leading-normal">
                  Perfect for exploring BuildFlow before choosing a subscription.
                </p>
              </div>
              <hr className="border-slate-100" />
              <ul className="space-y-2.5 text-xs text-left text-slate-600">
                <li className="flex items-center gap-2 font-medium">
                  <Check className="h-4.5 w-4.5 text-blue-600 flex-shrink-0" /> Full ERP access
                </li>
                <li className="flex items-center gap-2 font-medium">
                  <Check className="h-4.5 w-4.5 text-blue-600 flex-shrink-0" /> Up to 5 users
                </li>
                <li className="flex items-center gap-2 font-medium">
                  <Check className="h-4.5 w-4.5 text-blue-600 flex-shrink-0" /> Sample project
                </li>
                <li className="flex items-center gap-2 font-medium">
                  <Check className="h-4.5 w-4.5 text-blue-600 flex-shrink-0" /> Dashboard access
                </li>
                <li className="flex items-center gap-2 font-medium">
                  <Check className="h-4.5 w-4.5 text-blue-600 flex-shrink-0" /> CRM & Procurement
                </li>
                <li className="flex items-center gap-2 font-medium">
                  <Check className="h-4.5 w-4.5 text-blue-600 flex-shrink-0" /> Inventory & Finance
                </li>
                <li className="flex items-center gap-2 font-medium">
                  <Check className="h-4.5 w-4.5 text-blue-600 flex-shrink-0" /> Reports & Email Support
                </li>
              </ul>
            </div>
            <div className="pt-8 space-y-3">
              <Link href="/signup?plan=free-trial" className="w-full text-center block py-2.5 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs transition-colors">
                Start Free Trial
              </Link>
              <p className="text-[10px] text-slate-400 text-center font-medium">No Credit Card Required</p>
            </div>
          </motion.div>

          {/* Card 2: STARTER */}
          <motion.div 
            whileHover={{ y: -5 }}
            transition={{ type: 'spring', stiffness: 300, damping: 20 }}
            className="bg-white border border-slate-200/80 rounded-[22px] p-6 shadow-sm shadow-slate-100 flex flex-col justify-between"
          >
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Starter</span>
              </div>
              <div className="space-y-1 text-left">
                <h4 className="text-xl sm:text-2xl font-black text-slate-900">Starting from</h4>
                <p className="text-xl font-bold text-blue-600 font-mono">₹9,999<span className="text-xs text-slate-500 font-light">/month</span></p>
                <p className="text-xs text-slate-500 font-light leading-normal">
                  Perfect for small contractors and startups.
                </p>
              </div>
              <hr className="border-slate-100" />
              <ul className="space-y-2.5 text-xs text-left text-slate-600">
                <li className="flex items-center gap-2 font-medium">
                  <Check className="h-4.5 w-4.5 text-blue-600 flex-shrink-0" /> Everything in Trial
                </li>
                <li className="flex items-center gap-2 font-medium">
                  <Check className="h-4.5 w-4.5 text-blue-600 flex-shrink-0" /> Unlimited Projects
                </li>
                <li className="flex items-center gap-2 font-medium">
                  <Check className="h-4.5 w-4.5 text-blue-600 flex-shrink-0" /> 20 Users Included
                </li>
                <li className="flex items-center gap-2 font-medium">
                  <Check className="h-4.5 w-4.5 text-blue-600 flex-shrink-0" /> Procurement & Inventory
                </li>
                <li className="flex items-center gap-2 font-medium">
                  <Check className="h-4.5 w-4.5 text-blue-600 flex-shrink-0" /> Finance & Roster HR
                </li>
                <li className="flex items-center gap-2 font-medium">
                  <Check className="h-4.5 w-4.5 text-blue-600 flex-shrink-0" /> Reports & Mobile Ready
                </li>
              </ul>
            </div>
            <div className="pt-8">
              <Link href="/signup?plan=starter" className="w-full text-center block py-2.5 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs transition-colors">
                Choose Starter
              </Link>
            </div>
          </motion.div>

          {/* Card 3: PROFESSIONAL (Most Popular highlighted) */}
          <motion.div 
            whileHover={{ y: -5 }}
            transition={{ type: 'spring', stiffness: 300, damping: 20 }}
            className="bg-white border-2 border-blue-500 rounded-[22px] p-6 shadow-lg shadow-blue-500/5 relative flex flex-col justify-between"
          >
            <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-blue-600 text-white font-bold text-[10px] tracking-wider uppercase px-4 py-1 rounded-full shadow-md">
              Most Popular
            </div>
            
            <div className="space-y-6 pt-2">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-bold text-blue-600 uppercase tracking-widest">Professional</span>
              </div>
              <div className="space-y-1 text-left">
                <h4 className="text-xl sm:text-2xl font-black text-slate-900">Starting from</h4>
                <p className="text-xl font-bold text-blue-600 font-mono">₹24,999<span className="text-xs text-slate-500 font-light">/month</span></p>
                <p className="text-xs text-slate-500 font-light leading-normal">
                  Our signature tier for mid-size building firms.
                </p>
              </div>
              <hr className="border-slate-100" />
              <ul className="space-y-2.5 text-xs text-left text-slate-600">
                <li className="flex items-center gap-2 font-semibold">
                  <Check className="h-4.5 w-4.5 text-blue-600 flex-shrink-0" /> Everything in Starter
                </li>
                <li className="flex items-center gap-2 font-semibold">
                  <Check className="h-4.5 w-4.5 text-blue-600 flex-shrink-0" /> Unlimited User Licenses
                </li>
                <li className="flex items-center gap-2 font-semibold">
                  <Check className="h-4.5 w-4.5 text-blue-600 flex-shrink-0" /> Multiple Branches Support
                </li>
                <li className="flex items-center gap-2 font-semibold">
                  <Check className="h-4.5 w-4.5 text-blue-600 flex-shrink-0" /> Advanced Reports & BI
                </li>
                <li className="flex items-center gap-2 font-semibold">
                  <Check className="h-4.5 w-4.5 text-blue-600 flex-shrink-0" /> Approval Workflows & Audits
                </li>
                <li className="flex items-center gap-2 font-semibold">
                  <Check className="h-4.5 w-4.5 text-blue-600 flex-shrink-0" /> Vendor & Customer Portals
                </li>
                <li className="flex items-center gap-2 font-semibold">
                  <Check className="h-4.5 w-4.5 text-blue-600 flex-shrink-0" /> Priority 24/7 SLA Support
                </li>
              </ul>
            </div>
            <div className="pt-8">
              <Link href="/signup?plan=professional" className="w-full text-center block py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-md shadow-blue-500/10 transition-colors">
                Get Professional
              </Link>
            </div>
          </motion.div>

          {/* Card 4: ENTERPRISE */}
          <motion.div 
            whileHover={{ y: -5 }}
            transition={{ type: 'spring', stiffness: 300, damping: 20 }}
            className="bg-white border border-slate-200/80 rounded-[22px] p-6 shadow-sm shadow-slate-100 flex flex-col justify-between"
          >
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Enterprise</span>
              </div>
              <div className="space-y-1 text-left">
                <h4 className="text-xl sm:text-2xl font-black text-slate-900">Custom</h4>
                <p className="text-xl font-bold text-blue-600 font-mono">Contact Sales</p>
                <p className="text-xs text-slate-500 font-light leading-normal">
                  For large construction companies and organizations.
                </p>
              </div>
              <hr className="border-slate-100" />
              <ul className="space-y-2.5 text-xs text-left text-slate-600">
                <li className="flex items-center gap-2 font-medium">
                  <Check className="h-4.5 w-4.5 text-blue-600 flex-shrink-0" /> Everything in Professional
                </li>
                <li className="flex items-center gap-2 font-medium">
                  <Check className="h-4.5 w-4.5 text-blue-600 flex-shrink-0" /> Unlimited Companies & entities
                </li>
                <li className="flex items-center gap-2 font-medium">
                  <Check className="h-4.5 w-4.5 text-blue-600 flex-shrink-0" /> Dedicated Account Manager
                </li>
                <li className="flex items-center gap-2 font-medium">
                  <Check className="h-4.5 w-4.5 text-blue-600 flex-shrink-0" /> Custom Integrations & APIs
                </li>
                <li className="flex items-center gap-2 font-medium">
                  <Check className="h-4.5 w-4.5 text-blue-600 flex-shrink-0" /> SSO (SAML) & Enterprise Security
                </li>
                <li className="flex items-center gap-2 font-medium">
                  <Check className="h-4.5 w-4.5 text-blue-600 flex-shrink-0" /> Custom SLAs & White-Labeling
                </li>
                <li className="flex items-center gap-2 font-medium text-blue-600">
                  <Sparkles className="h-4 w-4 flex-shrink-0 animate-pulse text-blue-500" /> Future AI Integration
                </li>
              </ul>
            </div>
            <div className="pt-8">
              <Link href="/contact" className="w-full text-center block py-2.5 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs transition-colors">
                Contact Sales
              </Link>
            </div>
          </motion.div>

        </div>

        {/* Clean Enterprise Comparison Table */}
        <div className="pt-16 text-left space-y-6">
          <h3 className="text-xl font-bold text-slate-900 tracking-tight">Compare Plans & Modules</h3>
          <div className="overflow-x-auto border border-slate-200/60 rounded-2xl bg-white shadow-sm shadow-slate-100/50">
            <table className="w-full text-left border-collapse text-xs font-medium">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200/60 text-slate-500 font-bold font-mono text-[10px] tracking-wider">
                  <th className="p-4 sm:p-5 w-[40%]">Modules & Parameters</th>
                  <th className="p-4 sm:p-5 text-center">Trial</th>
                  <th className="p-4 sm:p-5 text-center">Starter</th>
                  <th className="p-4 sm:p-5 text-center">Professional</th>
                  <th className="p-4 sm:p-5 text-center">Enterprise</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {COMPARISON_ROWS.map((row) => (
                  <tr key={row.name} className="hover:bg-slate-50/50 transition-colors">
                    <td className="p-4 font-semibold text-slate-800">{row.name}</td>
                    
                    {/* Trial */}
                    <td className="p-4 text-center">
                      {typeof row.trial === 'boolean' ? (
                        row.trial ? <Check className="h-4.5 w-4.5 text-blue-500 mx-auto" /> : <span className="text-slate-300">—</span>
                      ) : (
                        <span className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded text-[10px]">{row.trial}</span>
                      )}
                    </td>

                    {/* Starter */}
                    <td className="p-4 text-center">
                      {typeof row.starter === 'boolean' ? (
                        row.starter ? <Check className="h-4.5 w-4.5 text-blue-500 mx-auto" /> : <span className="text-slate-300">—</span>
                      ) : (
                        <span className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded text-[10px]">{row.starter}</span>
                      )}
                    </td>

                    {/* Professional */}
                    <td className="p-4 text-center">
                      {typeof row.professional === 'boolean' ? (
                        row.professional ? <Check className="h-4.5 w-4.5 text-blue-500 mx-auto" /> : <span className="text-slate-300">—</span>
                      ) : (
                        <span className="bg-blue-50 text-blue-600 border border-blue-100 px-2 py-0.5 rounded text-[10px] font-bold">{row.professional}</span>
                      )}
                    </td>

                    {/* Enterprise */}
                    <td className="p-4 text-center">
                      {typeof row.enterprise === 'boolean' ? (
                        row.enterprise ? <Check className="h-4.5 w-4.5 text-blue-500 mx-auto" /> : <span className="text-slate-300">—</span>
                      ) : (
                        <span className="bg-emerald-50 text-emerald-700 border border-emerald-100 px-2 py-0.5 rounded text-[10px] font-bold">{row.enterprise}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Trust & Testimonials Section */}
        <div className="pt-16 border-t border-slate-200/80 space-y-12">
          
          <div className="text-center space-y-2">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Enterprise Trust</span>
            <h4 className="text-lg font-bold text-slate-800">Trusted by Modern Construction Companies</h4>
          </div>

          {/* Scrolling Logos Row */}
          <div className="flex flex-wrap items-center justify-center gap-8 sm:gap-16 opacity-50 grayscale hover:grayscale-0 transition-all duration-300">
            <span className="font-mono font-bold text-sm tracking-wide text-slate-500">APEX_DEVELOPERS</span>
            <span className="font-mono font-bold text-sm tracking-wide text-slate-500">BLUESCOPE_STEEL</span>
            <span className="font-mono font-bold text-sm tracking-wide text-slate-500">SYNERGY_BUILD</span>
            <span className="font-mono font-bold text-sm tracking-wide text-slate-500">HANSON_SUPPLIES</span>
            <span className="font-mono font-bold text-sm tracking-wide text-slate-500">PROCORE_PARTNER</span>
          </div>

          {/* Testimonial Quote */}
          <div className="max-w-3xl mx-auto bg-white border border-slate-200/50 p-6 rounded-2xl shadow-sm text-center space-y-4">
            <p className="text-xs sm:text-sm text-slate-600 italic leading-relaxed">
              "Moving from isolated excel spreadsheets to BuildFlow's integrated BOQ baseline and PO approvals has completely stopped our procurement cost leaks. We recovered our entire subscription cost in the first 30 days."
            </p>
            <div className="text-[10px] font-bold text-slate-450 uppercase tracking-wider">
              — Sarah Jenkins, Project Director at Apex Developers Group
            </div>
          </div>

          {/* Uptime & Compliance badges */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-4 text-center max-w-4xl mx-auto">
            <div className="p-4 bg-white border border-slate-200/60 rounded-2xl flex items-center justify-center gap-3">
              <Zap className="h-5 w-5 text-blue-600" />
              <div className="text-left text-xs">
                <span className="font-bold text-slate-800 block">99.9% Uptime Guarantee</span>
                <span className="text-[10px] text-slate-400">Backed by SLA reliability</span>
              </div>
            </div>
            <div className="p-4 bg-white border border-slate-200/60 rounded-2xl flex items-center justify-center gap-3">
              <Shield className="h-5 w-5 text-blue-600" />
              <div className="text-left text-xs">
                <span className="font-bold text-slate-800 block">Enterprise Security</span>
                <span className="text-[10px] text-slate-400">ISO 27001 & SOC2 Compliant</span>
              </div>
            </div>
            <div className="p-4 bg-white border border-slate-200/60 rounded-2xl flex items-center justify-center gap-3">
              <Award className="h-5 w-5 text-blue-600" />
              <div className="text-left text-xs">
                <span className="font-bold text-slate-800 block">Verified Signatures</span>
                <span className="text-[10px] text-slate-400">Compliant with digital audit laws</span>
              </div>
            </div>
          </div>

        </div>

      </div>
    </section>
  );
}
