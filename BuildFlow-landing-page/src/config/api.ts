/**
 * BuildFlow Landing Page - API & Service Base URLs Configuration
 *
 * In production, replace the default fallback values by setting environment variables in `.env` / `.env.local`
 */

// Root Backend URL (Live backend link goes to NEXT_PUBLIC_BACKEND_URL)
export const BACKEND_BASE_URL =
  process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4000';

// Backend API v1 Base URL (Live API link goes to NEXT_PUBLIC_API_URL)
export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || `${BACKEND_BASE_URL.replace(/\/$/, '')}/api/v1`;

// ERP Panel Application Base URL (Live ERP link goes to NEXT_PUBLIC_ERP_URL)
export const ERP_BASE_URL =
  process.env.NEXT_PUBLIC_ERP_URL || 'http://localhost:3001';

/**
 * Helper function to construct full ERP panel redirect URLs
 */
export function getErpRedirectUrl(path: string = ''): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const baseUrl = ERP_BASE_URL.replace(/\/$/, '');
  return `${baseUrl}${cleanPath}`;
}
