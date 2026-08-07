/**
 * BuildFlow ERP Panel - API & Service Base URLs Configuration
 *
 * In production, replace the default fallback values by setting environment variables in `.env` / `.env.local`
 */

// Root Backend URL (Live backend link goes to NEXT_PUBLIC_BACKEND_URL)
export const BACKEND_BASE_URL =
  (typeof window === 'undefined' ? process.env.BACKEND_INTERNAL_URL : undefined) ||
  process.env.NEXT_PUBLIC_BACKEND_URL ||
  'http://localhost:5001';

// Backend API v1 Base URL (Live API link goes to NEXT_PUBLIC_API_URL)
export const API_BASE_URL =
  (typeof window === 'undefined' ? process.env.BACKEND_INTERNAL_API_URL : undefined) ||
  process.env.NEXT_PUBLIC_API_URL ||
  `${BACKEND_BASE_URL.replace(/\/$/, '')}/api/v1`;

// Landing Page Website Base URL (Live landing page link goes to NEXT_PUBLIC_LANDING_URL)
export const LANDING_PAGE_URL =
  process.env.NEXT_PUBLIC_LANDING_URL || 'http://localhost:3000';

// ERP Panel Application Base URL (Live ERP link goes to NEXT_PUBLIC_ERP_URL)
export const ERP_BASE_URL =
  process.env.NEXT_PUBLIC_ERP_URL || 'http://localhost:3001';
