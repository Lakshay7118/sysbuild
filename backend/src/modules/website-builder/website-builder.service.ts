import { prisma } from '../../shared/database/prisma';

export const DEFAULT_HOME_CMS_DATA = {
  version: 1,
  pageTitle: "BuildFlow ERP – Enterprise Construction Management",
  sections: [
    {
      id: "hero",
      name: "Hero Banner & Dashboard Showcase",
      enabled: true,
      data: {
        badgeText: "Sydney Head Office Active Database",
        headline: "Build Smarter. Deliver Faster.",
        subtext: "A high-fidelity corporate ERP platform engineered for general builders and infrastructure contractors. Lock baseline BOQs, verify geofenced GPS check-ins, and approve double-signature procurement workflows.",
        primaryButtonText: "Book Live Demo",
        primaryButtonLink: "#demo",
        secondaryButtonText: "14-Day Free Trial",
        secondaryButtonLink: "/trial",
        videoUrl: "/homepage1.mp4",
        videoOverlayOpacity: 0.85,
        dashboardAppUrl: "app.buildflow.erp/dashboard/sydney-harbour-tower",
        widgetProjectName: "Sydney Harbour Tower",
        widgetBaselineValue: "$18.5M",
        widgetCommittedPos: "$7.82M",
        widgetSafetyAlert: "Rain & Wind gust 48km/h. Tower Crane operations suspended temporarily as per safety protocol."
      }
    },
    {
      id: "client-logos",
      name: "Integrated By (Client Logos)",
      enabled: true,
      data: {
        title: "INTEGRATED BY LEADING DEVELOPERS & GENERAL CONTRACTORS",
        logos: [
          { name: "APEX INFINITY" },
          { name: "SYNERGY BUILDERS" },
          { name: "HARBOURFRONT LTD" },
          { name: "METRO RAIL CO" }
        ]
      }
    },
    {
      id: "stats",
      name: "Platform Metrics & Stats Bar",
      enabled: true,
      data: {
        items: [
          { label: "Active Projects Managed", value: "1,480+", description: "Contract Value" },
          { label: "Total Procurement Tracked", value: "$1.2B+", description: "GPS Geofenced Compliance" },
          { label: "Geolocated Crews Active", value: "24,500+", description: "Cost Overrun Reduction" },
          { label: "Concrete Pours Verified", value: "180K+", description: "Double-Signature Velocity" }
        ]
      }
    },
    {
      id: "legacy-ops",
      name: "Legacy Operations (Problem vs Solution)",
      enabled: true,
      data: {
        headline: "LEGACY OPERATIONS",
        subtext: "Manual logs, unverified Excel inputs, and unstructured group chats create administrative drag and project cost overruns.",
        imageUrl: "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=1200&q=80",
        impactBadge: "TYPICAL IMPACT: 8-12% BUDGET VARIANCE",
        bullet1Title: "Excel Estimates",
        bullet1Desc: "Formula copy-paste bugs leading to 15% concrete overruns.",
        bullet2Title: "WhatsApp Diaries",
        bullet2Desc: "Critical structural pour logs and crane status warnings buried in chat threads.",
        bullet3Title: "Lost Paper Tickets",
        bullet3Desc: "Subcontractor site delivery dockets signed on crumpled pads with no signatures audit.",
        bullet4Title: "Manual Roster Logs",
        bullet4Desc: "Hand-written labor registers lead to wage payment errors and billing disputes."
      }
    },
    {
      id: "features",
      name: "Key System Features",
      enabled: true,
      data: {
        title: "Engineered For Civil Builders & General Contractors",
        subtitle: "Eliminate spreadsheet chaos with strict, role-governed ERP modules built directly for construction site execution.",
        items: [
          {
            title: "Context-Isolated Multitenancy",
            description: "Strict DB-level query filtering ensures complete company data isolation with zero risk of cross-tenant data leaks.",
            iconName: "Shield"
          },
          {
            title: "Double-Signature Procurement",
            description: "Purchases must be cross-verified by PM budget constraints and Finance cash flow thresholds before PO release.",
            iconName: "Lock"
          },
          {
            title: "Geofenced GPS Check-Ins",
            description: "Site labor attendance automatically verifies against mobile GPS boundaries before logging daily site logs.",
            iconName: "Compass"
          },
          {
            title: "Baseline BOQ Quantity Locks",
            description: "Prevent unauthorized scope creep by locking BOQ items with mandatory variance approvals for additional orders.",
            iconName: "FileSpreadsheet"
          }
        ]
      }
    },
    {
      id: "impact-stats",
      name: "High-Level Platform Availability Stats",
      enabled: true,
      data: {
        stat1Val: "500+",
        stat1Label: "Construction Companies",
        stat2Val: "10M+",
        stat2Label: "Project Tasks Managed",
        stat3Val: "100K+",
        stat3Label: "Documents Processed",
        stat4Val: "99.9%",
        stat4Label: "Platform Availability"
      }
    },
    {
      id: "case-studies",
      name: "Proven Project ROI Case Studies",
      enabled: true,
      data: {
        title: "Proven Project ROI Case Studies",
        subtitle: "See how major builders digitized coordination, reduced materials waste, and optimized billing using BuildFlow.",
        case1Category: "COMMERCIAL DEVELOPMENT",
        case1Title: "Sydney Harbour Tower - Phase II",
        case1Quote: "Sarah Jenkins (Director) reported that shifting from paper progress logging to BuildFlow's geofenced roster system cut administrative overhead by 70%.",
        case1Duration: "18 Months",
        case1Variance: "< 1.2%",
        case1Savings: "$145,000",
        case2Category: "CIVIL INFRASTRUCTURE",
        case2Title: "Western Highway Widening Project",
        case2Quote: "Synergy Builders logged 24,000 concrete pours and verified subcontractor GPS attendance parameters, securing accurate wage payouts.",
        case2Duration: "24 Months",
        case2Savings: "8.4% Steel",
        case2Roi: "312%"
      }
    },
    {
      id: "modules",
      name: "Command Center Modules",
      enabled: true,
      data: {
        title: "11 Enterprise Command Center Modules",
        subtitle: "Integrated modules managing the complete project lifecycle from tender to final audit handover.",
        activeTab: "boq"
      }
    },
    {
      id: "lifecycle",
      name: "Construction Lifecycle Workflow",
      enabled: true,
      data: {
        title: "End-to-End Construction Lifecycle Management",
        subtitle: "Seamless handover between site engineering teams, procurement officers, and corporate finance directors."
      }
    },
    {
      id: "ai-copilot",
      name: "AI Coprocessor & Risk Detection",
      enabled: true,
      data: {
        title: "AI Site Coprocessor & Weather Anomaly Intelligence",
        subtitle: "Analyze live site DPR logs, wind speed alerts, crane suspensions, and budget overrun warnings in real-time."
      }
    },
    {
      id: "pricing",
      name: "Transparent Pricing Plans",
      enabled: true,
      data: {
        title: "Predictable ERP Plans Built For Scale",
        subtitle: "Simple tier pricing with zero hidden fees. Upgrade or expand user limits anytime.",
        freeTitle: "Free",
        freeSub: "Perfect for exploring BuildFlow before choosing a subscription.",
        starterPrice: "₹9,999",
        starterSub: "Perfect for small contractors and startups.",
        proPrice: "₹24,999",
        proSub: "Our signature tier for mid-size building firms.",
        enterprisePrice: "Custom",
        enterpriseSub: "For large construction companies and organizations."
      }
    },
    {
      id: "faq",
      name: "Frequently Asked Questions",
      enabled: true,
      data: {
        title: "Frequently Asked Questions",
        items: [
          {
            question: "How does Tenant Isolation guarantee data safety?",
            answer: "BuildFlow filters all database fetches at the query layer using a context-injected company ID. Core middleware enforces strict scope isolation to ensure company A can never read or write records belonging to company B."
          },
          {
            question: "Can we import our existing BOQ worksheets from Excel?",
            answer: "Yes. BuildFlow provides a standard Excel/CSV template download. Once populated, you can import thousands of BOQ line items with description, quantity, and unit rates directly into your project in one click."
          },
          {
            question: "How do double-signature procurement approvals prevent leakage?",
            answer: "Any purchase requisition generated on-site must route through a PM (who checks budget limits against the locked BOQ) and a Finance Officer (who checks overall cash flows)."
          },
          {
            question: "Does BuildFlow require a native mobile app download?",
            answer: "No. BuildFlow is built as a highly responsive web application. Site engineers, store managers, and safety wardens can access all core features directly from any mobile browser."
          }
        ]
      }
    },
    {
      id: "footer",
      name: "Footer & Copyright",
      enabled: true,
      data: {
        companyName: "BuildFlow ERP",
        tagline: "High-Fidelity Corporate ERP Platform for General Builders.",
        copyrightText: "© 2026 BuildFlow ERP Suite Inc. All Rights Reserved."
      }
    }
  ]
};

export interface ValidationItem {
  id: string;
  type: 'error' | 'warning' | 'info';
  category: 'Image' | 'Video' | 'Button' | 'Typography' | 'Layout' | 'Contrast';
  message: string;
  component: string;
}

export class WebsiteBuilderService {
  /**
   * Get draft page configuration (or initialize default)
   */
  async getDraftPage(slug: string = 'home') {
    try {
      let page = await (prisma as any).websitePage.findUnique({
        where: { slug },
      });

      if (!page) {
        page = await (prisma as any).websitePage.create({
          data: {
            slug,
            title: 'Home Page',
            draftData: DEFAULT_HOME_CMS_DATA,
            status: 'DRAFT',
          },
        });
      }

      return page;
    } catch (err) {
      console.warn('WebsiteBuilderService getDraftPage fallback:', err);
      return {
        id: 'default-home',
        slug: slug || 'home',
        title: 'Home Page',
        draftData: DEFAULT_HOME_CMS_DATA,
        status: 'DRAFT',
        createdAt: new Date(),
        updatedAt: new Date(),
      };
    }
  }

  /**
   * Auto-save or manual save page draft
   */
  async saveDraftPage(slug: string = 'home', draftData: any, title?: string) {
    try {
      const existing = await (prisma as any).websitePage.findUnique({ where: { slug } });

      if (!existing) {
        return await (prisma as any).websitePage.create({
          data: {
            slug,
            title: title || 'Home Page',
            draftData,
            status: 'DRAFT',
          },
        });
      }

      return await (prisma as any).websitePage.update({
        where: { slug },
        data: {
          draftData,
          title: title || existing.title,
          status: 'DRAFT',
        },
      });
    } catch (err) {
      console.warn('WebsiteBuilderService saveDraftPage fallback:', err);
      return {
        id: 'default-home',
        slug: slug || 'home',
        title: title || 'Home Page',
        draftData,
        status: 'DRAFT',
        updatedAt: new Date(),
      };
    }
  }

  /**
   * Perform comprehensive layout & media validation on draft content
   */
  async validateDraftPage(draftData: any) {
    const items: ValidationItem[] = [];
    const sections = draftData?.sections || [];

    sections.forEach((sec: any) => {
      if (!sec.enabled) return;

      // 1. HERO SECTION VALIDATION
      if (sec.id === 'hero') {
        const d = sec.data || {};
        if (!d.headline || !d.headline.trim()) {
          items.push({
            id: 'hero-headline-empty',
            type: 'error',
            category: 'Layout',
            message: 'Hero headline is empty. A prominent title is required.',
            component: 'Hero Banner'
          });
        } else if (d.headline.length > 120) {
          items.push({
            id: 'hero-headline-len',
            type: 'warning',
            category: 'Typography',
            message: 'Hero headline exceeds 120 characters and may overflow on mobile screens.',
            component: 'Hero Banner'
          });
        }

        if (!d.subtext || !d.subtext.trim()) {
          items.push({
            id: 'hero-subtext-empty',
            type: 'warning',
            category: 'Layout',
            message: 'Hero subtext is empty.',
            component: 'Hero Banner'
          });
        }

        if (!d.primaryButtonText || !d.primaryButtonText.trim()) {
          items.push({
            id: 'hero-btn-empty',
            type: 'error',
            category: 'Button',
            message: 'Primary action button text is missing.',
            component: 'Hero Banner'
          });
        }

        if (d.primaryButtonLink && !d.primaryButtonLink.startsWith('#') && !d.primaryButtonLink.startsWith('/') && !d.primaryButtonLink.startsWith('http')) {
          items.push({
            id: 'hero-btn-url',
            type: 'error',
            category: 'Button',
            message: 'Primary button URL is invalid. Must start with #, /, or http(s)://',
            component: 'Hero Banner'
          });
        }

        if (d.videoUrl) {
          if (!d.videoUrl.endsWith('.mp4') && !d.videoUrl.endsWith('.webm') && !d.videoUrl.includes('youtube') && !d.videoUrl.includes('vimeo')) {
            items.push({
              id: 'hero-video-format',
              type: 'warning',
              category: 'Video',
              message: 'Video URL format should be .mp4, .webm, or YouTube/Vimeo embed for optimal playback.',
              component: 'Hero Banner'
            });
          }
        }
      }

      // 2. FEATURES VALIDATION
      if (sec.id === 'features') {
        const itemsList = sec.data?.items || [];
        if (itemsList.length === 0) {
          items.push({
            id: 'features-empty',
            type: 'warning',
            category: 'Layout',
            message: 'Features section has zero items. Visitors will see an empty feature list.',
            component: 'Key System Features'
          });
        }

        itemsList.forEach((item: any, idx: number) => {
          if (!item.title || !item.title.trim()) {
            items.push({
              id: `feature-${idx}-title`,
              type: 'error',
              category: 'Layout',
              message: `Feature card #${idx + 1} has an empty title.`,
              component: 'Key System Features'
            });
          }
          if (item.image && item.imageWidth && item.imageWidth < 400) {
            items.push({
              id: `feature-${idx}-img-res`,
              type: 'warning',
              category: 'Image',
              message: `Image resolution for feature card "${item.title || idx + 1}" is under recommended minimum (400px).`,
              component: 'Key System Features'
            });
          }
        });
      }

      // 3. COLOR CONTRAST VALIDATION
      if (sec.data?.textColor && sec.data?.bgColor) {
        if (sec.data.textColor.toLowerCase() === sec.data.bgColor.toLowerCase()) {
          items.push({
            id: `${sec.id}-contrast`,
            type: 'error',
            category: 'Contrast',
            message: `Text color (${sec.data.textColor}) matches background color (${sec.data.bgColor}). Content will be unreadable.`,
            component: sec.name || sec.id
          });
        }
      }
    });

    const errorCount = items.filter(i => i.type === 'error').length;
    const warningCount = items.filter(i => i.type === 'warning').length;

    return {
      isValid: errorCount === 0,
      summary: {
        errorCount,
        warningCount,
        totalChecks: sections.length * 4,
        canPublish: errorCount === 0,
      },
      items,
    };
  }

  /**
   * Publish draft to live website
   */
  async publishPage(slug: string = 'home') {
    const page = await this.getDraftPage(slug);
    const draftData = page.draftData;

    // Run validation checks
    const validation = await this.validateDraftPage(draftData);
    if (!validation.isValid) {
      throw new Error(`Publishing blocked due to ${validation.summary.errorCount} validation error(s). Please resolve all errors in the properties panel.`);
    }

    const updated = await (prisma as any).websitePage.update({
      where: { slug },
      data: {
        publishedData: draftData,
        status: 'PUBLISHED',
        publishedAt: new Date(),
      },
    });

    return {
      success: true,
      publishedAt: updated.publishedAt,
      page: updated,
    };
  }

  /**
   * Get public page published content for public visitors
   */
  async getPublicPage(slug: string = 'home') {
    try {
      const page = await (prisma as any).websitePage.findUnique({
        where: { slug },
      });

      if (page && page.publishedData) {
        return page.publishedData;
      }

      return DEFAULT_HOME_CMS_DATA;
    } catch (err) {
      console.warn('WebsiteBuilderService getPublicPage fallback:', err);
      return DEFAULT_HOME_CMS_DATA;
    }
  }
}
