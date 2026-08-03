'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Briefcase, Calculator, Calendar, ShoppingCart, Warehouse, 
  Hammer, Layers, Wallet, Users, BarChart3, Folder, Sparkles,
  ArrowRight, FileText, CheckCircle2, AlertTriangle, ShieldCheck, Activity, TrendingUp
} from 'lucide-react';

interface Stage {
  id: number;
  name: string;
  icon: React.ComponentType<any>;
  description: string;
  kpi: string;
  status: string;
  statusColor: string;
}

const LIFECYCLE_STAGES: Stage[] = [
  {
    id: 1,
    name: 'Lead Management',
    icon: Briefcase,
    description: 'Capture enquiries, manage clients, track opportunities, convert leads into projects.',
    kpi: '142+ Enquiries',
    status: 'Active Pipeline',
    statusColor: 'bg-emerald-500'
  },
  {
    id: 2,
    name: 'Quotation & Estimation',
    icon: Calculator,
    description: 'Prepare quotations, BOQs, estimates, and automated approval workflows.',
    kpi: 'BOQs Locked',
    status: 'Ready',
    statusColor: 'bg-blue-500'
  },
  {
    id: 3,
    name: 'Project Planning',
    icon: Calendar,
    description: 'Create projects, milestones, schedules, WBS, resource plans, and project timelines.',
    kpi: 'Gantt: 85% On-Time',
    status: 'Planning',
    statusColor: 'bg-indigo-500'
  },
  {
    id: 4,
    name: 'Procurement',
    icon: ShoppingCart,
    description: 'Purchase requests, RFQs, purchase orders, vendors, and approval workflow.',
    kpi: '98% Approval Rate',
    status: 'Audited',
    statusColor: 'bg-violet-500'
  },
  {
    id: 5,
    name: 'Inventory & Warehouse',
    icon: Warehouse,
    description: 'Track materials, stock movement, inward/outward entries, and warehouse management.',
    kpi: '$4.2M Stock Value',
    status: 'In Stock',
    statusColor: 'bg-teal-500'
  },
  {
    id: 6,
    name: 'Site Execution',
    icon: Hammer,
    description: 'Daily progress reports, site updates, labour management, quality inspections, and safety observations.',
    kpi: 'DPRs: 100% Filed',
    status: 'On Schedule',
    statusColor: 'bg-emerald-500'
  },
  {
    id: 7,
    name: 'Equipment Management',
    icon: Layers,
    description: 'Track machinery, maintenance schedules, utilization, and equipment costs.',
    kpi: '92% Utilization',
    status: 'Inspected',
    statusColor: 'bg-amber-500'
  },
  {
    id: 8,
    name: 'Finance',
    icon: Wallet,
    description: 'Invoices, budgets, expenses, cash flow, vendor payments, and project profitability.',
    kpi: 'Margin: +18.4%',
    status: 'Profitable',
    statusColor: 'bg-emerald-500'
  },
  {
    id: 9,
    name: 'HR & Workforce',
    icon: Users,
    description: 'Attendance, payroll, leave management, employee records, and workforce productivity.',
    kpi: '154 Active Crew',
    status: 'Checked In',
    statusColor: 'bg-blue-500'
  },
  {
    id: 10,
    name: 'Reports & Analytics',
    icon: BarChart3,
    description: 'Real-time dashboards, KPIs, project performance, and executive insights.',
    kpi: 'ROI: +24% Year',
    status: 'Optimized',
    statusColor: 'bg-cyan-500'
  },
  {
    id: 11,
    name: 'Document Management',
    icon: Folder,
    description: 'Store contracts, drawings, BOQs, blueprints, approvals, and project files securely.',
    kpi: '42k+ Files Secure',
    status: 'Certified',
    statusColor: 'bg-indigo-500'
  },
  {
    id: 12,
    name: 'AI Ready',
    icon: Sparkles,
    description: 'AI-powered project assistant, document intelligence, risk prediction, and forecasting.',
    kpi: 'Coming Soon',
    status: 'Preview Active',
    statusColor: 'bg-rose-500'
  }
];

export default function WorkflowShowcase() {
  const [activeStep, setActiveStep] = useState<number>(1);
  const containerRef = useRef<HTMLDivElement>(null);

  // Auto scroll/play step updates to make the dashboard feel alive if user is idle
  useEffect(() => {
    const timer = setInterval(() => {
      setActiveStep((prev) => (prev % LIFECYCLE_STAGES.length) + 1);
    }, 8000);
    return () => clearInterval(timer);
  }, []);

  return (
    <section id="lifecycle-showcase" ref={containerRef} className="relative overflow-hidden border-b border-slate-200 bg-slate-50 py-16 text-slate-800 bg-dot-pattern sm:py-24">
      <div className="absolute inset-0 bg-gradient-to-b from-white/95 via-transparent to-slate-50 pointer-events-none" />
      
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 md:px-12">
        
        {/* Header Section */}
        <div className="mx-auto mb-12 max-w-3xl space-y-4 text-center sm:mb-20">
          <div className="inline-flex items-center gap-1.5 text-[10px] font-bold text-blue-600 uppercase tracking-widest bg-blue-500/10 px-2.5 py-1 border border-blue-500/20 rounded-full">
            <Activity className="h-3 w-3 text-blue-500" /> Integrated Lifecycle
          </div>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-slate-900 leading-tight">
            Everything Construction. <span className="text-blue-600">One Intelligent Platform.</span>
          </h2>
          <p className="text-sm sm:text-base text-slate-500 leading-relaxed font-light">
            From the first client meeting to project completion, BuildFlow connects every department into one seamless workflow.
          </p>
        </div>

        {/* 12-Step Visual Flow Panel */}
        <div className="grid min-w-0 grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-16">
          
          {/* Left Column (5/12 width): Lifecycle Interactive Timeline */}
          <div className="min-w-0 max-h-[700px] space-y-3 overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-slate-200 scrollbar-track-transparent sm:pr-3 lg:col-span-5">
            {LIFECYCLE_STAGES.map((stage) => {
              const Icon = stage.icon;
              const isActive = activeStep === stage.id;
              
              return (
                <div key={stage.id} className="relative">
                  {/* Flow line connection between items */}
                  {stage.id < LIFECYCLE_STAGES.length && (
                    <div className="absolute left-[34px] top-16 bottom-0 w-[2px] bg-slate-200 pointer-events-none z-0">
                      {isActive && (
                        <motion.div 
                          className="absolute inset-x-0 top-0 bg-blue-500"
                          initial={{ height: 0 }}
                          animate={{ height: '100%' }}
                          transition={{ duration: 0.8 }}
                        />
                      )}
                    </div>
                  )}

                  <button
                    onClick={() => setActiveStep(stage.id)}
                    className={`w-full text-left p-4 rounded-2xl border transition-all duration-300 flex items-start gap-4 z-10 relative cursor-pointer ${
                      isActive 
                        ? 'bg-white border-blue-400 shadow-md shadow-slate-200/50' 
                        : 'bg-white/60 border-slate-200/60 hover:bg-white hover:border-slate-300'
                    }`}
                  >
                    {/* Circle icon */}
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-colors duration-300 ${
                      isActive 
                        ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20' 
                        : 'bg-slate-100 text-slate-500'
                    }`}>
                      <Icon className="h-5 w-5 transition-transform duration-300 hover:rotate-12" />
                    </div>

                    <div className="flex-1 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-slate-400 tracking-wider">
                          STEP {stage.id.toString().padStart(2, '0')}
                        </span>
                        {stage.id === 12 && (
                          <span className="text-[8px] font-bold tracking-widest text-rose-600 uppercase bg-rose-50 border border-rose-200/60 px-1.5 py-0.5 rounded-md">
                            Coming Soon
                          </span>
                        )}
                      </div>
                      
                      <h4 className={`text-[14px] font-bold transition-colors ${
                        isActive ? 'text-slate-900' : 'text-slate-700'
                      }`}>
                        {stage.name}
                      </h4>
                      
                      <p className="text-xs text-slate-500 leading-normal font-light">
                        {stage.description}
                      </p>

                      {/* KPI & Status Tag bar */}
                      <div className="flex items-center gap-3 pt-1 text-[10px] font-medium text-slate-450">
                        <span className="bg-slate-100 px-2 py-0.5 rounded border border-slate-200/40">
                          {stage.kpi}
                        </span>
                        <span className="flex items-center gap-1">
                          <span className={`h-1.5 w-1.5 rounded-full ${stage.statusColor}`} />
                          {stage.status}
                        </span>
                      </div>
                    </div>
                  </button>
                </div>
              );
            })}
          </div>

          {/* Right Column (7/12 width): Sticky Live Mock ERP Dashboard */}
          <div className="lg:col-span-7 lg:sticky lg:top-24 w-full">
            <div className="bg-white border border-slate-200/70 p-5 rounded-3xl shadow-xl shadow-slate-200/60">
              
              {/* Browser bar mock header */}
              <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
                <div className="flex space-x-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-200" />
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-200" />
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-200" />
                </div>
                <div className="min-w-0 max-w-[48%] truncate rounded-lg border border-slate-100 bg-slate-50 px-2 py-1 font-mono text-[9px] text-slate-400 sm:px-10 sm:text-[10px]">
                  app.buildflow.erp/project/harbour-tower/workflow
                </div>
                <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                  {LIFECYCLE_STAGES[activeStep - 1].name}
                </span>
              </div>

              {/* Live Dynamic Dashboard Screen Container */}
              <div className="relative flex min-h-[340px] flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/40 bg-slate-50/50 p-3 sm:min-h-[380px] sm:p-5">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeStep}
                    initial={{ opacity: 0, y: 10, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -10, scale: 0.98 }}
                    transition={{ duration: 0.4 }}
                    className="space-y-4 w-full"
                  >
                    {/* Render specific widgets depending on step */}

                    {/* Step 1: Lead Management */}
                    {activeStep === 1 && (
                      <div className="space-y-3">
                        <div className="flex justify-between items-center bg-white p-3 border border-slate-200/60 rounded-xl shadow-sm">
                          <span className="text-xs font-bold text-slate-700">Enquiries Pipeline</span>
                          <span className="text-[10px] font-bold text-emerald-650 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-100">Conversion Rate: 34%</span>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          <div className="bg-white p-3 border border-slate-200/50 rounded-xl text-center space-y-1">
                            <span className="text-[10px] text-slate-400 font-medium">New Leads</span>
                            <h5 className="font-mono text-base font-black text-slate-800">42</h5>
                          </div>
                          <div className="bg-white p-3 border border-slate-200/50 rounded-xl text-center space-y-1">
                            <span className="text-[10px] text-slate-400 font-medium">Estimating</span>
                            <h5 className="font-mono text-base font-black text-blue-600">18</h5>
                          </div>
                          <div className="bg-white p-3 border border-slate-200/50 rounded-xl text-center space-y-1">
                            <span className="text-[10px] text-slate-400 font-medium">Won Opportunities</span>
                            <h5 className="font-mono text-base font-black text-emerald-600">82</h5>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Step 2: Quotation & Estimation */}
                    {activeStep === 2 && (
                      <div className="space-y-3 text-left">
                        <div className="bg-white p-3.5 border border-slate-200/60 rounded-xl shadow-sm space-y-2">
                          <div className="flex justify-between items-center text-xs">
                            <span className="font-bold text-slate-800">Harbour Tower BOQ Baseline</span>
                            <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-100">Draft LOCKED</span>
                          </div>
                          <div className="space-y-1 text-[10px] font-mono">
                            <div className="flex justify-between py-1 border-b border-slate-100">
                              <span>Structural Concrete (32Mpa)</span>
                              <span className="font-bold text-slate-800">$184,200</span>
                            </div>
                            <div className="flex justify-between py-1 border-b border-slate-100">
                              <span>Reinforcement Steel Mesh</span>
                              <span className="font-bold text-slate-800">$94,500</span>
                            </div>
                            <div className="flex justify-between py-1">
                              <span>Excavator Earthworks (Sub)</span>
                              <span className="font-bold text-slate-800">$54,000</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Step 3: Project Planning */}
                    {activeStep === 3 && (
                      <div className="space-y-3 text-left">
                        <div className="bg-white p-3.5 border border-slate-200/60 rounded-xl shadow-sm space-y-3">
                          <span className="text-xs font-bold text-slate-800 block">Milestone Timeline</span>
                          <div className="space-y-2.5">
                            <div className="flex items-center gap-3">
                              <span className="h-2 w-2 rounded-full bg-emerald-500" />
                              <div className="flex-1 text-[10px] flex justify-between">
                                <span className="text-slate-600">Pour Foundation slab</span>
                                <span className="font-mono text-slate-400">100% Completed</span>
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              <span className="h-2 w-2 rounded-full bg-blue-500" />
                              <div className="flex-1 text-[10px] flex justify-between">
                                <span className="text-slate-600 font-bold">Erect Tower Crane Level 2</span>
                                <span className="font-mono text-blue-600">In Progress (85%)</span>
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              <span className="h-2 w-2 rounded-full bg-slate-300" />
                              <div className="flex-1 text-[10px] flex justify-between">
                                <span className="text-slate-500">BOQ lock signoff phase</span>
                                <span className="font-mono text-slate-400">Scheduled: Aug 12</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Step 4: Procurement */}
                    {activeStep === 4 && (
                      <div className="space-y-3 text-left">
                        <div className="bg-white p-3.5 border border-slate-200/60 rounded-xl shadow-sm space-y-2.5">
                          <div className="flex justify-between items-center text-xs">
                            <span className="font-bold text-slate-800">PO #2026-118 (Hanson Cement)</span>
                            <span className="text-[10px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded border border-amber-100 animate-pulse">Signature Required</span>
                          </div>
                          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex justify-between items-center text-[10px]">
                            <span className="text-slate-500">Order Quantity / Amount:</span>
                            <span className="font-bold font-mono text-slate-700">120 bags • $42,500</span>
                          </div>
                          <div className="flex justify-end gap-2 pt-1 text-[10px]">
                            <button className="px-2.5 py-1 border border-slate-200 rounded-lg text-slate-500">Decline</button>
                            <button className="px-2.5 py-1 bg-blue-600 text-white rounded-lg font-bold shadow-sm shadow-blue-500/10">Approve PO</button>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Step 5: Inventory & Warehouse */}
                    {activeStep === 5 && (
                      <div className="space-y-3 text-left">
                        <div className="bg-white p-3.5 border border-slate-200/60 rounded-xl shadow-sm space-y-2">
                          <span className="text-xs font-bold text-slate-800 block">Warehouse Stock levels</span>
                          <div className="space-y-3 pt-1">
                            <div>
                              <div className="flex justify-between text-[9px] text-slate-500 font-bold mb-1">
                                <span>Structural Steel Mesh</span>
                                <span className="font-mono">82% Stocked (420 tons)</span>
                              </div>
                              <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                                <div className="h-full w-[82%] bg-blue-500" />
                              </div>
                            </div>
                            <div>
                              <div className="flex justify-between text-[9px] text-slate-500 font-bold mb-1">
                                <span>32Mpa Cement Bags</span>
                                <span className="font-mono text-rose-500">15% Stocked (45 bags - LOW)</span>
                              </div>
                              <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                                <div className="h-full w-[15%] bg-rose-500" />
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Step 6: Site Execution */}
                    {activeStep === 6 && (
                      <div className="space-y-3 text-left">
                        <div className="bg-white p-3.5 border border-slate-200/60 rounded-xl shadow-sm space-y-2.5">
                          <div className="flex justify-between items-center text-xs">
                            <span className="font-bold text-slate-800">Daily Site Progress Logs</span>
                            <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">Active checked</span>
                          </div>
                          <p className="text-[10px] text-slate-550 leading-relaxed font-light">
                            "Completed concrete pour level 2 elevator shaft at 14:15. Weather was optimal. Structural concrete samples collected for laboratory validation."
                          </p>
                          <div className="flex gap-2 text-[9px] font-mono text-slate-450 border-t border-slate-100 pt-2.5">
                            <span>Author: Sarah Jenkins (Foreman)</span>
                            <span>•</span>
                            <span>Time: Today, 15:40</span>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Step 7: Equipment Management */}
                    {activeStep === 7 && (
                      <div className="space-y-3 text-left">
                        <div className="bg-white p-3.5 border border-slate-200/60 rounded-xl shadow-sm space-y-2.5">
                          <span className="text-xs font-bold text-slate-800 block">Active Machinery Status</span>
                          <div className="space-y-1.5 text-[10px] font-mono">
                            <div className="flex justify-between py-1 border-b border-slate-100">
                              <span>🏗️ Liebherr Tower Crane</span>
                              <span className="text-emerald-600 font-bold bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-100">Active (94%)</span>
                            </div>
                            <div className="flex justify-between py-1 border-b border-slate-100">
                              <span>🚜 Caterpillar Excavator</span>
                              <span className="text-blue-600 font-bold bg-blue-50 px-1.5 py-0.5 rounded border border-blue-100">Maintenance (Aug 15)</span>
                            </div>
                            <div className="flex justify-between py-1">
                              <span>🚚 Concrete Mixer truck #14</span>
                              <span className="text-slate-450">Idle / Stockyard</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Step 8: Finance */}
                    {activeStep === 8 && (
                      <div className="space-y-3 text-left">
                        <div className="bg-white p-3.5 border border-slate-200/60 rounded-xl shadow-sm space-y-2">
                          <span className="text-xs font-bold text-slate-800 block">Cash Flow Profitability</span>
                          <div className="grid grid-cols-2 gap-3 pt-1">
                            <div className="p-2 border border-slate-100 rounded-lg space-y-1">
                              <span className="text-[9px] text-slate-400">Total Billed</span>
                              <h6 className="font-mono text-[13px] font-black text-slate-900">$1,842,500</h6>
                            </div>
                            <div className="p-2 border border-slate-100 rounded-lg space-y-1">
                              <span className="text-[9px] text-slate-400">Direct Cost</span>
                              <h6 className="font-mono text-[13px] font-black text-slate-900">$1,510,200</h6>
                            </div>
                          </div>
                          <div className="p-2 bg-emerald-50 border border-emerald-100 rounded-lg flex justify-between items-center text-[10px] font-bold text-emerald-700">
                            <span>Project profit Margin:</span>
                            <span>+18.4% (+$332,300)</span>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Step 9: HR & Workforce */}
                    {activeStep === 9 && (
                      <div className="space-y-3 text-left">
                        <div className="bg-white p-3.5 border border-slate-200/60 rounded-xl shadow-sm space-y-2">
                          <span className="text-xs font-bold text-slate-800 block">Site Check-In Geofence compliance</span>
                          <div className="space-y-1 text-[10px] font-mono">
                            <div className="flex justify-between py-1 border-b border-slate-100">
                              <span>Carl Sagan (Lead Placer)</span>
                              <span className="text-emerald-600 font-bold">Checked In (5m radius)</span>
                            </div>
                            <div className="flex justify-between py-1 border-b border-slate-100">
                              <span>Sarah Connor (Safety)</span>
                              <span className="text-emerald-600 font-bold">Checked In (12m radius)</span>
                            </div>
                            <div className="flex justify-between py-1">
                              <span>John Doe (Carpenter)</span>
                              <span className="text-rose-500 font-bold animate-pulse">Out of Bounds (1.2km)</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Step 10: Reports & Analytics */}
                    {activeStep === 10 && (
                      <div className="space-y-3 text-left">
                        <div className="bg-white p-3.5 border border-slate-200/60 rounded-xl shadow-sm space-y-2">
                          <span className="text-xs font-bold text-slate-800 block">Executive KPI summary</span>
                          <div className="grid grid-cols-2 gap-2 pt-1 font-mono text-[10px]">
                            <div className="p-2 bg-slate-50 border border-slate-100 rounded-lg">
                              <span className="text-slate-400 block mb-0.5 text-[8px]">BOQ WASTE</span>
                              <span className="font-bold text-slate-800">-4.2% optimized</span>
                            </div>
                            <div className="p-2 bg-slate-50 border border-slate-100 rounded-lg">
                              <span className="text-slate-400 block mb-0.5 text-[8px]">SAFETY RATINGS</span>
                              <span className="font-bold text-emerald-600">100% compliant</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Step 11: Document Management */}
                    {activeStep === 11 && (
                      <div className="space-y-3 text-left">
                        <div className="bg-white p-3.5 border border-slate-200/60 rounded-xl shadow-sm space-y-2">
                          <span className="text-xs font-bold text-slate-800 block">CAD Blueprints Version history</span>
                          <div className="space-y-1 text-[10px] font-mono">
                            <div className="flex justify-between py-1.5 border-b border-slate-100">
                              <span>📍 Floorplan_Level_03.dwg</span>
                              <span className="font-bold text-slate-800">v3 (Active Approved)</span>
                            </div>
                            <div className="flex justify-between py-1.5 border-b border-slate-100">
                              <span>📍 Foundation_Structural_v2.pdf</span>
                              <span className="text-slate-400">v2 (Superseeded)</span>
                            </div>
                            <div className="flex justify-between py-1.5">
                              <span>📍 HVAC_Chillers_Estimator.xlsx</span>
                              <span className="font-bold text-slate-800">v1 (Locked)</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Step 12: AI Ready */}
                    {activeStep === 12 && (
                      <div className="space-y-3 text-left">
                        <div className="bg-slate-950 border border-slate-900 text-slate-300 p-4 rounded-xl space-y-3 font-mono text-[10px] shadow-lg shadow-black/35">
                          <div className="flex justify-between items-center border-b border-slate-850 pb-2">
                            <div className="flex items-center gap-1.5">
                              <Sparkles className="h-3.5 w-3.5 text-blue-500 animate-pulse" />
                              <span className="text-white font-bold">BuildFlow AI Coprocessor</span>
                            </div>
                            <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
                          </div>
                          <div className="space-y-1">
                            <p className="text-slate-400">admin@buildflow$ ./query-risks.py --project="Harbour Tower"</p>
                            <div className="p-2 bg-slate-900 border border-slate-850 rounded-lg text-slate-350 space-y-1 text-[9px]">
                              <span className="text-blue-500 font-bold text-[8px] uppercase tracking-wider block">[Predictive Triggered]</span>
                              <p>Wind speeds exceed 52km/h tomorrow. Crane suspension likelihood: 85%.</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </motion.div>
                </AnimatePresence>

                {/* Bottom dashboard summary KPI */}
                <div className="border-t border-slate-200/50 pt-4 flex items-center justify-between text-[10px] font-bold text-slate-400 font-mono">
                  <span>SYSTEM DATABASE STATUS: CONNECTED</span>
                  <span>SYNCED • 100% SECURE</span>
                </div>
              </div>
            </div>
          </div>

        </div>

        {/* Enterprise Metrics Counter Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 pt-16 border-t border-slate-200 mt-24">
          <div className="text-center space-y-1">
            <h4 className="text-3xl sm:text-4xl font-black text-blue-600 font-mono">500+</h4>
            <p className="text-xs text-slate-500 font-medium">Construction Companies</p>
          </div>
          <div className="text-center space-y-1">
            <h4 className="text-3xl sm:text-4xl font-black text-blue-600 font-mono">10M+</h4>
            <p className="text-xs text-slate-500 font-medium">Project Tasks Managed</p>
          </div>
          <div className="text-center space-y-1">
            <h4 className="text-3xl sm:text-4xl font-black text-blue-600 font-mono">100K+</h4>
            <p className="text-xs text-slate-500 font-medium">Documents Processed</p>
          </div>
          <div className="text-center space-y-1">
            <h4 className="text-3xl sm:text-4xl font-black text-blue-600 font-mono">99.9%</h4>
            <p className="text-xs text-slate-500 font-medium">Platform Availability</p>
          </div>
        </div>

      </div>
    </section>
  );
}
