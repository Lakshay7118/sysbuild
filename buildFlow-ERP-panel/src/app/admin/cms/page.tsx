'use client';

import React, { useState, useEffect, useRef } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import {
  Monitor,
  Tablet,
  Smartphone,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Save,
  Rocket,
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  MoveUp,
  MoveDown,
  Layers,
  Sparkles,
  Type,
  Image as ImageIcon,
  Link as LinkIcon,
  Video,
  HelpCircle,
  Check,
  Plus,
  Trash2,
  RefreshCw,
  Sliders,
  ShieldAlert,
  Info,
  ArrowRight,
  Lock,
  Shield,
  Compass,
  FileSpreadsheet,
  Building2,
  Cpu,
  Users,
  BarChart3,
  Hammer,
  Warehouse,
  HardHat,
  Terminal,
  FileText,
  Calendar,
  Clock,
  ExternalLink
} from 'lucide-react';

interface Section {
  id: string;
  name: string;
  enabled: boolean;
  data: any;
}

interface ValidationReport {
  isValid: boolean;
  summary: {
    errorCount: number;
    warningCount: number;
    totalChecks: number;
    canPublish: boolean;
  };
  items: Array<{
    id: string;
    type: 'error' | 'warning' | 'info';
    category: string;
    message: string;
    component: string;
  }>;
}

export default function VisualWebsiteBuilderPage() {
  // Device Viewport Mode
  const [deviceViewport, setDeviceViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  
  // CMS State
  const [sections, setSections] = useState<Section[]>([]);
  const [pageTitle, setPageTitle] = useState('Home Page');
  const [selectedSectionId, setSelectedSectionId] = useState<string>('hero');
  const [status, setStatus] = useState<'DRAFT' | 'PUBLISHED'>('DRAFT');
  const [publishedAt, setPublishedAt] = useState<string | null>(null);

  // States
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [lastSavedTime, setLastSavedTime] = useState<string | null>(null);
  const [isPublishing, setIsPublishing] = useState(false);

  // Validation & Modal States
  const [validationReport, setValidationReport] = useState<ValidationReport | null>(null);
  const [showValidationModal, setShowValidationModal] = useState(false);
  const [publishSuccessMsg, setPublishSuccessMsg] = useState<string | null>(null);

  // Live Iframe Reference for Canvas Mode
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const canvasContainerRef = useRef<HTMLDivElement | null>(null);
  const [containerDimensions, setContainerDimensions] = useState<{ w: number; h: number }>({ w: 900, h: 580 });

  useEffect(() => {
    const updateDimensions = () => {
      if (canvasContainerRef.current) {
        setContainerDimensions({
          w: canvasContainerRef.current.clientWidth,
          h: canvasContainerRef.current.clientHeight,
        });
      }
    };
    updateDimensions();
    window.addEventListener('resize', updateDimensions);
    return () => window.removeEventListener('resize', updateDimensions);
  }, []);

  const targetWidth = deviceViewport === 'desktop' ? 1280 : deviceViewport === 'tablet' ? 768 : 375;
  const currentContainerWidth = Math.max(300, containerDimensions.w - 16);
  const currentContainerHeight = Math.max(300, containerDimensions.h - 16);
  const scaleFactor = deviceViewport === 'desktop'
    ? Math.min(1, currentContainerWidth / targetWidth)
    : 1;

  useEffect(() => {
    fetchDraftPage();
  }, []);

  // Listen to postMessages from live iframe canvas
  useEffect(() => {
    const handleCanvasMessage = (event: MessageEvent) => {
      if (event.data && event.data.type === 'BUILDFLOW_CMS_SECTION_CLICK') {
        const secId = event.data.sectionId;
        if (secId) {
          setSelectedSectionId(secId);
        }
      }
    };
    window.addEventListener('message', handleCanvasMessage);
    return () => window.removeEventListener('message', handleCanvasMessage);
  }, []);

  // Sync draft data to iframe when sections update
  useEffect(() => {
    if (iframeRef.current && iframeRef.current.contentWindow) {
      iframeRef.current.contentWindow.postMessage(
        { type: 'BUILDFLOW_CMS_DRAFT_SYNC', sections },
        '*'
      );
    }
  }, [sections]);

  const fetchDraftPage = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/admin/cms/home/draft');
      const json = await res.json();
      if (json.success && json.data) {
        const d = json.data;
        setStatus(d.status || 'DRAFT');
        setPublishedAt(d.publishedAt || null);
        if (d.draftData && Array.isArray(d.draftData.sections)) {
          setSections(d.draftData.sections);
        }
      }
    } catch (e) {
      console.error('Failed to fetch CMS draft page:', e);
    } finally {
      setIsLoading(false);
    }
  };

  const autoSaveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const handleUpdateSectionData = (sectionId: string, updatedData: any) => {
    setSections((prev) => {
      const next = prev.map((sec) => (sec.id === sectionId ? { ...sec, data: { ...sec.data, ...updatedData } } : sec));
      triggerAutoSave(next);
      return next;
    });
  };

  const handleToggleSectionEnabled = (sectionId: string) => {
    setSections((prev) => {
      const next = prev.map((sec) => (sec.id === sectionId ? { ...sec, enabled: !sec.enabled } : sec));
      triggerAutoSave(next);
      return next;
    });
  };

  const triggerAutoSave = (currentSections: Section[]) => {
    if (autoSaveTimeoutRef.current) clearTimeout(autoSaveTimeoutRef.current);
    autoSaveTimeoutRef.current = setTimeout(() => {
      saveDraftToBackend(currentSections, false);
    }, 2000);
  };

  const saveDraftToBackend = async (currentSections: Section[], manual = true) => {
    setIsSaving(true);
    try {
      const payload = {
        title: pageTitle,
        draftData: {
          version: 1,
          pageTitle,
          sections: currentSections,
        },
      };

      const res = await fetch('/api/admin/cms/home/draft', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (json.success) {
        setLastSavedTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      }
    } catch (e) {
      console.error('Draft save failed:', e);
    } finally {
      setIsSaving(false);
    }
  };

  const handleRunValidation = async () => {
    try {
      const payload = {
        draftData: { sections },
      };
      const res = await fetch('/api/admin/cms/home/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (json.success) {
        setValidationReport(json.data);
        setShowValidationModal(true);
      }
    } catch (e) {
      console.error('Validation failed:', e);
    }
  };

  const handlePublishLive = async () => {
    setIsPublishing(true);
    setPublishSuccessMsg(null);

    try {
      const res = await fetch('/api/admin/cms/home/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });

      const json = await res.json();

      if (json.success) {
        setStatus('PUBLISHED');
        setPublishedAt(new Date().toLocaleString());
        setShowValidationModal(false);
        setPublishSuccessMsg('Website updated and published live to public landing page!');
      } else {
        alert(json.error?.message || 'Publishing failed');
      }
    } catch (e: any) {
      alert('Publishing error: ' + e.message);
    } finally {
      setIsPublishing(false);
    }
  };

  const selectAndScrollToSection = (secId: string) => {
    setSelectedSectionId(secId);
    if (iframeRef.current && iframeRef.current.contentWindow) {
      iframeRef.current.contentWindow.postMessage(
        { type: 'BUILDFLOW_CMS_SCROLL_TO', sectionId: secId },
        '*'
      );
    }
  };

  const selectedSection = sections.find((s) => s.id === selectedSectionId) || sections[0];

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[500px] space-y-4">
        <RefreshCw className="h-8 w-8 text-primary animate-spin" />
        <p className="text-sm font-semibold text-muted-foreground">Loading Visual Website Builder Canvas...</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* PAGE HEADER */}
      <PageHeader
        title="Website Builder"
        description="Full Visual Canvas Editor. The preview matches the live website 100% using shared production components."
      />

      {/* PUBLISH SUCCESS BANNER */}
      {publishSuccessMsg && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 flex items-center justify-between font-medium text-xs shadow-sm">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0" />
            <span>{publishSuccessMsg}</span>
          </div>
          <button onClick={() => setPublishSuccessMsg(null)} className="hover:opacity-75">
            ✕
          </button>
        </div>
      )}

      {/* TOP CONTROL TOOLBAR */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-card p-4 border border-border rounded-2xl shadow-sm min-h-[72px]">
        
        {/* Left Status */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center border border-primary/20 shrink-0">
            <Layers className="h-5 w-5" />
          </div>
          <div className="flex items-center gap-2">
            <h2 className="font-extrabold text-sm text-foreground">Visual Website Builder</h2>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
              status === 'PUBLISHED' ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20' : 'bg-amber-500/10 text-amber-500 border border-amber-500/20'
            }`}>
              {status === 'PUBLISHED' ? 'LIVE PUBLISHED' : 'DRAFT VERSION'}
            </span>
          </div>
        </div>

        {/* Viewport Toolbar */}
        <div className="flex items-center gap-1 bg-secondary/60 p-1.5 rounded-xl border border-border shadow-xs">
          <button
            onClick={() => setDeviceViewport('desktop')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              deviceViewport === 'desktop' ? 'bg-card text-primary shadow-xs' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Monitor className="h-3.5 w-3.5" />
            <span>Desktop</span>
          </button>

          <button
            onClick={() => setDeviceViewport('tablet')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              deviceViewport === 'tablet' ? 'bg-card text-primary shadow-xs' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Tablet className="h-3.5 w-3.5" />
            <span>Tablet (768px)</span>
          </button>

          <button
            onClick={() => setDeviceViewport('mobile')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              deviceViewport === 'mobile' ? 'bg-card text-primary shadow-xs' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Smartphone className="h-3.5 w-3.5" />
            <span>Mobile (375px)</span>
          </button>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5 w-full md:w-auto justify-end">
          <div className="text-[11px] text-muted-foreground flex items-center gap-1.5 pr-2">
            {isSaving ? (
              <>
                <RefreshCw className="h-3.5 w-3.5 animate-spin text-primary" />
                <span>Saving draft...</span>
              </>
            ) : lastSavedTime ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-500" />
                <span>Draft Saved {lastSavedTime}</span>
              </>
            ) : null}
          </div>

          <button
            onClick={() => saveDraftToBackend(sections, true)}
            disabled={isSaving}
            className="flex items-center gap-1.5 px-3 py-2 bg-secondary hover:bg-secondary/80 text-foreground rounded-xl text-xs font-bold transition-all border border-border cursor-pointer disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            <span>Save Draft</span>
          </button>

          <button
            onClick={handleRunValidation}
            className="flex items-center gap-1.5 px-3 py-2 bg-blue-600/10 hover:bg-blue-600/20 text-blue-600 rounded-xl text-xs font-bold transition-all border border-blue-500/20 cursor-pointer"
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            <span>Validate</span>
          </button>

          <button
            onClick={handleRunValidation}
            disabled={isPublishing}
            className="flex items-center gap-1.5 px-4 py-2 bg-primary hover:bg-primary/95 text-primary-foreground rounded-xl text-xs font-bold transition-all shadow-md shadow-primary/20 cursor-pointer disabled:opacity-50"
          >
            <Rocket className="h-3.5 w-3.5" />
            <span>Apply Changes</span>
          </button>
        </div>
      </div>

      {/* TWO-PANEL WORKSPACE: LIVE CANVAS MODE (LEFT/CENTER) + PROPERTY INSPECTOR (RIGHT) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 h-[calc(100vh-210px)]">
        
        {/* MAIN LIVE CANVAS MODE (8 COLS) */}
        <div className="lg:col-span-8 bg-card border border-border rounded-2xl flex flex-col overflow-hidden shadow-xs p-3">
          
          <div className="w-full flex items-center justify-between pb-2 mb-2 border-b border-border text-[11px] text-muted-foreground">
            <span className="font-bold text-foreground">Live Canvas Mode ({deviceViewport.toUpperCase()})</span>
            <span className="font-mono text-[10px] text-primary">Click any element on website to inspect & edit properties</span>
          </div>

          {/* Proportional Viewport Container embedding http://localhost:3000?cms_draft_mode=true */}
          <div
            ref={canvasContainerRef}
            className="w-full flex-1 bg-secondary/20 rounded-xl border border-border overflow-hidden relative flex items-start justify-start p-2"
          >
            {deviceViewport === 'desktop' ? (
              <div
                style={{
                  width: `${targetWidth}px`,
                  height: `${currentContainerHeight / scaleFactor}px`,
                  transform: `scale(${scaleFactor})`,
                  transformOrigin: 'top left',
                }}
                className="bg-white rounded-xl shadow-md overflow-hidden relative transition-all duration-300 shrink-0"
              >
                <iframe
                  ref={iframeRef}
                  src="http://localhost:3000?cms_draft_mode=true"
                  className="w-full h-full border-0 rounded-xl"
                  title="Live Landing Page Canvas"
                />
              </div>
            ) : (
              <div
                className={`h-full bg-white rounded-xl shadow-md overflow-hidden transition-all duration-300 mx-auto ${
                  deviceViewport === 'mobile' ? 'w-[375px]' : 'w-[768px]'
                }`}
              >
                <iframe
                  ref={iframeRef}
                  src="http://localhost:3000?cms_draft_mode=true"
                  className="w-full h-full border-0 rounded-xl"
                  title="Live Landing Page Canvas"
                />
              </div>
            )}
          </div>
        </div>

        {/* RIGHT PROPERTY INSPECTOR (4 COLS) */}
        <div className="lg:col-span-4 bg-card border border-border rounded-2xl flex flex-col overflow-hidden shadow-xs">
          
          <div className="p-3.5 border-b border-border bg-secondary/30 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-foreground">
              <Sliders className="h-4 w-4 text-primary" />
              <span>Property Inspector</span>
            </div>
            <span className="text-[10px] text-primary font-mono uppercase bg-primary/10 px-2 py-0.5 rounded font-bold">
              #{selectedSection?.id}
            </span>
          </div>

          <div className="p-3 border-b border-border flex items-center justify-between text-xs">
            <span className="font-bold text-foreground">Section Visibility</span>
            <button
              onClick={() => handleToggleSectionEnabled(selectedSection.id)}
              className={`px-3 py-1 rounded-full font-bold text-[10px] uppercase transition-all ${
                selectedSection.enabled ? 'bg-emerald-500 text-white' : 'bg-secondary text-muted-foreground'
              }`}
            >
              {selectedSection.enabled ? 'VISIBLE' : 'HIDDEN'}
            </button>
          </div>

          {/* EDITABLE FIELDS PANEL */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
            
            {/* HERO SECTION EDITABLE FIELDS */}
            {selectedSection?.id === 'hero' && (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground text-[10px] uppercase">Active Status Badge Text</label>
                  <input
                    type="text"
                    value={selectedSection.data?.badgeText || ''}
                    onChange={(e) => handleUpdateSectionData('hero', { badgeText: e.target.value })}
                    className="w-full px-3 py-2 bg-background border border-input rounded-xl text-xs outline-none focus:ring-1 focus:ring-primary text-foreground"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground text-[10px] uppercase">Main Hero Headline</label>
                  <textarea
                    rows={2}
                    value={selectedSection.data?.headline || ''}
                    onChange={(e) => handleUpdateSectionData('hero', { headline: e.target.value })}
                    className="w-full px-3 py-2 bg-background border border-input rounded-xl text-xs outline-none focus:ring-1 focus:ring-primary text-foreground font-bold"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground text-[10px] uppercase">Hero Subtitle</label>
                  <textarea
                    rows={3}
                    value={selectedSection.data?.subtext || ''}
                    onChange={(e) => handleUpdateSectionData('hero', { subtext: e.target.value })}
                    className="w-full px-3 py-2 bg-background border border-input rounded-xl text-xs outline-none focus:ring-1 focus:ring-primary text-foreground"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1.5">
                    <label className="font-bold text-muted-foreground text-[10px] uppercase">Primary Button</label>
                    <input
                      type="text"
                      value={selectedSection.data?.primaryButtonText || ''}
                      onChange={(e) => handleUpdateSectionData('hero', { primaryButtonText: e.target.value })}
                      className="w-full px-3 py-2 bg-background border border-input rounded-xl text-xs outline-none focus:ring-1 focus:ring-primary text-foreground font-bold text-blue-600"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="font-bold text-muted-foreground text-[10px] uppercase">Secondary Button</label>
                    <input
                      type="text"
                      value={selectedSection.data?.secondaryButtonText || ''}
                      onChange={(e) => handleUpdateSectionData('hero', { secondaryButtonText: e.target.value })}
                      className="w-full px-3 py-2 bg-background border border-input rounded-xl text-xs outline-none focus:ring-1 focus:ring-primary text-foreground"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground text-[10px] uppercase">Widget Project Name</label>
                  <input
                    type="text"
                    value={selectedSection.data?.widgetProjectName || ''}
                    onChange={(e) => handleUpdateSectionData('hero', { widgetProjectName: e.target.value })}
                    className="w-full px-3 py-2 bg-background border border-input rounded-xl text-xs outline-none focus:ring-1 focus:ring-primary text-foreground"
                  />
                </div>
              </div>
            )}

            {/* LEGACY OPERATIONS EDITABLE FIELDS + IMAGE URL */}
            {selectedSection?.id === 'legacy-ops' && (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground text-[10px] uppercase">Headline</label>
                  <input
                    type="text"
                    value={selectedSection.data?.headline || ''}
                    onChange={(e) => handleUpdateSectionData('legacy-ops', { headline: e.target.value })}
                    className="w-full px-3 py-2 bg-background border border-input rounded-xl text-xs outline-none focus:ring-1 focus:ring-primary text-foreground font-bold"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground text-[10px] uppercase">Subtitle Text</label>
                  <textarea
                    rows={2}
                    value={selectedSection.data?.subtext || ''}
                    onChange={(e) => handleUpdateSectionData('legacy-ops', { subtext: e.target.value })}
                    className="w-full px-3 py-2 bg-background border border-input rounded-xl text-xs outline-none focus:ring-1 focus:ring-primary text-foreground"
                  />
                </div>

                {/* IMAGE URL FIELD WITH LIVE PREVIEW */}
                <div className="space-y-1.5 p-3 rounded-xl border border-primary/20 bg-primary/5">
                  <label className="font-bold text-primary text-[10px] uppercase flex items-center justify-between">
                    <span>Section Image URL</span>
                    <span className="text-primary text-[9px] font-bold">Live Preview</span>
                  </label>
                  <input
                    type="text"
                    value={selectedSection.data?.imageUrl || ''}
                    onChange={(e) => handleUpdateSectionData('legacy-ops', { imageUrl: e.target.value })}
                    className="w-full px-3 py-2 bg-background border border-input rounded-xl text-xs outline-none focus:ring-1 focus:ring-primary text-foreground font-mono"
                    placeholder="https://images.unsplash.com/..."
                  />
                  {selectedSection.data?.imageUrl && (
                    <div className="mt-2 rounded-xl overflow-hidden border border-border h-28 bg-slate-900 relative">
                      <img
                        src={selectedSection.data.imageUrl}
                        alt="Legacy Ops Preview"
                        className="w-full h-full object-cover"
                        onError={(e: any) => {
                          e.target.style.display = 'none';
                        }}
                      />
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground text-[10px] uppercase">Impact Badge Text</label>
                  <input
                    type="text"
                    value={selectedSection.data?.impactBadge || ''}
                    onChange={(e) => handleUpdateSectionData('legacy-ops', { impactBadge: e.target.value })}
                    className="w-full px-3 py-2 bg-background border border-input rounded-xl text-xs outline-none focus:ring-1 focus:ring-primary text-foreground font-semibold text-red-500"
                  />
                </div>
              </div>
            )}

            {/* CLIENT LOGOS */}
            {selectedSection?.id === 'client-logos' && (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground text-[10px] uppercase">Section Title</label>
                  <input
                    type="text"
                    value={selectedSection.data?.title || ''}
                    onChange={(e) => handleUpdateSectionData('client-logos', { title: e.target.value })}
                    className="w-full px-3 py-2 bg-background border border-input rounded-xl text-xs outline-none focus:ring-1 focus:ring-primary text-foreground font-bold"
                  />
                </div>
              </div>
            )}

            {/* PRICING */}
            {selectedSection?.id === 'pricing' && (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground text-[10px] uppercase">Section Title</label>
                  <input
                    type="text"
                    value={selectedSection.data?.title || ''}
                    onChange={(e) => handleUpdateSectionData('pricing', { title: e.target.value })}
                    className="w-full px-3 py-2 bg-background border border-input rounded-xl text-xs outline-none focus:ring-1 focus:ring-primary text-foreground font-bold"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1.5">
                    <label className="font-bold text-muted-foreground text-[10px] uppercase">Starter Price</label>
                    <input
                      type="text"
                      value={selectedSection.data?.starterPrice || ''}
                      onChange={(e) => handleUpdateSectionData('pricing', { starterPrice: e.target.value })}
                      className="w-full px-3 py-2 bg-background border border-input rounded-xl text-xs outline-none focus:ring-1 focus:ring-primary text-foreground font-bold text-blue-600"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-muted-foreground text-[10px] uppercase">Pro Price</label>
                    <input
                      type="text"
                      value={selectedSection.data?.proPrice || ''}
                      onChange={(e) => handleUpdateSectionData('pricing', { proPrice: e.target.value })}
                      className="w-full px-3 py-2 bg-background border border-input rounded-xl text-xs outline-none focus:ring-1 focus:ring-primary text-foreground font-bold text-blue-600"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* GENERIC FIELDS FOR OTHER SECTIONS */}
            {selectedSection?.id !== 'hero' && selectedSection?.id !== 'legacy-ops' && selectedSection?.id !== 'client-logos' && selectedSection?.id !== 'pricing' && (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground text-[10px] uppercase">Section Title</label>
                  <input
                    type="text"
                    value={selectedSection?.data?.title || selectedSection?.data?.companyName || ''}
                    onChange={(e) => handleUpdateSectionData(selectedSection.id, { title: e.target.value })}
                    className="w-full px-3 py-2 bg-background border border-input rounded-xl text-xs outline-none focus:ring-1 focus:ring-primary text-foreground font-bold"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground text-[10px] uppercase">Subtitle / Description</label>
                  <textarea
                    rows={3}
                    value={selectedSection?.data?.subtitle || selectedSection?.data?.tagline || ''}
                    onChange={(e) => handleUpdateSectionData(selectedSection.id, { subtitle: e.target.value })}
                    className="w-full px-3 py-2 bg-background border border-input rounded-xl text-xs outline-none focus:ring-1 focus:ring-primary text-foreground"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

      </div>

      {/* VALIDATION & SAFE PUBLISHING MODAL */}
      {showValidationModal && validationReport && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95">
            
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-5 w-5 text-primary" />
                <h3 className="font-bold text-sm text-foreground">Layout & Media Validation Summary</h3>
              </div>
              <button onClick={() => setShowValidationModal(false)} className="text-muted-foreground hover:text-foreground">
                ✕
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className={`p-3 rounded-xl border flex items-center gap-2 ${
                validationReport.summary.errorCount > 0 ? 'bg-red-500/10 border-red-500/30 text-red-500' : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-500'
              }`}>
                {validationReport.summary.errorCount > 0 ? <XCircle className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
                <span className="font-bold">{validationReport.summary.errorCount} Blocking Errors</span>
              </div>

              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-500 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4" />
                <span className="font-bold">{validationReport.summary.warningCount} Layout Warnings</span>
              </div>
            </div>

            {/* Items List */}
            <div className="max-h-60 overflow-y-auto space-y-2 text-xs">
              {validationReport.items.length === 0 ? (
                <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 rounded-xl text-center font-medium">
                  All validation checks passed! Zero layout errors or warnings detected.
                </div>
              ) : (
                validationReport.items.map((item) => (
                  <div
                    key={item.id}
                    className={`p-3 rounded-xl border space-y-1 text-left ${
                      item.type === 'error'
                        ? 'bg-red-500/5 border-red-500/20 text-red-600'
                        : 'bg-amber-500/5 border-amber-500/20 text-amber-600'
                    }`}
                  >
                    <div className="flex items-center justify-between font-bold text-[11px]">
                      <span>[{item.category}] {item.component}</span>
                      <span className="uppercase text-[9px] px-1.5 py-0.5 rounded bg-background border">{item.type}</span>
                    </div>
                    <p className="text-[11px] leading-relaxed">{item.message}</p>
                  </div>
                ))
              )}
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-border pt-4">
              <button
                onClick={() => setShowValidationModal(false)}
                className="px-4 py-2 border border-border rounded-xl text-xs font-semibold hover:bg-secondary transition-all cursor-pointer"
              >
                Close & Fix
              </button>

              <button
                onClick={handlePublishLive}
                disabled={!validationReport.summary.canPublish || isPublishing}
                className="flex items-center gap-1.5 px-4 py-2 bg-primary hover:bg-primary/95 text-primary-foreground rounded-xl text-xs font-bold shadow-md shadow-primary/20 transition-all cursor-pointer disabled:opacity-40"
              >
                <Rocket className="h-3.5 w-3.5" />
                <span>Confirm & Publish Live</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
