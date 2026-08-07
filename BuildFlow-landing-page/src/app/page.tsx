'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Building2, Shield, Cpu, Users, ChevronRight, ChevronLeft, BarChart3, 
  Layers, Hammer, Warehouse, FileSpreadsheet, HardHat, 
  HelpCircle, CheckCircle2, Star, ArrowRight, BookOpen, Compass, Terminal, FileText, Calendar, Check, AlertTriangle, Sparkles, Clock, Menu, X
} from 'lucide-react';
import gsap from 'gsap';
import LifecycleCarousel from '@/components/shared/LifecycleCarousel';
import WorkflowShowcase from '@/components/shared/WorkflowShowcase';
import PricingTable from '@/components/shared/PricingTable';
import { API_BASE_URL } from '@/config/api';

export default function LandingPage() {
  const [activeModuleTab, setActiveModuleTab] = useState<'boq' | 'procure' | 'site' | 'finance' | 'workforce'>('boq');
  const [activeAiTab, setActiveAiTab] = useState<'dpr' | 'site'>('dpr');
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [signedInUser, setSignedInUser] = useState<any | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const storedUser = window.localStorage.getItem('buildflow_user');
      if (storedUser) {
        try {
          setSignedInUser(JSON.parse(storedUser));
        } catch (e) {
          // ignore
        }
      }
    }
  }, []);

  const [cmsData, setCmsData] = useState<any | null>(null);
  const [isCmsDraftMode, setIsCmsDraftMode] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      if (urlParams.get('cms_draft_mode') === 'true') {
        setIsCmsDraftMode(true);
      }

      const handleMessage = (event: MessageEvent) => {
        if (event.data && event.data.type === 'BUILDFLOW_CMS_DRAFT_SYNC') {
          setCmsData({ sections: event.data.sections });
        } else if (event.data && event.data.type === 'BUILDFLOW_CMS_SCROLL_TO') {
          const el = document.getElementById(`section-${event.data.sectionId}`);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }
      };

      window.addEventListener('message', handleMessage);
      return () => window.removeEventListener('message', handleMessage);
    }
  }, []);

  const notifySectionClick = (sectionId: string) => {
    if (typeof window !== 'undefined' && isCmsDraftMode) {
      window.parent.postMessage({ type: 'BUILDFLOW_CMS_SECTION_CLICK', sectionId }, '*');
    }
  };

  useEffect(() => {
    async function loadPublishedCms() {
      if (typeof window !== 'undefined') {
        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.get('cms_draft_mode') === 'true') return;
      }

      try {
        const res = await fetch(`${API_BASE_URL}/public/website-pages/home/content`, { cache: 'no-store' });
        const json = await res.json();
        if (json.success && json.data) {
          setCmsData(json.data);
        }
      } catch (e) {
        // use default content fallback
      }
    }
    loadPublishedCms();
  }, []);

  const heroSection = cmsData?.sections?.find((s: any) => s.id === 'hero')?.data;
  const clientLogosSection = cmsData?.sections?.find((s: any) => s.id === 'client-logos')?.data;
  const statsSection = cmsData?.sections?.find((s: any) => s.id === 'stats')?.data;
  const legacyOpsSection = cmsData?.sections?.find((s: any) => s.id === 'legacy-ops')?.data;
  const featuresSection = cmsData?.sections?.find((s: any) => s.id === 'features')?.data;
  const impactStatsSection = cmsData?.sections?.find((s: any) => s.id === 'impact-stats')?.data;
  const caseStudiesSection = cmsData?.sections?.find((s: any) => s.id === 'case-studies')?.data;
  const modulesSection = cmsData?.sections?.find((s: any) => s.id === 'modules')?.data;
  const lifecycleSection = cmsData?.sections?.find((s: any) => s.id === 'lifecycle')?.data;
  const aiCopilotSection = cmsData?.sections?.find((s: any) => s.id === 'ai-copilot')?.data;
  const pricingSection = cmsData?.sections?.find((s: any) => s.id === 'pricing')?.data;
  const faqSection = cmsData?.sections?.find((s: any) => s.id === 'faq')?.data;
  const footerSection = cmsData?.sections?.find((s: any) => s.id === 'footer')?.data;

  const handleLogout = () => {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem('buildflow_user');
      setSignedInUser(null);
    }
  };

  // AI Coprocessor working state hooks
  const [aiSearchQuery, setAiSearchQuery] = useState('');
  const [terminalLogs, setTerminalLogs] = useState<string>('');
  const [isAiLoading, setIsAiLoading] = useState(false);

  useEffect(() => {
    setTerminalLogs(
      `[SYS] buildflow-coprocessor.sh initialized.\n[SYS] Active database: Sydney Harbour database\n[SYS] Ready. Select a predefined analysis below or type a query...`
    );
  }, []);

  const runCoprocessorQuery = (queryText: string) => {
    if (isAiLoading || !queryText.trim()) return;
    setIsAiLoading(true);
    setTerminalLogs(prev => prev + `\n\nadmin@buildflow$ ./query-coprocessor --ask="${queryText}"\n`);
    
    let outputText = "";
    const lowerQuery = queryText.toLowerCase();
    if (lowerQuery.includes("wind") || lowerQuery.includes("weather") || lowerQuery.includes("forecast") || lowerQuery.includes("delay")) {
      outputText = `[WARNING] HIGH WIND GUST FORECAST: wind speeds of 52km/h expected tomorrow between 09:00 - 15:00.\n[SYS] Crane suspension probability: 85%.\n[SYS] Recommendation: Reschedule roof-slab pour to Thursday to avoid delays.`;
    } else if (lowerQuery.includes("budget") || lowerQuery.includes("boq") || lowerQuery.includes("overrun") || lowerQuery.includes("limit")) {
      outputText = `[ALERT] BOQ QUANTITY LOCK WARNING: Material PO #2026-05 (Steel Reinforcement) exceeds original quantity limit by 4.2% (+$15,400).\n[SYS] Action: Requires double-signature PM override to release funding.`;
    } else if (lowerQuery.includes("crew") || lowerQuery.includes("geofence") || lowerQuery.includes("attendance") || lowerQuery.includes("roster")) {
      outputText = `[SYS] GEOFENCED COMPLIANCE REPORT: 94% (14/15 site workers verified).\n[SYS] Flagged: John Doe (Carpenter Assistant) checked in 1.2km outside geofence boundary. Roster adjusted.`;
    } else {
      outputText = `[SYS] ANALYZING RAW DATA: "${queryText}"...\n[SYS] No anomalies detected. Project database is synchronized. Daily Site Progress reports are certified for PM approval.`;
    }
    
    let logs = [
      `[SYS] CONNECTING TO SYDNEY COPROCESSOR NODE...`,
      `[SYS] SCANNING RELEVANT QUANTITY DATASETS...`,
      `[SYS] FETCHING ENVIRONMENTAL METRICS...`,
      `[SYS] PARSING LIVE ANOMALIES...`
    ];
    
    let currentLogIndex = 0;
    const logInterval = setInterval(() => {
      if (currentLogIndex < logs.length) {
        setTerminalLogs(prev => prev + logs[currentLogIndex] + "\n");
        currentLogIndex++;
      } else {
        clearInterval(logInterval);
        setIsAiLoading(false);
        setTerminalLogs(prev => prev + outputText);
      }
    }, 250);
  };

  // Real-time full-year calendar states & helpers
  const [mounted, setMounted] = useState<boolean>(false);
  const [viewYear, setViewYear] = useState<number>(2026);
  const [viewMonth, setViewMonth] = useState<number>(6);
  const [selectedDate, setSelectedDate] = useState<string>('2026-07-27');
  const [selectedTime, setSelectedTime] = useState<string>('11:30 AM');
  const [demoBooked, setDemoBooked] = useState<boolean>(false);
  const [isBookingDemo, setIsBookingDemo] = useState<boolean>(false);

  const handleBookDemo = async () => {
    if (signedInUser) {
      setIsBookingDemo(true);
      try {
        const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4000';
        await fetch(`${BACKEND_URL}/api/v1/public/demos`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fullName: signedInUser.fullName || 'User',
            email: signedInUser.email || 'user@example.com',
            companyName: signedInUser.companyName || null,
            phone: signedInUser.phone || null,
            scheduledDate: selectedDate,
            scheduledTime: selectedTime,
          }),
        });
      } catch (e) {
        // ignore network error
      } finally {
        setIsBookingDemo(false);
        setDemoBooked(true);
      }
    } else {
      if (typeof window !== 'undefined') {
        window.location.href = `/signup?demoDate=${encodeURIComponent(selectedDate)}&demoTime=${encodeURIComponent(selectedTime)}`;
      }
    }
  };

  useEffect(() => {
    setMounted(true);
    const today = new Date();
    setViewYear(today.getFullYear());
    setViewMonth(today.getMonth());
    const y = today.getFullYear();
    const m = (today.getMonth() + 1).toString().padStart(2, '0');
    const d = today.getDate().toString().padStart(2, '0');
    setSelectedDate(`${y}-${m}-${d}`);
  }, []);

  const MONTH_NAMES = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear(prev => prev - 1);
    } else {
      setViewMonth(prev => prev - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear(prev => prev + 1);
    } else {
      setViewMonth(prev => prev + 1);
    }
  };

  const isTimeSlotPassed = (dateStr: string, timeSlotStr: string): boolean => {
    if (!mounted) return false;
    const now = new Date();
    const [year, month, day] = dateStr.split('-').map(Number);
    const targetDate = new Date(year, month - 1, day);
    const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    if (targetDate < todayMidnight) return true;
    if (targetDate > todayMidnight) return false;

    const match = timeSlotStr.match(/(\d+):(\d+)\s*(AM|PM)/i);
    if (!match) return false;

    let hours = parseInt(match[1], 10);
    const minutes = parseInt(match[2], 10);
    const period = match[3].toUpperCase();

    if (period === 'PM' && hours < 12) hours += 12;
    if (period === 'AM' && hours === 12) hours = 0;

    const slotTime = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hours, minutes);
    return slotTime <= now;
  };

  const heroTextRef = useRef<HTMLHeadingElement>(null);
  const heroSubtextRef = useRef<HTMLParagraphElement>(null);
  const heroHeadlineText = heroSection?.headline || "Build Smarter. Deliver Faster.";
  const heroHeadlineColorStart = heroSection?.headlineColorStart || "#111827";
  const heroHeadlineColorEnd = heroSection?.headlineColorEnd || "#2563eb";
  const heroHeadlineSizeVw = Math.max(1.6, Math.min(4.2, 122 / Math.max(heroHeadlineText.length, 24)));

  // GSAP Animation on Mount
  useEffect(() => {
    if (heroTextRef.current && heroSubtextRef.current) {
      gsap.fromTo(heroTextRef.current, 
        { opacity: 0, y: 30, filter: 'blur(10px)' }, 
        { opacity: 1, y: 0, filter: 'blur(0px)', duration: 1.2, ease: 'power4.out', delay: 0.2 }
      );
      gsap.fromTo(heroSubtextRef.current, 
        { opacity: 0, y: 20 }, 
        { opacity: 1, y: 0, duration: 1, ease: 'power3.out', delay: 0.5 }
      );
    }
  }, []);

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-slate-50 text-slate-800 font-sans selection:bg-blue-600 selection:text-white bg-dot-pattern">
      
      {/* Background Glows */}
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-blue-500/5 rounded-full blur-[120px] pointer-events-none -z-10" />
      <div className="absolute top-1/3 right-1/4 w-[600px] h-[600px] bg-cyan-500/5 rounded-full blur-[160px] pointer-events-none -z-10" />

      {/* 1. Header / Navbar */}
      <header id="section-navbar" onClick={() => notifySectionClick('navbar')} className={`sticky top-0 z-40 w-full border-b border-slate-200/45 bg-white/70 backdrop-blur-xl shadow-sm shadow-slate-100/5 ${isCmsDraftMode ? 'cursor-pointer hover:outline hover:outline-2 hover:outline-blue-500' : ''}`}>
        <div className="w-full flex h-16 items-center justify-between gap-3 px-4 sm:px-6 md:px-12">
          
          {/* Logo */}
          <Link href="/" className="flex min-w-0 shrink items-center space-x-2">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white shadow-lg shadow-blue-500/20">
              <Building2 className="h-5 w-5 stroke-[2.5]" />
            </div>
            <span className="truncate text-base font-black tracking-tight text-slate-900 sm:text-xl">
              Build<span className="text-blue-600">Flow</span>
              <span className="ml-1 hidden rounded border border-slate-200/60 bg-slate-100/80 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 sm:inline">
                ERP
              </span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center space-x-8 text-[13px] font-medium tracking-wide text-slate-500">
            <a href="#features" className="transition-colors hover:text-blue-600">Features</a>
            <a href="#modules" className="transition-colors hover:text-blue-600">Command Center</a>
            <a href="#lifecycle" className="transition-colors hover:text-blue-600">Lifecycle</a>
            <a href="#ai-copilot" className="transition-colors hover:text-blue-600">AI Copilot</a>
          </nav>

          {/* Action Buttons */}
          <div className="hidden shrink-0 items-center space-x-4 md:flex">
            {signedInUser ? (
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-blue-700 font-semibold text-xs">
                  <div className="w-6 h-6 rounded-full bg-blue-600 text-white font-bold text-[10px] flex items-center justify-center">
                    {signedInUser.fullName?.charAt(0)?.toUpperCase() || 'U'}
                  </div>
                  <span className="hidden lg:inline">{signedInUser.fullName}</span>
                </div>
                <button
                  onClick={handleLogout}
                  className="text-xs font-semibold text-slate-500 hover:text-red-600 transition-colors px-2 py-1 cursor-pointer"
                >
                  Logout
                </button>
              </div>
            ) : (
              <>
                <Link href="/login" className="text-[13px] font-medium text-slate-500 hover:text-blue-600 transition-colors">
                  Log In
                </Link>
                <Link href="/trial" className="btn-premium px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold text-[13px] shadow rounded-lg transition-colors">
                  Free trial
                </Link>
                <Link href="/signup" className="btn-premium px-4 py-2 border border-slate-200 hover:bg-slate-50/50 text-slate-650 font-medium text-[13px] rounded-lg transition-colors">
                  Sign Up
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            aria-label={mobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileNavOpen}
            onClick={() => setMobileNavOpen((open) => !open)}
            className="shrink-0 rounded-lg border border-slate-200 bg-white p-2 text-slate-600 shadow-sm transition-colors hover:border-blue-300 hover:text-blue-600 md:hidden"
          >
            {mobileNavOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileNavOpen && (
          <div className="border-t border-slate-200/80 bg-white/95 px-4 pb-4 pt-3 shadow-lg md:hidden">
            <nav className="grid gap-1 text-sm font-semibold text-slate-600">
              {[
                ['Features', '#features'],
                ['Command Center', '#modules'],
                ['Lifecycle', '#lifecycle'],
                ['AI Copilot', '#ai-copilot'],
              ].map(([label, href]) => (
                <a key={href} href={href} onClick={() => setMobileNavOpen(false)} className="rounded-lg px-3 py-2.5 transition-colors hover:bg-blue-50 hover:text-blue-600">
                  {label}
                </a>
              ))}
            </nav>
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3">
              {signedInUser ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileNavOpen(false);
                    handleLogout();
                  }}
                  className="col-span-2 rounded-lg border border-slate-200 px-3 py-2.5 text-center text-sm font-semibold text-slate-600 transition-colors hover:border-red-300 hover:text-red-600"
                >
                  Logout
                </button>
              ) : (
                <>
                  <Link href="/login" onClick={() => setMobileNavOpen(false)} className="rounded-lg border border-slate-200 px-3 py-2.5 text-center text-sm font-semibold text-slate-600 transition-colors hover:border-blue-300 hover:text-blue-600">
                    Log In
                  </Link>
                  <Link href="/trial" onClick={() => setMobileNavOpen(false)} className="btn-premium rounded-lg bg-blue-600 px-3 py-2.5 text-center text-sm font-semibold text-white shadow hover:bg-blue-500">
                    Free trial
                  </Link>
                  <Link href="/signup" onClick={() => setMobileNavOpen(false)} className="col-span-2 rounded-lg border border-slate-200 px-3 py-2.5 text-center text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50">
                    Sign Up
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* 2. Hero Section */}
      <section id="section-hero" onClick={() => notifySectionClick('hero')} className={`relative w-full overflow-hidden border-b border-slate-200 ${isCmsDraftMode ? 'cursor-pointer hover:outline hover:outline-2 hover:outline-blue-500' : ''}`}>
        
        {/* Full-width Cinematic Video Background with glass overlays */}
        <div className="absolute inset-0 z-0">
          <video
          autoPlay
          muted
          loop
          playsInline
          src={heroSection?.videoUrl || "/homepage1.mp4"}
          className="absolute inset-0 w-full h-full object-cover"
        />
          <div className="absolute inset-0 bg-gradient-to-b from-white/95 via-slate-50/80 to-slate-50" />
        </div>

        <div className="relative z-10 mx-auto max-w-7xl space-y-6 px-4 pb-12 pt-16 text-center sm:space-y-8 sm:px-6 sm:pb-20 sm:pt-24 lg:px-8">
          
          {/* Active status tag */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6 }}
            className="inline-flex max-w-full items-center space-x-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[10px] font-bold text-slate-600 shadow sm:px-3.5 sm:text-xs"
          >
            <span className="flex h-2 w-2 rounded-full bg-blue-600 animate-pulse" />
            <span>{heroSection?.badgeText || "Sydney Head Office Active Database"}</span>
          </motion.div>

          {/* Headline */}
          <h1 
            ref={heroTextRef}
            style={{
              fontSize: `clamp(1rem, ${heroHeadlineSizeVw}vw, 4rem)`,
              backgroundImage: `linear-gradient(90deg, ${heroHeadlineColorStart}, ${heroHeadlineColorEnd})`,
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              color: 'transparent',
            }}
            className="mx-auto max-w-full overflow-hidden whitespace-nowrap px-1 font-black leading-[1.08] tracking-normal transition-colors"
          >
            {heroHeadlineText}
          </h1>

          {/* Subtitle */}
          <p 
            ref={heroSubtextRef}
            className="mx-auto max-w-3xl text-sm font-light leading-relaxed text-slate-600 sm:text-lg"
          >
            {heroSection?.subtext || "A high-fidelity corporate ERP platform engineered for general builders and infrastructure contractors. Lock baseline BOQs, verify geofenced GPS check-ins, and approve double-signature procurement workflows."}
          </p>

          {/* Actions */}
          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.7 }}
            className="flex flex-col items-stretch justify-center gap-3 pt-2 sm:flex-row sm:items-center sm:gap-4"
          >
            <Link href={heroSection?.primaryButtonLink || "#demo"} className="btn-premium w-full rounded-xl bg-blue-600 px-6 py-3.5 font-bold text-white shadow-lg shadow-blue-500/20 group hover:bg-blue-500 sm:w-auto">
              {heroSection?.primaryButtonText || "Book Live Demo"} <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
            <Link href={heroSection?.secondaryButtonLink || "/trial"} className="btn-premium w-full rounded-xl border border-slate-200 bg-white px-6 py-3.5 font-bold text-slate-700 hover:bg-slate-50 sm:w-auto">
              {heroSection?.secondaryButtonText || "14-Day Free Trial"}
            </Link>
          </motion.div>

          {/* Floating ERP Dashboard Widget Showcase */}
          <motion.div
            initial={{ opacity: 0, y: 60 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.9 }}
            className="mx-auto mt-10 max-w-5xl overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-2xl backdrop-blur-sm sm:mt-16 sm:p-2"
          >
            {/* Browser frame decoration */}
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/50 px-3 py-3 sm:px-4">
              <div className="flex space-x-1.5">
                <span className="h-3 w-3 rounded-full bg-rose-500" />
                <span className="h-3 w-3 rounded-full bg-amber-500" />
                <span className="h-3 w-3 rounded-full bg-emerald-500" />
              </div>
              <div className="min-w-0 max-w-[68%] truncate rounded border border-slate-200 bg-white px-2 py-1 font-mono text-[9px] text-slate-450 sm:px-10 sm:text-[10px]">
                {heroSection?.dashboardAppUrl || "app.buildflow.erp/dashboard/sydney-harbour-tower"}
              </div>
              <div className="w-3 shrink-0 sm:w-10" />
            </div>

            {/* Simulated Live Dashboard */}
            <div className="grid grid-cols-1 gap-3 bg-slate-50/30 p-3 text-left sm:gap-4 sm:p-5 md:grid-cols-3">
              
              {/* Widget 1: Project Progress */}
              <div className="border border-slate-200 bg-white p-4 rounded-xl space-y-3 shadow-sm">
                <div className="flex justify-between items-center text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                  <span>{heroSection?.widgetStatusLabel || "Project Status"}</span>
                  <span className="text-blue-600 font-bold">{heroSection?.widgetStatusValue || "Active"}</span>
                </div>
                <h4 className="text-sm font-bold text-slate-900">{heroSection?.widgetProjectName || "Sydney Harbour Tower"}</h4>
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-slate-500">
                    <span>{heroSection?.widgetTimelineLabel || "Baseline Timeline"}</span>
                    <span>{heroSection?.widgetTimelineValue || "42% Complete"}</span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-blue-600" style={{ width: heroSection?.widgetTimelineProgress || '42%' }} />
                  </div>
                </div>
              </div>

              {/* Widget 2: Budget Control */}
              <div className="border border-slate-200 bg-white p-4 rounded-xl space-y-3 shadow-sm">
                <div className="flex justify-between items-center text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                  <span>{heroSection?.widgetFinanceLabel || "BOQ Financial Lock"}</span>
                  <span className="text-emerald-605 text-emerald-600 font-bold">{heroSection?.widgetFinanceStatus || "Secured"}</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-slate-400 block text-[9px] uppercase font-bold">{heroSection?.widgetBaselineLabel || "BOQ Baseline"}</span>
                    <span className="font-bold text-slate-900">{heroSection?.widgetBaselineValue || "$18.5M"}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[9px] uppercase font-bold">{heroSection?.widgetCommittedLabel || "Committed POs"}</span>
                    <span className="font-bold text-blue-600">{heroSection?.widgetCommittedPos || "$7.82M"}</span>
                  </div>
                </div>
              </div>

              {/* Widget 3: Live Site Weather Alert */}
              <div className="border border-slate-200 bg-white p-4 rounded-xl space-y-3 shadow-sm relative overflow-hidden">
                <div className="flex justify-between items-center text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                  <span>{heroSection?.widgetSafetyLabel || "Site Safety Watch"}</span>
                  <span className="text-rose-600 font-bold flex items-center gap-1 animate-pulse">
                    <AlertTriangle className="h-3 w-3" /> {heroSection?.widgetSafetyStatus || "Alert"}
                  </span>
                </div>
                <div className="text-xs space-y-1">
                  <div className="font-bold text-slate-900">{heroSection?.widgetSafetyTitle || "Rain & Wind gust 48km/h"}</div>
                  <p className="text-[10px] text-slate-500">{heroSection?.widgetSafetyAlert || "Tower Crane operations suspended temporarily as per safety protocol."}</p>
                </div>
              </div>

            </div>
          </motion.div>

        </div>
      </section>

      {/* 3. Trusted By & Live Stats */}
      <section id="section-client-logos" onClick={() => notifySectionClick('client-logos')} className={`mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 text-center border-b border-slate-200 ${isCmsDraftMode ? 'cursor-pointer hover:outline hover:outline-2 hover:outline-blue-500' : ''}`}>
        <div className="space-y-8">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
            {clientLogosSection?.title || "Integrated by Leading Developers & General Contractors"}
          </span>
          
          {/* Logo labels */}
          <div className="flex flex-wrap items-center justify-center gap-6 break-words opacity-60 grayscale sm:gap-8 md:gap-16">
            {(clientLogosSection?.logos || [
              { name: "APEX INFINITY" },
              { name: "SYNERGY BUILDERS" },
              { name: "HARBOURFRONT LTD" },
              { name: "METRO RAIL CO" }
            ]).map((logo: any, idx: number) => (
              <span key={idx} className="text-base font-black tracking-widest text-slate-800">{logo.name}</span>
            ))}
          </div>

          {/* Animated Statistics */}
          <div id="section-stats" onClick={(e) => { e.stopPropagation(); notifySectionClick('stats'); }} className={`grid grid-cols-1 gap-4 border-t border-slate-100 pt-8 text-left sm:grid-cols-2 sm:gap-6 sm:pt-10 md:grid-cols-4 ${isCmsDraftMode ? 'cursor-pointer hover:outline hover:outline-2 hover:outline-blue-500' : ''}`}>
            {(statsSection?.items || [
              { label: "Active projects managed", value: "1,480+" },
              { label: "Total procurement tracked", value: "$1.2B+" },
              { label: "Geolocated crews active", value: "24,500+" },
              { label: "Concrete pours verified", value: "180K+" }
            ]).map((st: any, i: number) => (
              <div key={i} className="min-w-0 overflow-hidden rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
                <span className="block break-words text-[10px] font-bold uppercase leading-snug tracking-wider text-slate-400">{st.label}</span>
                <h3 className="mt-1 break-words font-mono text-2xl font-black leading-tight text-slate-900 sm:text-3xl">{st.value}</h3>
                {st.description && (
                  <p className="mt-1 break-words text-[10px] font-medium leading-snug text-slate-400">{st.description}</p>
                )}
              </div>
            ))}
          </div>

        </div>
      </section>

      <section id="section-impact-stats" onClick={() => notifySectionClick('impact-stats')} className={`border-b border-slate-200 bg-white/60 px-4 py-14 sm:px-6 lg:px-8 ${isCmsDraftMode ? 'cursor-pointer hover:outline hover:outline-2 hover:outline-blue-500' : ''}`}>
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-4 border-t border-slate-100 pt-10 text-center md:grid-cols-4">
          {[
            { value: impactStatsSection?.stat1Val || '0+', label: impactStatsSection?.stat1Label || 'Construction Companies' },
            { value: impactStatsSection?.stat2Val || '0+', label: impactStatsSection?.stat2Label || 'Project Tasks Managed' },
            { value: impactStatsSection?.stat3Val || '0+', label: impactStatsSection?.stat3Label || 'Documents Processed' },
            { value: impactStatsSection?.stat4Val || '99.9%', label: impactStatsSection?.stat4Label || 'Platform Availability' },
          ].map((stat, index) => (
            <div key={index} className="min-w-0 px-2">
              <div className="break-words font-mono text-2xl font-black leading-tight text-blue-600 sm:text-3xl">{stat.value}</div>
              <p className="mt-2 break-words text-[10px] font-semibold leading-snug text-slate-500 sm:text-xs">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Construction Problems Visual Comparison */}
      <section id="section-legacy-ops" onClick={() => notifySectionClick('legacy-ops')} className={`mx-auto max-w-7xl border-b border-slate-200 px-4 py-16 sm:px-6 sm:py-24 lg:px-8 ${isCmsDraftMode ? 'cursor-pointer hover:outline hover:outline-2 hover:outline-blue-500' : ''}`}>
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 leading-tight">
            Stop Operating on Fragmented Data
          </h2>
          <p className="text-sm sm:text-base text-slate-500 leading-relaxed font-light">
            Paper site diaries, Excel spreadsheets, and disjointed group messages lead to delays and cost overruns. Compare the workflow models:
          </p>
        </div>

        <div className="space-y-8 max-w-6xl mx-auto">
          
          {/* Row 1: Legacy Operations */}
          <div className="relative grid grid-cols-1 items-center gap-8 py-16 text-left sm:gap-12 sm:py-24 lg:grid-cols-12 lg:gap-16 lg:py-[120px]">
            {/* Left side: Content */}
            <div className="lg:col-span-5 space-y-6">
              <motion.h3 
                initial={{ opacity: 0, y: 20, scale: 0.98 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true, margin: "-100px" }}
                transition={{ duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94], delay: 0.2 }}
                className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 tracking-tight uppercase"
              >
                {legacyOpsSection?.headline || "LEGACY OPERATIONS"}
              </motion.h3>
              
              <motion.p 
                initial={{ opacity: 0, y: 20, scale: 0.98 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true, margin: "-100px" }}
                transition={{ duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94], delay: 0.4 }}
                className="text-base text-slate-500 leading-relaxed font-light"
              >
                {legacyOpsSection?.subtext || "Manual logs, unverified Excel inputs, and unstructured group chats create administrative drag and project cost overruns."}
              </motion.p>
              
              <ul className="space-y-4">
                <motion.li 
                  initial={{ opacity: 0, y: 20, scale: 0.98 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: true, margin: "-100px" }}
                  transition={{ duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94], delay: 0.6 }}
                  className="group flex items-start gap-3 transition-transform duration-300 hover:translate-x-1.5"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-300 mt-2 transition-colors duration-300 group-hover:bg-blue-600 flex-shrink-0" />
                  <span className="text-sm sm:text-[15px] text-slate-600 transition-colors duration-300 group-hover:text-slate-800 leading-relaxed">
                    <strong className="font-bold text-slate-900">{legacyOpsSection?.bullet1Title || "Excel Estimates"}:</strong> {legacyOpsSection?.bullet1Desc || "Formula copy-paste bugs leading to 15% concrete overruns."}
                  </span>
                </motion.li>
                <motion.li 
                  initial={{ opacity: 0, y: 20, scale: 0.98 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: true, margin: "-100px" }}
                  transition={{ duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94], delay: 0.8 }}
                  className="group flex items-start gap-3 transition-transform duration-300 hover:translate-x-1.5"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-300 mt-2 transition-colors duration-300 group-hover:bg-blue-600 flex-shrink-0" />
                  <span className="text-sm sm:text-[15px] text-slate-600 transition-colors duration-300 group-hover:text-slate-800 leading-relaxed">
                    <strong className="font-bold text-slate-900">{legacyOpsSection?.bullet2Title || "WhatsApp Diaries"}:</strong> {legacyOpsSection?.bullet2Desc || "Critical structural pour logs and crane status warnings buried in chat threads."}
                  </span>
                </motion.li>
                <motion.li 
                  initial={{ opacity: 0, y: 20, scale: 0.98 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: true, margin: "-100px" }}
                  transition={{ duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94], delay: 1.0 }}
                  className="group flex items-start gap-3 transition-transform duration-300 hover:translate-x-1.5"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-300 mt-2 transition-colors duration-300 group-hover:bg-blue-600 flex-shrink-0" />
                  <span className="text-sm sm:text-[15px] text-slate-600 transition-colors duration-300 group-hover:text-slate-800 leading-relaxed">
                    <strong className="font-bold text-slate-900">{legacyOpsSection?.bullet3Title || "Lost Paper Tickets"}:</strong> {legacyOpsSection?.bullet3Desc || "Subcontractor site delivery dockets signed on crumpled pads with no signatures audit."}
                  </span>
                </motion.li>
                <motion.li 
                  initial={{ opacity: 0, y: 20, scale: 0.98 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: true, margin: "-100px" }}
                  transition={{ duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94], delay: 1.2 }}
                  className="group flex items-start gap-3 transition-transform duration-300 hover:translate-x-1.5"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-300 mt-2 transition-colors duration-300 group-hover:bg-blue-600 flex-shrink-0" />
                  <span className="text-sm sm:text-[15px] text-slate-600 transition-colors duration-300 group-hover:text-slate-800 leading-relaxed">
                    <strong className="font-bold text-slate-900">{legacyOpsSection?.bullet4Title || "Manual Roster Logs"}:</strong> {legacyOpsSection?.bullet4Desc || "Hand-written labor registers lead to wage payment errors and billing disputes."}
                  </span>
                </motion.li>
              </ul>
              
              <motion.div 
                initial={{ opacity: 0, y: 20, scale: 0.98 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true, margin: "-100px" }}
                transition={{ duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94], delay: 1.4 }}
                className="pt-2"
              >
                <div className="inline-flex items-center gap-2 border border-red-200 bg-red-50/50 text-red-700 px-3.5 py-2 rounded-xl text-xs font-bold font-mono tracking-wider uppercase">
                  <span className="flex h-2 w-2 rounded-full bg-red-500 animate-pulse" />
                  <span>{legacyOpsSection?.impactBadge || "Typical Impact: 8-12% Budget Variance"}</span>
                </div>
              </motion.div>
            </div>

            {/* Right side: Image sliding in from right */}
            <div className="relative h-[280px] w-full overflow-hidden rounded-[24px] sm:h-[400px] lg:col-span-7 lg:h-[450px]">
              <motion.div
                initial={{ opacity: 0, x: 60, scale: 1.03 }}
                whileInView={{ opacity: 1, x: 0, scale: 1 }}
                viewport={{ once: true, margin: "-100px" }}
                transition={{ duration: 1.0, ease: [0.25, 0.46, 0.45, 0.94], delay: 0.5 }}
                className="w-full h-full"
              >
                <motion.img 
                  animate={{ y: [0, -3, 0] }}
                  transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
                  whileHover={{ scale: 1.03 }}
                  src={legacyOpsSection?.imageUrl || "/legacy_operations.png"} 
                  alt="Legacy construction operations" 
                  className="w-full h-full object-cover rounded-[24px] shadow-2xl transition-shadow duration-300 hover:shadow-slate-300/80"
                />
              </motion.div>
            </div>
          </div>

          {/* Row 2: BuildFlow ERP */}
          <div className="relative grid grid-cols-1 items-center gap-8 py-16 text-left sm:gap-12 sm:py-24 lg:grid-cols-12 lg:gap-16 lg:py-[120px]">
            {/* Left side: Image sliding in from left */}
            <div className="relative h-[280px] w-full overflow-hidden rounded-[24px] sm:h-[400px] lg:col-span-7 lg:h-[450px]">
              <motion.div
                initial={{ opacity: 0, x: -60, scale: 1.03 }}
                whileInView={{ opacity: 1, x: 0, scale: 1 }}
                viewport={{ once: true, margin: "-100px" }}
                transition={{ duration: 1.0, ease: [0.25, 0.46, 0.45, 0.94], delay: 0.5 }}
                className="w-full h-full"
              >
                <motion.img 
                  animate={{ y: [0, -3, 0] }}
                  transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
                  whileHover={{ scale: 1.03 }}
                  src="/buildflow_erp.png" 
                  alt="Site engineer holding a tablet showing clean blue blueprint chart" 
                  className="w-full h-full object-cover rounded-[24px] shadow-2xl transition-shadow duration-300 hover:shadow-slate-300/80"
                />
              </motion.div>
            </div>

            {/* Right side: Content */}
            <div className="lg:col-span-5 space-y-6">
              <motion.h3 
                initial={{ opacity: 0, y: 20, scale: 0.98 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true, margin: "-100px" }}
                transition={{ duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94], delay: 0.2 }}
                className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 tracking-tight uppercase"
              >
                BUILDFLOW ERP
              </motion.h3>
              
              <motion.p 
                initial={{ opacity: 0, y: 20, scale: 0.98 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true, margin: "-100px" }}
                transition={{ duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94], delay: 0.4 }}
                className="text-base text-slate-500 leading-relaxed font-light"
              >
                Centralized cloud databases, digital signature routes, and automated geofenced controls ensure project cost baselines are locked.
              </motion.p>
              
              <ul className="space-y-4">
                <motion.li 
                  initial={{ opacity: 0, y: 20, scale: 0.98 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: true, margin: "-100px" }}
                  transition={{ duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94], delay: 0.6 }}
                  className="group flex items-start gap-3 transition-transform duration-300 hover:translate-x-1.5"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-300 mt-2 transition-colors duration-300 group-hover:bg-emerald-650 flex-shrink-0" />
                  <span className="text-sm sm:text-[15px] text-slate-655 transition-colors duration-300 group-hover:text-slate-800 leading-relaxed">
                    <strong className="font-bold text-slate-900">Baseline BOQ Locks:</strong> Budget limits strictly checked against original quantity targets.
                  </span>
                </motion.li>
                <motion.li 
                  initial={{ opacity: 0, y: 20, scale: 0.98 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: true, margin: "-100px" }}
                  transition={{ duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94], delay: 0.8 }}
                  className="group flex items-start gap-3 transition-transform duration-300 hover:translate-x-1.5"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-300 mt-2 transition-colors duration-300 group-hover:bg-emerald-650 flex-shrink-0" />
                  <span className="text-sm sm:text-[15px] text-slate-655 transition-colors duration-300 group-hover:text-slate-800 leading-relaxed">
                    <strong className="font-bold text-slate-900">AI Site Progress Diaries:</strong> Crew logs logged on mobile with auto-timestamped weather reports.
                  </span>
                </motion.li>
                <motion.li 
                  initial={{ opacity: 0, y: 20, scale: 0.98 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: true, margin: "-100px" }}
                  transition={{ duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94], delay: 1.0 }}
                  className="group flex items-start gap-3 transition-transform duration-300 hover:translate-x-1.5"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-300 mt-2 transition-colors duration-300 group-hover:bg-emerald-650 flex-shrink-0" />
                  <span className="text-sm sm:text-[15px] text-slate-655 transition-colors duration-300 group-hover:text-slate-800 leading-relaxed">
                    <strong className="font-bold text-slate-900">Double-Signature Releases:</strong> Material Purchase Orders require formal PM and Finance authorization.
                  </span>
                </motion.li>
                <motion.li 
                  initial={{ opacity: 0, y: 20, scale: 0.98 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: true, margin: "-100px" }}
                  transition={{ duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94], delay: 1.2 }}
                  className="group flex items-start gap-3 transition-transform duration-300 hover:translate-x-1.5"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-300 mt-2 transition-colors duration-300 group-hover:bg-emerald-650 flex-shrink-0" />
                  <span className="text-sm sm:text-[15px] text-slate-655 transition-colors duration-300 group-hover:text-slate-800 leading-relaxed">
                    <strong className="font-bold text-slate-900">GPS Geofenced Roster:</strong> Crew coordinates automatically audit payroll times, preventing billing leakages.
                  </span>
                </motion.li>
              </ul>
              
              <motion.div 
                initial={{ opacity: 0, y: 20, scale: 0.98 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true, margin: "-100px" }}
                transition={{ duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94], delay: 1.4 }}
                className="pt-2"
              >
                <div className="inline-flex items-center gap-2 border border-emerald-250 bg-emerald-500/5 text-emerald-650 px-3.5 py-2 rounded-xl text-xs font-bold font-mono tracking-wider uppercase">
                  <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span>Typical Impact: &lt;1.5% Budget Variance</span>
                </div>
              </motion.div>
            </div>
          </div>

        </div>
      </section>

      {/* 5. Interactive ERP Modules Command Center */}
      <section id="modules" className="border-b border-slate-200 bg-slate-100/50 py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          
          <div className="mx-auto mb-10 max-w-3xl space-y-4 text-center sm:mb-16">
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900 leading-tight">
              Interactive Modules Command Center
            </h2>
            <p className="text-sm text-slate-500 font-light">
              Tap any module tab below to preview live data interfaces and workflow mappings in the browser.
            </p>
          </div>

          {/* Tabs Grids */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            
            {/* Left selector */}
            <div className="flex min-w-0 flex-col gap-2 lg:col-span-4">
              <button 
                onClick={() => setActiveModuleTab('boq')}
                className={`w-full flex items-center justify-between p-4 rounded-xl text-xs font-bold transition-all text-left border ${
                  activeModuleTab === 'boq' 
                    ? 'bg-blue-600 text-white border-blue-600 shadow-md' 
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <span className="flex items-center gap-2">
                  <FileSpreadsheet className="h-4.5 w-4.5" /> BOQ & Estimations
                </span>
                <ChevronRight className="h-4 w-4" />
              </button>

              <button 
                onClick={() => setActiveModuleTab('procure')}
                className={`w-full flex items-center justify-between p-4 rounded-xl text-xs font-bold transition-all text-left border ${
                  activeModuleTab === 'procure' 
                    ? 'bg-blue-600 text-white border-blue-600 shadow-md' 
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Warehouse className="h-4.5 w-4.5" /> Procurement & POs
                </span>
                <ChevronRight className="h-4 w-4" />
              </button>

              <button 
                onClick={() => setActiveModuleTab('site')}
                className={`w-full flex items-center justify-between p-4 rounded-xl text-xs font-bold transition-all text-left border ${
                  activeModuleTab === 'site' 
                    ? 'bg-blue-600 text-white border-blue-600 shadow-md' 
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <span className="flex items-center gap-2">
                  <HardHat className="h-4.5 w-4.5" /> Site Operations (DPR)
                </span>
                <ChevronRight className="h-4 w-4" />
              </button>

              <button 
                onClick={() => setActiveModuleTab('finance')}
                className={`w-full flex items-center justify-between p-4 rounded-xl text-xs font-bold transition-all text-left border ${
                  activeModuleTab === 'finance' 
                    ? 'bg-blue-600 text-white border-blue-600 shadow-md' 
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <span className="flex items-center gap-2">
                  <BarChart3 className="h-4.5 w-4.5" /> Finance Ledger
                </span>
                <ChevronRight className="h-4 w-4" />
              </button>

              <button 
                onClick={() => setActiveModuleTab('workforce')}
                className={`w-full flex items-center justify-between p-4 rounded-xl text-xs font-bold transition-all text-left border ${
                  activeModuleTab === 'workforce' 
                    ? 'bg-blue-600 text-white border-blue-600 shadow-md' 
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Compass className="h-4.5 w-4.5" /> Workforce & GPS
                </span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            {/* Right preview display */}
            <div className="flex min-w-0 flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 text-xs shadow-sm sm:p-6 lg:col-span-8">
              <AnimatePresence mode="wait">
                {activeModuleTab === 'boq' && (
                  <motion.div 
                    key="boq-tab"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="space-y-4 text-left flex flex-col justify-between h-full flex-1"
                  >
                    <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                      <div>
                        <h4 className="font-bold text-sm text-slate-900">Estimate Worksheet & Budget Lock</h4>
                        <p className="text-[10px] text-slate-500">Lock baseline targets before raising purchase requests.</p>
                      </div>
                      <span className="text-[9px] bg-blue-50 text-blue-650 font-bold border border-blue-200 px-2 py-0.5 rounded uppercase">
                        Active Lock
                      </span>
                    </div>

                    <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50/50 font-mono text-[10px]">
                      <div className="grid grid-cols-4 p-2 bg-white text-slate-500 font-bold border-b border-slate-200">
                        <span>Description</span>
                        <span className="text-right">Unit</span>
                        <span className="text-right">Qty</span>
                        <span className="text-right">Budget Sum</span>
                      </div>
                      <div className="p-2.5 grid grid-cols-4 border-b border-slate-100">
                        <span className="truncate">Excavation sand substrate</span>
                        <span className="text-right">m3</span>
                        <span className="text-right">15,000</span>
                        <span className="text-right font-bold text-slate-900">$1,275,000</span>
                      </div>
                      <div className="p-2.5 grid grid-cols-4 border-b border-slate-100">
                        <span className="truncate">Bored concrete piling</span>
                        <span className="text-right">m</span>
                        <span className="text-right">2,400</span>
                        <span className="text-right font-bold text-slate-900">$1,080,000</span>
                      </div>
                      <div className="p-2.5 grid grid-cols-4 border-b border-slate-100">
                        <span className="truncate">Steel reinforcement Grade 500N</span>
                        <span className="text-right">t</span>
                        <span className="text-right">1,200</span>
                        <span className="text-right font-bold text-slate-900">$1,980,000</span>
                      </div>
                      <div className="p-2.5 grid grid-cols-4 border-b border-slate-100">
                        <span className="truncate">Formwork for suspended slab</span>
                        <span className="text-right">m2</span>
                        <span className="text-right">14,500</span>
                        <span className="text-right font-bold text-slate-900">$942,500</span>
                      </div>
                      <div className="p-2.5 grid grid-cols-4 bg-slate-100 font-bold text-slate-900">
                        <span className="col-span-3">Total Estimated Locked Baseline</span>
                        <span className="text-right">$5,277,500</span>
                      </div>
                    </div>
                  </motion.div>
                )}

                {activeModuleTab === 'procure' && (
                  <motion.div 
                    key="procure-tab"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="space-y-4 text-left flex flex-col justify-between h-full flex-1"
                  >
                    <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                      <div>
                        <h4 className="font-bold text-sm text-slate-900">Double-Signature Approvals Workflow</h4>
                        <p className="text-[10px] text-slate-500">Validation workflow for subcontractor material delivery agreements.</p>
                      </div>
                    </div>

                    <div className="p-3 bg-white border border-slate-200 rounded-xl space-y-2 text-[11px] font-sans">
                      <div className="flex justify-between items-center text-slate-500">
                        <span>Vendor Contract:</span>
                        <strong className="text-slate-800">BlueScope Steel Australia</strong>
                      </div>
                      <div className="flex justify-between items-center text-slate-500">
                        <span>Items Scheduled:</span>
                        <strong className="text-slate-800 font-medium">Grade 500N Structural Mesh (45 sheets)</strong>
                      </div>
                      <div className="flex justify-between items-center text-slate-500">
                        <span>Allocated Cost:</span>
                        <strong className="text-blue-600 font-bold">$148,500</strong>
                      </div>
                      <div className="flex justify-between items-center text-slate-500">
                        <span>Relational BOQ Check:</span>
                        <span className="text-emerald-605 font-bold bg-emerald-50 px-1.5 py-0.5 rounded text-[10px] border border-emerald-250">
                          ✓ Under Budget Limit by $12,500
                        </span>
                      </div>
                    </div>

                    <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3 font-mono text-[10px]">
                      <div className="flex justify-between">
                        <span className="text-slate-500">1. Project Manager Signature (Dave Jenkins):</span>
                        <span className="text-emerald-600 font-bold">✓ Approved & Signed</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-550">2. Finance Release Check (Sarah Brody):</span>
                        <span className="text-blue-650 font-bold animate-pulse">⏳ Awaiting Release</span>
                      </div>
                    </div>
                  </motion.div>
                )}

                {activeModuleTab === 'site' && (
                  <motion.div 
                    key="site-tab"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="space-y-4 text-left flex flex-col justify-between h-full flex-1"
                  >
                    <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                      <div>
                        <h4 className="font-bold text-sm text-slate-900">Daily Progress Reports & AI Analysis</h4>
                        <p className="text-[10px] text-slate-500">Autocompiles weather delay summaries and safety alerts.</p>
                      </div>
                    </div>

                    <div className="space-y-3 text-xs">
                      <div className="grid grid-cols-2 gap-2 text-[10px] font-mono">
                        <div className="p-2 bg-slate-50 border border-slate-200 rounded-lg">
                          <span className="text-slate-450 block font-bold">Trades On-Site</span>
                          <span className="text-slate-800 font-medium">Concrete Crew (12) • Steel (8)</span>
                        </div>
                        <div className="p-2 bg-slate-50 border border-slate-200 rounded-lg">
                          <span className="text-slate-450 block font-bold">Material Receipts</span>
                          <span className="text-slate-800 font-medium">14 Concrete Mixer loads verified</span>
                        </div>
                      </div>

                      <p className="p-3 bg-slate-50 border border-slate-200 rounded-xl italic text-slate-550">
                        &quot;Wind gusts exceeding 45km/h at Circular Quay site. Suspended outdoor crane lifts. Shipped indoor rebar welding.&quot;
                      </p>
                      
                      <div className="bg-blue-50 border border-blue-105 p-3 rounded-xl space-y-1">
                        <span className="text-[9px] font-bold text-blue-650 uppercase tracking-widest block">AI Coprocessor Summary</span>
                        <p className="text-slate-600">Wind gust warning active. Crane halted. Outdoor safety protocols checked.</p>
                      </div>
                    </div>
                  </motion.div>
                )}

                {activeModuleTab === 'finance' && (
                  <motion.div 
                    key="finance-tab"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="space-y-4 text-left flex flex-col justify-between h-full flex-1"
                  >
                    <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                      <div>
                        <h4 className="font-bold text-sm text-slate-900">Subcontractor Ledger & Actual-vs-Budget Graph</h4>
                        <p className="text-[10px] text-slate-500">Track client invoicing inflows and subcontractor payouts.</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 text-xs font-mono">
                      <div className="p-3 bg-emerald-500/5 border border-emerald-500/10 rounded-xl">
                        <span className="text-slate-400 block text-[9px] uppercase font-bold">Accounts Receivable</span>
                        <span className="text-base font-black text-slate-900 mt-1 block">$1,450,000</span>
                      </div>
                      <div className="p-3 bg-rose-500/5 border border-rose-500/10 rounded-xl">
                        <span className="text-slate-400 block text-[9px] uppercase font-bold">Accounts Payable</span>
                        <span className="text-base font-black text-slate-900 mt-1 block">$384,500</span>
                      </div>
                    </div>

                    <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50/50 font-mono text-[9px] p-2">
                      <div className="grid grid-cols-3 text-slate-400 font-bold border-b border-slate-200 pb-1.5">
                        <span>Date</span>
                        <span>Reference</span>
                        <span className="text-right">Amount</span>
                      </div>
                      <div className="grid grid-cols-3 py-1 border-b border-slate-100">
                        <span>2026-07-15</span>
                        <span className="truncate">Apex Dev Invoice</span>
                        <span className="text-right text-emerald-600">+$350,000</span>
                      </div>
                      <div className="grid grid-cols-3 py-1 border-b border-slate-100">
                        <span>2026-07-14</span>
                        <span className="truncate">Hanson Supply PO</span>
                        <span className="text-right text-rose-600">-$48,200</span>
                      </div>
                      <div className="grid grid-cols-3 py-1">
                        <span>2026-07-12</span>
                        <span className="truncate">BlueScope Materials PO</span>
                        <span className="text-right text-rose-600">-$122,500</span>
                      </div>
                    </div>
                  </motion.div>
                )}

                {activeModuleTab === 'workforce' && (
                  <motion.div 
                    key="workforce-tab"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="space-y-4 text-left flex flex-col justify-between h-full flex-1"
                  >
                    <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                      <div>
                        <h4 className="font-bold text-sm text-slate-900">GPS geofence radius Roster & Attendance</h4>
                        <p className="text-[10px] text-slate-500">Verify worker geolocations within a 15-meter site radius.</p>
                      </div>
                    </div>

                    <div className="space-y-3 w-full">
                      <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2 font-mono text-[9px]">
                        <div className="flex justify-between items-center text-slate-650">
                          <span>Worker: Carl Sagan (Concrete Placer)</span>
                          <span className="text-emerald-600 font-bold bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">Inside Geofence</span>
                        </div>
                        <div className="flex justify-between items-center text-slate-650">
                          <span>Worker: Sarah Connor (Safety Auditor)</span>
                          <span className="text-emerald-600 font-bold bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">Inside Geofence</span>
                        </div>
                        <div className="flex justify-between items-center text-slate-650">
                          <span>Worker: Neo Anderson (Electrical Lead)</span>
                          <span className="text-emerald-600 font-bold bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">Inside Geofence</span>
                        </div>
                        <div className="flex justify-between items-center text-slate-650">
                          <span>Worker: John Doe (Carpenter Assistant)</span>
                          <span className="text-rose-600 font-bold bg-rose-500/10 px-1.5 py-0.5 rounded border border-rose-500/20 animate-pulse">Out of Bounds (1.2km!)</span>
                        </div>
                      </div>

                      <div className="p-3 bg-white border border-slate-200 rounded-xl flex justify-between items-center text-[10px]">
                        <span className="text-slate-500 font-medium">GPS Coordinates Limit:</span>
                        <span className="font-mono text-slate-600">50m radius • center boundary check</span>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

          </div>

        </div>
      </section>

      {/* 6. Interactive Construction Lifecycle Carousel */}
      <LifecycleCarousel />

      {/* 7. AI Construction Copilot futuristic section (Light theme console) */}
      <section id="ai-copilot" className="relative overflow-hidden border-b border-slate-200 bg-[#f8fafc] py-16 text-slate-800 sm:py-24">
        <div className="absolute inset-0 bg-dot-pattern opacity-5" />
        
        <div className="relative z-10 mx-auto grid min-w-0 max-w-7xl grid-cols-1 items-center gap-8 px-4 sm:gap-12 sm:px-6 md:px-12 lg:grid-cols-12 lg:gap-16">
          
          {/* Left panel details: Header & Static Feature Cards (2x2 Grid) */}
          <div className="min-w-0 space-y-6 text-left lg:col-span-6">
            <div className="inline-flex items-center gap-1.5 text-[10px] font-bold text-blue-600 uppercase tracking-widest bg-blue-500/10 px-2.5 py-1 border border-blue-500/20 rounded-full">
              <Sparkles className="h-3.5 w-3.5 animate-pulse text-blue-500" /> AI Construction Intelligence
            </div>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black leading-tight text-slate-900 tracking-tight">
              AI Construction Copilot
            </h2>
            <p className="text-sm sm:text-base text-slate-500 font-light leading-relaxed">
              Automate your site logs and PO budgets effortlessly. Our integrated coprocessor forecasts potential weather delays, analyzes project progress, and highlights inventory shortfalls dynamically to keep your projects on track.
            </p>

            {/* Static Feature Cards in a 2x2 Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              
              {/* Card 1: DPR */}
              <div className="p-5 rounded-2xl border bg-white border-slate-200/65 flex flex-col gap-3.5 shadow-sm shadow-slate-100/40">
                <div className="p-2 w-9 h-9 rounded-xl flex items-center justify-center bg-blue-50 text-blue-600 border border-blue-100/50">
                  <FileText className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h4 className="text-[14px] font-bold leading-snug text-slate-900">
                    Daily Progress Reports
                  </h4>
                  <p className="text-xs text-slate-500 mt-1 leading-normal font-light">
                    Generates comprehensive reports automatically from site data and voice logs.
                  </p>
                </div>
              </div>

              {/* Card 2: Smart Site Management */}
              <div className="p-5 rounded-2xl border bg-white border-slate-200/65 flex flex-col gap-3.5 shadow-sm shadow-slate-100/40">
                <div className="p-2 w-9 h-9 rounded-xl flex items-center justify-center bg-blue-50 text-blue-600 border border-blue-100/50">
                  <Compass className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h4 className="text-[14px] font-bold leading-snug text-slate-900">
                    Smart Site Management
                  </h4>
                  <p className="text-xs text-slate-500 mt-1 leading-normal font-light">
                    Real-time insights on labor, materials, and equipment allocation.
                  </p>
                </div>
              </div>

              {/* Card 3: Predictive Risk Assessment */}
              <div className="p-5 rounded-2xl border bg-white border-slate-200/65 flex flex-col gap-3.5 shadow-sm shadow-slate-100/40">
                <div className="p-2 w-9 h-9 rounded-xl flex items-center justify-center bg-blue-50 text-blue-600 border border-blue-100/50">
                  <AlertTriangle className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h4 className="text-[14px] font-bold leading-snug text-slate-900">
                    Predictive Risk Assessment
                  </h4>
                  <p className="text-xs text-slate-500 mt-1 leading-normal font-light">
                    Pre-emptively flags supply chain shortages and crane operations wind risks.
                  </p>
                </div>
              </div>

              {/* Card 4: Automated Cost Tracking */}
              <div className="p-5 rounded-2xl border bg-white border-slate-200/65 flex flex-col gap-3.5 shadow-sm shadow-slate-100/40">
                <div className="p-2 w-9 h-9 rounded-xl flex items-center justify-center bg-blue-50 text-blue-600 border border-blue-100/50">
                  <BarChart3 className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h4 className="text-[14px] font-bold leading-snug text-slate-900">
                    Automated Cost Tracking
                  </h4>
                  <p className="text-xs text-slate-500 mt-1 leading-normal font-light">
                    Instantly audits purchase orders against locked BOQ limits to avoid overruns.
                  </p>
                </div>
              </div>

            </div>
          </div>

          {/* Right side: Fully Interactive AI Coprocessor Terminal Console */}
          <div className="w-full min-w-0 text-left lg:col-span-6">
            <div className="space-y-4 rounded-3xl border border-slate-200/60 bg-white p-4 shadow-xl shadow-slate-100/70 sm:p-5">
              
              {/* Terminal Screen Header */}
              <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="flex h-2.5 w-2.5 rounded-full bg-blue-600 animate-pulse" />
                  <span className="truncate font-mono text-xs font-bold text-slate-700">buildflow-coprocessor.sh</span>
                </div>
                <span className="hidden shrink-0 font-mono text-[10px] text-slate-400 sm:inline">Node: Sydney_Harbour_v1.4</span>
              </div>

              {/* Terminal Logs Viewport */}
              <div className="relative">
                <pre className="min-h-[260px] max-h-[320px] overflow-y-auto whitespace-pre-wrap break-words rounded-2xl border border-slate-900 bg-slate-950 p-3 font-mono text-[10px] leading-relaxed text-slate-300 shadow-inner shadow-black/50 scrollbar-thin scrollbar-thumb-slate-800 select-text sm:min-h-[300px] sm:p-5 sm:text-[11px]">
                  {terminalLogs}
                  {isAiLoading && (
                    <span className="inline-block ml-1 w-1.5 h-3 bg-blue-500 animate-pulse" />
                  )}
                </pre>
                
                {/* Floating spinner loader overlay when analyzing */}
                {isAiLoading && (
                  <div className="absolute inset-0 bg-slate-950/20 backdrop-blur-[1px] flex items-center justify-center rounded-2xl">
                    <div className="flex items-center gap-2 px-4 py-2 bg-slate-900 border border-slate-800 rounded-full shadow text-white/90 text-[10px] font-mono">
                      <svg className="animate-spin h-3.5 w-3.5 text-blue-500" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      Analyzing system logs...
                    </div>
                  </div>
                )}
              </div>

              {/* Predefined Search Suggestion Tags */}
              <div className="space-y-2">
                <span className="text-[10px] font-bold text-slate-450 uppercase tracking-wider block">Suggested Queries:</span>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => runCoprocessorQuery("Check crane wind risk tomorrow")}
                    disabled={isAiLoading}
                    className="px-3 py-1.5 text-[11px] font-mono font-medium rounded-lg border border-slate-200 hover:border-blue-400 hover:bg-blue-50/30 text-slate-600 hover:text-blue-600 transition-all cursor-pointer disabled:opacity-50"
                  >
                    🔍 Wind Speed Delay?
                  </button>
                  <button
                    onClick={() => runCoprocessorQuery("Check concrete purchase order budget limits")}
                    disabled={isAiLoading}
                    className="px-3 py-1.5 text-[11px] font-mono font-medium rounded-lg border border-slate-200 hover:border-blue-400 hover:bg-blue-50/30 text-slate-600 hover:text-blue-600 transition-all cursor-pointer disabled:opacity-50"
                  >
                    🔍 PO Budget Overrun?
                  </button>
                  <button
                    onClick={() => runCoprocessorQuery("Audit roster geofence coordinate logs")}
                    disabled={isAiLoading}
                    className="px-3 py-1.5 text-[11px] font-mono font-medium rounded-lg border border-slate-200 hover:border-blue-400 hover:bg-blue-50/30 text-slate-600 hover:text-blue-600 transition-all cursor-pointer disabled:opacity-50"
                  >
                    🔍 Crew Geofence check?
                  </button>
                </div>
              </div>

              {/* Interactive custom prompt input search bar */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  runCoprocessorQuery(aiSearchQuery);
                  setAiSearchQuery('');
                }}
                className="flex flex-col items-stretch gap-2 border-t border-slate-100 pt-3 sm:flex-row sm:items-center"
              >
                <input
                  type="text"
                  value={aiSearchQuery}
                  onChange={(e) => setAiSearchQuery(e.target.value)}
                  placeholder="Ask coprocessor custom query (e.g. 'Audit concrete stock levels')..."
                  disabled={isAiLoading}
                  className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 font-mono text-xs text-slate-800 outline-none transition-all focus:border-blue-500 focus:bg-white focus:ring-1 focus:ring-blue-500/20 disabled:opacity-50"
                />
                <button
                  type="submit"
                  disabled={isAiLoading || !aiSearchQuery.trim()}
                  className="w-full rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-blue-500/10 transition-colors hover:bg-blue-500 disabled:opacity-50 sm:w-auto"
                >
                  Analyze
                </button>
              </form>

            </div>
          </div>

        </div>
      </section>

      {/* 8. Feature Showcase sections (Interactive 12-Step Construction Workflow Timeline) */}
      <WorkflowShowcase />

      {/* 9. Customer Stories / Project Cards */}
      <section className="border-b border-slate-200 bg-slate-100/50 py-16 sm:py-24">
        <div className="mx-auto max-w-7xl space-y-10 px-4 text-center sm:space-y-16 sm:px-6 lg:px-8">
          
          <div className="max-w-3xl mx-auto space-y-4">
            <h2 className="text-3xl font-black text-slate-900 sm:text-4xl">
              Proven Project ROI Case Studies
            </h2>
            <p className="text-sm text-slate-550 font-light">
              See how major builders digitized coordination, reduced materials waste, and optimized billing using BuildFlow.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-left">
            
            {/* Case Study 1 */}
            <div className="space-y-6 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
              <div className="space-y-2">
                <span className="text-[10px] font-bold text-blue-600 uppercase tracking-widest block">Commercial Development</span>
                <h4 className="font-bold text-lg text-slate-900">Sydney Harbour Tower - Phase II</h4>
                <p className="text-xs text-slate-500 font-light leading-relaxed">
                  Sarah Jenkins (Director) reported that shifting from paper progress logging to BuildFlow's geofenced roster system cut administrative overhead by 70%.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 font-mono text-[11px] sm:grid-cols-3 sm:gap-2">
                <div>
                  <span className="text-slate-450 block text-[9px] uppercase font-sans">Project Duration</span>
                  <span className="font-bold text-slate-900">18 Months</span>
                </div>
                <div>
                  <span className="text-slate-450 block text-[9px] uppercase font-sans">Budget Variance</span>
                  <span className="font-bold text-emerald-600">&lt; 1.2%</span>
                </div>
                <div>
                  <span className="text-slate-450 block text-[9px] uppercase font-sans">Admin Savings</span>
                  <span className="font-bold text-slate-900">$145,000</span>
                </div>
              </div>
            </div>

            {/* Case Study 2 */}
            <div className="space-y-6 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
              <div className="space-y-2">
                <span className="text-[10px] font-bold text-blue-600 uppercase tracking-widest block">Civil Infrastructure</span>
                <h4 className="font-bold text-lg text-slate-900">Western Highway Widening Project</h4>
                <p className="text-xs text-slate-505 font-light leading-relaxed">
                  Synergy Builders logged 24,000 concrete pours and verified subcontractor GPS attendance parameters, securing accurate wage payouts.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 font-mono text-[11px] sm:grid-cols-3 sm:gap-2">
                <div>
                  <span className="text-slate-450 block text-[9px] uppercase font-sans">Project Duration</span>
                  <span className="font-bold text-slate-900">24 Months</span>
                </div>
                <div>
                  <span className="text-slate-450 block text-[9px] uppercase font-sans">Material Savings</span>
                  <span className="font-bold text-emerald-600">8.4% Steel</span>
                </div>
                <div>
                  <span className="text-slate-450 block text-[9px] uppercase font-sans">ROI Percentage</span>
                  <span className="font-bold text-slate-900">312%</span>
                </div>
              </div>
            </div>

          </div>

        </div>
      </section>

      {/* 10. Enterprise Security & Audit logs */}
      <section className="mx-auto max-w-7xl border-b border-slate-200 px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          
          <div className="text-left space-y-6">
            <h3 className="text-2xl sm:text-4xl font-black text-slate-900 leading-tight">
              Enterprise-Grade Data Security
            </h3>
            <p className="text-sm text-slate-500 font-light leading-relaxed">
              We enforce strict multi-tenant isolation rules. Subcontractors can only view parameters scoped to their awarded contracts. Every PO signature, BOQ change, and GPS log check-in writes a permanent entry to the audit log database.
            </p>

            <div className="space-y-4 text-xs">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                <span>TLS 1.3 encryption on database transfers</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                <span>Granular RBAC matrices across 14 roles</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                <span>Permanent read-only audit logging</span>
              </div>
            </div>
          </div>

            <div className="space-y-4 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm sm:p-6">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <Shield className="h-5 w-5 text-blue-600" />
              <span className="font-bold text-xs text-slate-800">Active Permissions Matrix</span>
            </div>
            
            <div className="min-w-[420px] space-y-2 font-mono text-[10px]">
              <div className="flex justify-between gap-4 border-b border-slate-100 pb-1.5 text-slate-400">
                <span>Role Name</span>
                <span>Procure Release</span>
                <span>BOQ Modify</span>
              </div>
              <div className="flex justify-between gap-4 border-b border-slate-100 py-1.5">
                <span className="font-bold text-slate-800">Project Manager</span>
                <span className="text-emerald-600 font-bold">✓ Verify Only</span>
                <span className="text-rose-500 font-bold">❌ Locked</span>
              </div>
              <div className="flex justify-between gap-4 border-b border-slate-100 py-1.5">
                <span className="font-bold text-slate-800">Company Owner</span>
                <span className="text-emerald-600 font-bold">✓ Full Sign</span>
                <span className="text-emerald-600 font-bold">✓ Edit Baseline</span>
              </div>
              <div className="flex justify-between gap-4 py-1.5">
                <span className="font-bold text-slate-800">Site Engineer</span>
                <span className="text-rose-500 font-bold">❌ Prohibited</span>
                <span className="text-rose-500 font-bold">❌ Prohibited</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 11. SaaS Pricing Comparison Panel (Stripe & Linear styled) */}
      <PricingTable />

      {/* 12. Book Live Demo Scheduler Widget */}
      <section id="demo" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
        
        <div className="relative grid grid-cols-1 items-center gap-6 overflow-hidden rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:gap-8 sm:p-8 lg:grid-cols-12">
          
          {/* Left info column */}
          <div className="lg:col-span-5 text-left space-y-6">
            <div className="h-10 w-10 flex items-center justify-center rounded-xl bg-blue-500/10 text-blue-600">
              <Calendar className="h-5 w-5" />
            </div>
            <h3 className="text-2xl sm:text-4xl font-black text-slate-900 leading-tight">
              Schedule a Live 1-on-1 Product Demo
            </h3>
            <p className="text-sm text-slate-500 font-light leading-relaxed">
              Connect with a BuildFlow Solutions Engineer to walkthrough BOQ budget setups, PM approval routing constraints, and custom webhook configurations.
            </p>

            {/* PM representative card */}
            <div className="flex items-center space-x-3 bg-slate-50 p-3 rounded-xl border border-slate-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img 
                src="https://images.unsplash.com/photo-1581092160607-ee22621dd758?q=80&w=200" 
                alt="Construction Engineer Representative"
                className="h-10 w-10 rounded-full object-cover"
              />
              <div className="text-[10px]">
                <div className="font-bold text-slate-800">Marcus Brody</div>
                <p className="text-slate-500">Enterprise Solutions Consultant, Sydney</p>
              </div>
            </div>
          </div>

          {/* Right interactive Calendly mock widget */}
          <div className="min-w-0 rounded-2xl border border-slate-100 bg-slate-50/50 p-4 text-left shadow-sm sm:p-6 lg:col-span-7">
            {demoBooked ? (
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center py-12 space-y-4"
              >
                <div className="h-12 w-12 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 flex items-center justify-center mx-auto">
                  <Check className="h-6 w-6" />
                </div>
                <div className="space-y-1.5">
                  <h4 className="font-bold text-slate-900">Product Demo Scheduled!</h4>
                  <p className="text-xs text-slate-500">
                    Your demo is confirmed for <strong className="text-slate-800">{selectedDate}</strong> at <strong className="text-slate-800">{selectedTime}</strong>. We sent calendar links to your email.
                  </p>
                </div>
                <button
                  onClick={() => setDemoBooked(false)}
                  className="px-4 py-2 border border-slate-200 rounded-lg text-xs hover:bg-slate-100 font-bold"
                >
                  Reschedule Demo
                </button>
              </motion.div>
            ) : (
              <div className="space-y-6">
                {/* Carousel Month Switcher Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-3">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-blue-600 shrink-0" />
                    <span className="text-sm font-bold text-slate-900">
                      {MONTH_NAMES[viewMonth]} {viewYear}
                    </span>
                  </div>

                  {/* Month Carousel Control Buttons */}
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handlePrevMonth}
                      className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 transition-all cursor-pointer shadow-xs"
                      title="Previous Month"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={handleNextMonth}
                      className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 transition-all cursor-pointer shadow-xs"
                      title="Next Month"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Day of Week Headers (Sun - Sat) */}
                <div className="grid grid-cols-7 gap-1 text-center font-bold text-[10px] text-slate-400 uppercase tracking-wider">
                  <span>Sun</span>
                  <span>Mon</span>
                  <span>Tue</span>
                  <span>Wed</span>
                  <span>Thu</span>
                  <span>Fri</span>
                  <span>Sat</span>
                </div>

                {/* Full Dynamic Month Grid */}
                {(() => {
                  const todayObj = new Date();
                  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
                  const firstDayIndex = new Date(viewYear, viewMonth, 1).getDay(); // 0 = Sun
                  const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate();

                  const paddingBefore = Array.from({ length: firstDayIndex }, (_, i) => prevMonthDays - firstDayIndex + 1 + i);
                  const daysArray = Array.from({ length: daysInMonth }, (_, i) => i + 1);
                  const totalCellsSoFar = paddingBefore.length + daysArray.length;
                  const totalGridCells = totalCellsSoFar > 35 ? 42 : 35;
                  const paddingAfter = Array.from({ length: totalGridCells - totalCellsSoFar }, (_, i) => i + 1);

                  return (
                    <div className="grid grid-cols-7 gap-1.5 text-center text-xs">
                      {/* Previous Month Padding */}
                      {paddingBefore.map((pDay) => (
                        <div key={`prev-${pDay}`} className="py-2 text-slate-300 text-[11px] font-light select-none">
                          {pDay}
                        </div>
                      ))}

                      {/* Current Month Days */}
                      {daysArray.map((day) => {
                        const mFormatted = (viewMonth + 1).toString().padStart(2, '0');
                        const dFormatted = day.toString().padStart(2, '0');
                        const dateStr = `${viewYear}-${mFormatted}-${dFormatted}`;
                        const active = selectedDate === dateStr;

                        const isToday =
                          todayObj.getFullYear() === viewYear &&
                          todayObj.getMonth() === viewMonth &&
                          todayObj.getDate() === day;

                        const cellDate = new Date(viewYear, viewMonth, day);
                        const todayMidnight = new Date(todayObj.getFullYear(), todayObj.getMonth(), todayObj.getDate());
                        const isPastDate = mounted && cellDate < todayMidnight;

                        return (
                          <button
                            key={dateStr}
                            type="button"
                            disabled={isPastDate}
                            onClick={() => setSelectedDate(dateStr)}
                            className={`py-2 px-1 rounded-lg border text-xs font-semibold transition-all cursor-pointer ${
                              isPastDate
                                ? 'opacity-35 cursor-not-allowed text-slate-300 bg-slate-50 border-slate-100'
                                : active
                                ? 'bg-blue-600 text-white border-blue-600 font-bold shadow-md shadow-blue-500/20 scale-[1.03]'
                                : isToday
                                ? 'bg-blue-50 text-blue-700 border-blue-300 hover:bg-blue-100 font-bold'
                                : 'bg-white border-slate-200/80 hover:border-blue-400 hover:bg-slate-50 text-slate-700'
                            }`}
                          >
                            {day}
                          </button>
                        );
                      })}

                      {/* Next Month Padding */}
                      {paddingAfter.map((nDay) => (
                        <div key={`next-${nDay}`} className="py-2 text-slate-300 text-[11px] font-light select-none">
                          {nDay}
                        </div>
                      ))}
                    </div>
                  );
                })()}

                {/* Real-time Time Slots Selection */}
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-1 text-xs font-bold text-slate-500">
                    <span>Select Time Slot</span>
                      <span suppressHydrationWarning className="text-right text-[10px] font-normal text-slate-400">
                      Date: {selectedDate}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs">
                    {['09:00 AM', '10:30 AM', '11:30 AM', '02:00 PM', '04:30 PM'].map((time) => {
                      const active = selectedTime === time;
                      const isPassed = isTimeSlotPassed(selectedDate, time);

                      return (
                        <button
                          key={time}
                          type="button"
                          disabled={isPassed}
                          onClick={() => !isPassed && setSelectedTime(time)}
                          className={`px-3 py-1.5 rounded-lg border transition-all ${
                            isPassed
                              ? 'opacity-40 cursor-not-allowed bg-slate-100 border-slate-200 text-slate-400 line-through'
                              : active
                              ? 'bg-blue-600 text-white border-blue-600 font-bold shadow-sm'
                              : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700 cursor-pointer'
                          }`}
                        >
                          <span>{time}</span>
                          {isPassed && <span className="ml-1 text-[9px] no-underline font-normal">(Passed)</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isTimeSlotPassed(selectedDate, selectedTime) || isBookingDemo}
                  onClick={handleBookDemo}
                  className="w-full btn-premium py-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-md cursor-pointer transition-colors flex items-center justify-center gap-2"
                >
                  {isBookingDemo ? (
                    <span>Scheduling Demo...</span>
                  ) : signedInUser ? (
                    <span>Confirm & Schedule Demo</span>
                  ) : (
                    <span>Confirm & Proceed to Sign Up</span>
                  )}
                </button>
              </div>
            )}
          </div>

        </div>
      </section>

      {/* FAQ Section */}
      <section id="section-faq" onClick={() => notifySectionClick('faq')} className={`mx-auto max-w-4xl border-t border-slate-200 px-4 py-16 sm:px-6 sm:py-24 lg:px-8 ${isCmsDraftMode ? 'cursor-pointer hover:outline hover:outline-2 hover:outline-blue-500' : ''}`}>
        
        <div className="text-center mb-16">
          <h2 className="flex flex-col items-center justify-center gap-2 text-3xl font-extrabold text-slate-900 sm:flex-row sm:text-4xl">
            <HelpCircle className="h-8 w-8 text-blue-600" /> {faqSection?.title || "Frequently Asked Questions"}
          </h2>
        </div>

        <div className="space-y-4">
          {(faqSection?.items || [
            {
              q: "How does the Tenant Isolation guarantee data safety?",
              a: "BuildFlow filters all database fetches at the query layer using a context-injected company ID. Even if query filters are omitted by accident, the core middleware enforces strict scope isolation to ensure company A can never read or write records belonging to company B."
            },
            {
              q: "Can we import our existing BOQ worksheets from Excel?",
              a: "Yes. BuildFlow provides a standard Excel/CSV template download. Once populated, you can import thousands of BOQ line items with description, quantity, and unit rates directly into your project in one click."
            },
            {
              q: "How do double-signature procurement approvals prevent leakage?",
              a: "Any purchase requisition generated on-site must route through a PM (who checks budget limits against the locked BOQ) and a Finance Officer (who checks overall cash flows). Tying procurement to the BOQ baseline ensures site teams cannot commit to over-budget orders without formal variance change approvals."
            },
            {
              q: "Does BuildFlow require a native mobile app download?",
              a: "No. BuildFlow is built as a highly responsive web application. Site engineers, store managers, and safety wardens can access all core features (camera attachments, GPS attendance marking, DPR inputs) directly from any mobile browser, saving installation and maintenance overheads."
            }
          ]).map((item: any, index: number) => (
            <div 
              key={index} 
              className="border border-slate-200 bg-white rounded-xl overflow-hidden shadow-sm"
            >
              <button 
                onClick={() => setOpenFaq(openFaq === index ? null : index)}
                className="flex w-full items-start justify-between gap-4 p-4 text-left text-sm font-bold text-slate-800 transition-colors hover:text-blue-600 sm:p-5"
              >
                <span>{item.q || item.question}</span>
                <ChevronRight className={`h-4 w-4 transition-transform ${openFaq === index ? 'rotate-90 text-blue-600' : 'text-slate-450'}`} />
              </button>
              
              <AnimatePresence>
                {openFaq === index && (
                  <motion.div 
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="border-t border-slate-100 bg-slate-50/50"
                  >
                    <p className="p-5 text-xs text-slate-500 leading-relaxed font-light">{item.a || item.answer}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer id="section-footer" onClick={() => notifySectionClick('footer')} className={`border-t border-slate-200 bg-white py-10 sm:py-12 ${isCmsDraftMode ? 'cursor-pointer hover:outline hover:outline-2 hover:outline-blue-500' : ''}`}>
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row justify-between items-center gap-6 text-slate-450 text-xs">
          
          <div className="flex items-center space-x-2">
            <div className="h-6 w-6 rounded bg-blue-600 text-white flex items-center justify-center font-bold">
              <Building2 className="h-3.5 w-3.5" />
            </div>
            <span className="font-bold text-slate-700">{footerSection?.companyName || "BuildFlow ERP"}</span>
          </div>

          <div className="flex flex-wrap justify-center gap-6 font-semibold">
            <Link href="/blog-placeholder" className="hover:text-blue-600 transition-colors">Blog</Link>
            <Link href="/docs-placeholder" className="hover:text-blue-600 transition-colors">Documentation</Link>
            <a href="#" className="hover:text-blue-600 transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-blue-600 transition-colors">Terms of Service</a>
            <a href="#" className="hover:text-blue-600 transition-colors">Contact Support</a>
          </div>

          <div>
            &copy; {new Date().getFullYear()} {footerSection?.copyrightText || "BuildFlow ERP Pty Ltd. All rights reserved."}
          </div>
        </div>
      </footer>

    </div>
  );
}
