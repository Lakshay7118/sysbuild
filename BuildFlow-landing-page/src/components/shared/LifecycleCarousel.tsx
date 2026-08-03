'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import gsap from 'gsap';

/* ─────────────── Step Data ─────────────── */
const LIFECYCLE_STEPS = [
  {
    number: 1,
    title: 'Sales Prospect & CRM Lead',
    description:
      'Capture structural drawings, client estimates, and site survey data directly into the sales pipeline. Automate follow-ups and proposal generation.',
    tag: 'CRM / SALES',
    image:
      'https://images.unsplash.com/photo-1600880292203-757bb62b4baf?q=80&w=1200&auto=format&fit=crop',
    imageAlt: 'Sales team meeting with blueprints and CRM dashboard',
  },
  {
    number: 2,
    title: 'Tender Comparison & Bidding',
    description:
      'Compare quotes from concrete, steel, and MEP subcontractors side-by-side. Score bids on price, schedule, and compliance. Award contracts digitally.',
    tag: 'TENDERING',
    image:
      'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?q=80&w=1200&auto=format&fit=crop',
    imageAlt: 'Tender comparison documents and cost estimation meeting',
  },
  {
    number: 3,
    title: 'BOQ Quantity Lock',
    description:
      'Lock structural estimates as a baseline limit. Every purchase order is validated against the approved BOQ ceiling — preventing scope creep and budget overruns.',
    tag: 'ESTIMATION',
    image:
      'https://images.unsplash.com/photo-1503387762-592deb58ef4e?q=80&w=1200&auto=format&fit=crop',
    imageAlt: 'Engineers reviewing blueprint quantities and material calculations',
  },
  {
    number: 4,
    title: 'Procurement & Purchase Orders',
    description:
      'Route purchase orders through dual-signature approval workflows. Track material deliveries, vendor invoices, and warehouse inventory in real time.',
    tag: 'PROCUREMENT',
    image:
      'https://images.unsplash.com/photo-1504307651254-35680f356dfd?q=80&w=1200&auto=format&fit=crop',
    imageAlt: 'Construction warehouse with materials and purchase order management',
  },
  {
    number: 5,
    title: 'Handover & Project Closeout',
    description:
      'Generate occupancy checklists, compile quality audit certificates, and deliver the complete digital project archive to the client in a single handover pack.',
    tag: 'CLOSEOUT',
    image:
      'https://images.unsplash.com/photo-1541888946425-d81bb19240f5?q=80&w=1200&auto=format&fit=crop',
    imageAlt: 'Completed building project handover with engineers',
  },
];

const AUTOPLAY_INTERVAL = 5000;
const EASE_CURVE: [number, number, number, number] = [0.25, 0.46, 0.45, 0.94];

export default function LifecycleCarousel() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const autoplayTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const progressRef = useRef<HTMLDivElement>(null);

  /* ── Auto-play logic ── */
  const startAutoplay = useCallback(() => {
    if (autoplayTimerRef.current) clearInterval(autoplayTimerRef.current);
    autoplayTimerRef.current = setInterval(() => {
      setDirection(1);
      setActiveIndex((prev) => (prev + 1) % LIFECYCLE_STEPS.length);
    }, AUTOPLAY_INTERVAL);
  }, []);

  const resetAutoplay = useCallback(() => {
    startAutoplay();
  }, [startAutoplay]);

  useEffect(() => {
    startAutoplay();
    return () => {
      if (autoplayTimerRef.current) clearInterval(autoplayTimerRef.current);
    };
  }, [startAutoplay]);

  /* ── GSAP progress bar ── */
  useEffect(() => {
    if (progressRef.current) {
      gsap.killTweensOf(progressRef.current);
      gsap.fromTo(
        progressRef.current,
        { scaleX: 0 },
        {
          scaleX: 1,
          duration: AUTOPLAY_INTERVAL / 1000,
          ease: 'none',
        }
      );
    }
  }, [activeIndex]);

  /* ── Click handler ── */
  const goToStep = (index: number) => {
    if (index === activeIndex) return;
    setDirection(index > activeIndex ? 1 : -1);
    setActiveIndex(index);
    resetAutoplay();
  };

  const currentStep = LIFECYCLE_STEPS[activeIndex];

  return (
    <section
      id="lifecycle"
      className="overflow-hidden border-b border-slate-200 bg-white py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* ── Section Header ── */}
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-3">
          <p className="text-xs font-bold tracking-[0.25em] text-blue-600 uppercase">
            One Platform. Every Stage.
          </p>
          <h2 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-black text-slate-900 leading-[1.15] tracking-tight">
            Integrated Construction Lifecycle
          </h2>
          <p className="text-sm sm:text-base text-slate-500 font-light max-w-xl mx-auto leading-relaxed">
            BuildFlow synchronizes records automatically across the entire
            project lifespan — from tender bidding down to handover.
          </p>
        </div>

        {/* ── Main Content Grid ── */}
        <div className="grid min-w-0 grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-10">
          {/* ── LEFT: Timeline ── */}
          <div className="min-w-0 lg:col-span-5 xl:col-span-4">
            <div className="relative">

              {/* Steps */}
              <div className="space-y-1">
                {LIFECYCLE_STEPS.map((step, idx) => {
                  const isActive = idx === activeIndex;
                  return (
                    <button
                      key={step.number}
                      onClick={() => goToStep(idx)}
                      className={`
                        group relative flex w-full min-w-0 items-start gap-3 rounded-2xl p-3 text-left transition-all duration-500 cursor-pointer sm:gap-4 sm:p-4
                        ${isActive
                          ? 'bg-blue-50/80 border border-blue-100'
                          : 'bg-transparent border border-transparent hover:bg-slate-50/80 hover:border-slate-100'
                        }
                      `}
                    >
                      {/* Indicator dot */}
                      <div className="relative z-10 flex-shrink-0 mt-0.5">
                        <motion.div
                          animate={{
                            scale: isActive ? 1 : 0.75,
                            backgroundColor: isActive ? '#2563eb' : '#e2e8f0',
                          }}
                          transition={{
                            type: 'spring',
                            stiffness: 400,
                            damping: 25,
                          }}
                          className="h-[30px] w-[30px] rounded-full flex items-center justify-center relative"
                        >
                          {/* Glow ring */}
                          {isActive && (
                            <motion.div
                              initial={{ scale: 0.8, opacity: 0 }}
                              animate={{ scale: 1.5, opacity: 0 }}
                              transition={{
                                duration: 1.5,
                                repeat: Infinity,
                              }}
                              className="absolute inset-0 rounded-full bg-blue-400"
                            />
                          )}
                          <span
                            className={`relative z-10 text-[11px] font-bold ${
                              isActive ? 'text-white' : 'text-slate-400'
                            }`}
                          >
                            {step.number}
                          </span>
                        </motion.div>
                      </div>

                      {/* Text content */}
                      <div className="flex-1 min-w-0">
                        <h4
                          className={`text-[13px] sm:text-sm font-bold leading-snug transition-colors duration-300 ${
                            isActive ? 'text-slate-900' : 'text-slate-600 group-hover:text-slate-800'
                          }`}
                        >
                          {step.title}
                        </h4>
                        <motion.p
                          initial={false}
                          animate={{
                            height: isActive ? 'auto' : 0,
                            opacity: isActive ? 1 : 0,
                            marginTop: isActive ? 6 : 0,
                          }}
                          transition={{ duration: 0.4, ease: EASE_CURVE }}
                          className="text-xs text-slate-500 leading-relaxed overflow-hidden"
                        >
                          {step.description}
                        </motion.p>
                      </div>

                      {/* Active arrow indicator */}
                      <motion.div
                        animate={{
                          opacity: isActive ? 1 : 0,
                          x: isActive ? 0 : -8,
                        }}
                        transition={{ duration: 0.3 }}
                        className="flex-shrink-0 mt-1"
                      >
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 16 16"
                          fill="none"
                          className="text-blue-500"
                        >
                          <path
                            d="M6 4l4 4-4 4"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </motion.div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* ── RIGHT: Image Carousel ── */}
          <div className="min-w-0 lg:col-span-7 xl:col-span-8">
            <div className="relative overflow-hidden rounded-2xl border border-slate-200/60 bg-slate-100 shadow-xl shadow-slate-200/60">
              <AnimatePresence mode="wait">
                <motion.div
                  key={`badge-${activeIndex}`}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE_CURVE, delay: 0.15 } }}
                  exit={{ opacity: 0, y: -8, transition: { duration: 0.3, ease: EASE_CURVE } }}
                  className="absolute top-4 right-4 z-20"
                >
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-blue-600/90 backdrop-blur-sm text-[10px] font-bold tracking-wider text-white uppercase shadow-sm">
                    {currentStep.tag}
                  </span>
                </motion.div>
              </AnimatePresence>

              {/* Image container */}
              <div className="relative aspect-[16/10] overflow-hidden">
                <AnimatePresence mode="wait" custom={direction}>
                  <motion.img
                    key={`img-${activeIndex}`}
                    custom={direction}
                    variants={{
                      enter: (d: number) => ({
                        opacity: 0,
                        scale: 1.08,
                        filter: 'blur(8px)',
                        x: d > 0 ? 40 : -40,
                      }),
                      center: {
                        opacity: 1,
                        scale: 1,
                        filter: 'blur(0px)',
                        x: 0,
                        transition: { duration: 0.7, ease: EASE_CURVE },
                      },
                      exit: (d: number) => ({
                        opacity: 0,
                        scale: 0.95,
                        filter: 'blur(4px)',
                        x: d > 0 ? -30 : 30,
                        transition: { duration: 0.5, ease: EASE_CURVE },
                      }),
                    }}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    src={currentStep.image}
                    alt={currentStep.imageAlt}
                    className="absolute inset-0 w-full h-full object-cover"
                    draggable={false}
                  />
                </AnimatePresence>

                {/* Bottom gradient overlay for text */}
                <div className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/70 via-black/30 to-transparent z-10" />
              </div>

              {/* Bottom overlay text */}
              <div className="absolute bottom-0 inset-x-0 z-20 p-5 sm:p-6">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={`text-${activeIndex}`}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE_CURVE, delay: 0.15 } }}
                    exit={{ opacity: 0, y: -8, transition: { duration: 0.3, ease: EASE_CURVE } }}
                  >
                    <h3 className="text-lg sm:text-xl font-bold text-white leading-tight">
                      {currentStep.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-white/80 mt-1.5 leading-relaxed max-w-lg">
                      {currentStep.description}
                    </p>
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Progress bar */}
              <div className="absolute bottom-0 inset-x-0 h-[3px] bg-white/10 z-30">
                <div
                  ref={progressRef}
                  className="h-full bg-blue-500 origin-left"
                  style={{ transform: 'scaleX(0)' }}
                />
              </div>
            </div>

            {/* Dot indicators */}
            <div className="flex items-center justify-center gap-2 mt-5">
              {LIFECYCLE_STEPS.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => goToStep(idx)}
                  className="group p-1 cursor-pointer"
                  aria-label={`Go to step ${idx + 1}`}
                >
                  <motion.div
                    animate={{
                      width: idx === activeIndex ? 24 : 8,
                      backgroundColor:
                        idx === activeIndex ? '#2563eb' : '#d1d5db',
                    }}
                    transition={{
                      type: 'spring',
                      stiffness: 400,
                      damping: 30,
                    }}
                    className="h-2 rounded-full"
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
