'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Building2, ArrowRight, FileSpreadsheet, ShieldCheck, HardHat, Compass, Sparkles 
} from 'lucide-react';

interface IntroSlideshowProps {
  onFinish: () => void;
}

export default function IntroSlideshow({ onFinish }: IntroSlideshowProps) {
  const [currentSlide, setCurrentSlide] = useState(0);

  const slides = [
    {
      id: 0,
      title: 'Pioneering Construction Intelligence',
      subtitle: 'BuildFlow Enterprise ERP',
      description: 'Digitize your entire workflow from structural foundation concrete pours to final compliance handovers. Connect site teams and finance ledger grids on a single, secure multi-tenant platform.',
      icon: Building2,
      color: 'text-blue-600',
      bgGlow: 'bg-blue-500/5',
      visual: (
        <div className="relative w-full h-full flex items-center justify-center bg-slate-50 rounded-2xl border border-slate-200 overflow-hidden shadow-sm p-6">
          <div className="absolute inset-0 bg-dot-pattern opacity-30" />
          <div className="z-10 text-center space-y-4">
            <div className="h-16 w-16 bg-blue-600/10 text-blue-600 border border-blue-500/20 rounded-2xl flex items-center justify-center mx-auto shadow-md">
              <Building2 className="h-8 w-8" />
            </div>
            <div className="space-y-1">
              <div className="text-slate-950 font-bold text-sm">Sydney Harbour Tower</div>
              <div className="text-[10px] text-slate-500">Project Portfolio Active Scope</div>
            </div>
            <div className="w-48 h-1.5 bg-slate-200 rounded-full overflow-hidden mx-auto border border-slate-350">
              <motion.div 
                animate={{ width: ['0%', '42%', '42%'] }} 
                transition={{ duration: 1.5, repeat: Infinity, repeatDelay: 1 }}
                className="h-full bg-blue-600" 
              />
            </div>
            <span className="text-[9px] text-slate-500 block font-mono">Status: Active • 42% Complete</span>
          </div>
        </div>
      )
    },
    {
      id: 1,
      title: 'Dynamic BOQ Sheets & Budget Locks',
      subtitle: 'Accurate Quantity Estimations',
      description: 'Import Excel worksheets or design inline categories (Foundation, Superstructure). Lock budgets to form a relational baseline target, preventing cost overruns before buying begins.',
      icon: FileSpreadsheet,
      color: 'text-blue-650',
      bgGlow: 'bg-blue-500/5',
      visual: (
        <div className="relative w-full h-full flex flex-col justify-between bg-slate-50 rounded-2xl border border-slate-200 overflow-hidden shadow-sm p-6 text-left">
          <div className="flex justify-between items-center text-[10px] text-slate-550">
            <span className="font-mono">Worksheet: L12_Slab.xlsx</span>
            <span className="text-blue-600 font-bold bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200 uppercase tracking-widest text-[8px]">
              Baseline Locked
            </span>
          </div>
          <div className="space-y-2 font-mono text-[9px] text-slate-600">
            <div className="grid grid-cols-3 border-b border-slate-200 pb-1 text-slate-400 font-bold">
              <span>Item Description</span>
              <span className="text-right">Qty</span>
              <span className="text-right">Total</span>
            </div>
            <div className="grid grid-cols-3">
              <span className="truncate">Excavation sandstone</span>
              <span className="text-right">15,000</span>
              <span className="text-right text-slate-900">$1,275,000</span>
            </div>
            <div className="grid grid-cols-3">
              <span className="truncate">Concrete Piling</span>
              <span className="text-right">2,400</span>
              <span className="text-right text-slate-900">$1,080,000</span>
            </div>
            <div className="grid grid-cols-3">
              <span className="truncate">Rebar Steel</span>
              <span className="text-right">1,200</span>
              <span className="text-right text-slate-900">$1,980,000</span>
            </div>
          </div>
          <div className="pt-2 border-t border-slate-200 flex justify-between items-center text-[10px]">
            <span className="text-slate-450">BOQ Baseline Sum:</span>
            <span className="font-bold text-slate-900">$4,335,000</span>
          </div>
        </div>
      )
    },
    {
      id: 2,
      title: 'Double-Signature Procurement Sign-off',
      subtitle: 'Prevent Spend Leakages',
      description: 'Audit orders against your locked BOQ limit. Purchase Orders automatically route to Project Managers for budget limits verification, then to Finance for terms release.',
      icon: ShieldCheck,
      color: 'text-emerald-650',
      bgGlow: 'bg-emerald-500/5',
      visual: (
        <div className="relative w-full h-full flex flex-col justify-between bg-slate-50 rounded-2xl border border-slate-200 overflow-hidden shadow-sm p-6 text-left">
          <div className="space-y-1">
            <div className="text-[10px] text-slate-450">Purchase Request #PO-0488</div>
            <div className="font-bold text-xs text-slate-900">BlueScope Steel Australia</div>
          </div>
          <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-2 text-[9px] font-mono">
            <div className="flex justify-between">
              <span className="text-slate-550">1. Project Manager Audit:</span>
              <span className="text-emerald-600 font-bold">✓ Signed</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-550">2. Finance Release Check:</span>
              <span className="text-blue-600 font-bold animate-pulse">⏳ Awaiting Release</span>
            </div>
          </div>
          <div className="flex justify-between items-center text-xs">
            <span className="text-slate-450">Requisition Value:</span>
            <span className="font-bold text-slate-900">$47,250</span>
          </div>
        </div>
      )
    },
    {
      id: 3,
      title: 'Site Operations Journals & AI Copilot',
      subtitle: 'Smart Site Diary Summarization',
      description: 'Log daily labor shifts and weather parameters. Our assistive AI coprocessor compiles reports, logs delay flags, and summarizes notes to sync instantly with project boards.',
      icon: HardHat,
      color: 'text-blue-600',
      bgGlow: 'bg-blue-500/5',
      visual: (
        <div className="relative w-full h-full flex flex-col justify-between bg-slate-50 rounded-2xl border border-slate-200 overflow-hidden shadow-sm p-6 text-left">
          <div className="space-y-1">
            <div className="text-[10px] text-slate-450">Field Diary Log • L14 Core Pour</div>
            <p className="text-[10px] text-slate-600 italic line-clamp-2">
              &quot;Crane operations suspended due to heavy rain. Indoor trades shifted to welding.&quot;
            </p>
          </div>
          <div className="border-t border-slate-200 pt-2 space-y-1">
            <span className="text-[8px] uppercase tracking-widest text-blue-600 font-bold bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200 inline-block">
              AI Copilot Flagged
            </span>
            <p className="text-[9px] text-slate-550">
              <strong className="text-slate-800 font-medium">Summary:</strong> Outdoor crane operations delayed due to gusts. Inside work active. Curing rates impacted.
            </p>
            <div className="flex gap-1.5 mt-1 text-[8px] font-mono">
              <span className="text-rose-600 bg-rose-500/10 px-1.5 py-0.2 rounded">⚠ Weather Delay</span>
              <span className="text-blue-600 bg-blue-50 px-1.5 py-0.2 rounded">⏳ Curing Risk</span>
            </div>
          </div>
        </div>
      )
    },
    {
      id: 4,
      title: 'GPS Geofenced Attendance Simulator',
      subtitle: 'Roster & Payroll Accuracy',
      description: 'Audit labor times accurately. Simulate site check-ins against physical geofences, mapping check-in coordinates and automatically updating payroll ledgers.',
      icon: Compass,
      color: 'text-blue-600',
      bgGlow: 'bg-blue-500/5',
      visual: (
        <div className="relative w-full h-full flex flex-col justify-between bg-slate-50 rounded-2xl border border-slate-200 overflow-hidden shadow-sm p-6 text-left">
          <div className="space-y-1">
            <h5 className="font-bold text-xs text-slate-900">GPS Geofence Geolocation</h5>
            <p className="text-[10px] text-slate-450">Radius limits check-in coordinates to 15m.</p>
          </div>
          
          <div className="relative h-20 bg-white rounded-xl border border-slate-200 overflow-hidden flex items-center justify-center">
            <div className="h-12 w-12 rounded-full border border-blue-500/40 bg-blue-50/5 flex items-center justify-center animate-pulse">
              <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
            </div>
            <div className="absolute top-3 right-6 flex items-center gap-1 text-[8px] bg-rose-50/10 text-rose-600 border border-rose-500/20 px-1 py-0.2 rounded animate-bounce">
              <span className="h-1 w-1 rounded-full bg-rose-500" /> Worker Check-in (1.2km Out!)
            </div>
          </div>

          <div className="text-[10px] text-slate-450 flex justify-between">
            <span>Roster Checked:</span>
            <span className="text-rose-600 font-bold font-mono">1 warning alert</span>
          </div>
        </div>
      )
    }
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide(prev => (prev + 1) % slides.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [slides.length]);

  const handleFinish = () => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('buildflow_intro_seen', 'true');
    }
    onFinish();
  };

  const activeSlide = slides[currentSlide];
  const IconComponent = activeSlide.icon;

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-between overflow-hidden bg-white px-4 py-6 transition-colors duration-300 sm:px-6 sm:py-12">
      
      {/* Background glows */}
      <div className={`absolute top-1/4 left-1/4 w-[400px] h-[400px] ${activeSlide.bgGlow} rounded-full blur-[100px] pointer-events-none transition-all duration-1000`} />

      {/* Top Header */}
      <div className="z-10 mx-auto flex w-full min-w-0 max-w-6xl items-center justify-between gap-3">
        <div className="flex items-center space-x-2">
          <div className="h-8 w-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shadow-lg shadow-blue-500/10">
            <Building2 className="h-4.5 w-4.5 stroke-[2.5]" />
          </div>
          <span className="truncate text-base font-black tracking-tight text-slate-900 sm:text-lg">
            Build<span className="text-blue-600">Flow</span>
            <span className="ml-1 text-[8px] bg-slate-100 border border-slate-200 text-slate-500 px-1.5 py-0.5 rounded font-bold uppercase tracking-wider">ERP</span>
          </span>
        </div>
        
        <button 
          onClick={handleFinish}
          className="text-xs font-bold text-slate-500 hover:text-slate-900 transition-colors"
        >
          Skip Intro
        </button>
      </div>

      {/* Center Layout Slide */}
      <div className="z-10 mx-auto grid w-full max-w-5xl flex-1 grid-cols-1 items-center gap-6 py-4 sm:gap-12 sm:py-8 md:grid-cols-2">
        
        {/* Texts Info */}
        <div className="text-left space-y-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentSlide}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.4 }}
              className="space-y-4"
            >
              <div className="flex items-center gap-2">
                <IconComponent className={`h-5 w-5 ${activeSlide.color}`} />
                <span className="text-[10px] font-bold tracking-widest text-slate-400 uppercase">
                  {activeSlide.subtitle}
                </span>
              </div>
              <h2 className="text-3xl font-black leading-tight tracking-tight text-slate-900 sm:text-5xl">
                {activeSlide.title}
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed font-light">
                {activeSlide.description}
              </p>
            </motion.div>
          </AnimatePresence>

          {/* Dots Indicator */}
          <div className="flex items-center space-x-2 pt-2">
            {slides.map((s, idx) => (
              <button
                key={s.id}
                onClick={() => setCurrentSlide(idx)}
                className={`h-2 rounded-full transition-all duration-300 ${
                  currentSlide === idx 
                    ? 'w-6 bg-blue-600' 
                    : 'w-2 bg-slate-200 hover:bg-slate-350'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Visual Showcase */}
        <div className="mx-auto flex h-56 w-full max-w-md items-center justify-center sm:h-72 md:max-w-none">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentSlide}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.4 }}
              className="w-full h-full"
            >
              {activeSlide.visual}
            </motion.div>
          </AnimatePresence>
        </div>

      </div>

      {/* Bottom Center Get Started button */}
      <div className="w-full text-center z-10 pt-4 flex flex-col items-center space-y-4">
        <button
          onClick={handleFinish}
          className="btn-premium px-8 py-3.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm shadow-lg shadow-blue-500/20 group rounded-xl"
        >
          Get Started <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
        </button>
        <span className="text-[10px] text-slate-400 font-mono tracking-widest uppercase flex items-center gap-1.5">
          <Sparkles className="h-3 w-3 text-blue-600 animate-pulse" /> Digitizing Construction Command Centers
        </span>
      </div>

    </div>
  );
}
