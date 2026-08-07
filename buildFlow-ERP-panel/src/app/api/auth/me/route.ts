import { NextResponse } from 'next/server';
import { API_BASE_URL as BACKEND_URL } from '@/config/api';
import { backendAuthHeaders, readServerSessionContext } from '@/lib/server-auth';

const SESSION_COOKIE_MAX_AGE = 60 * 60 * 24 * 7;

function normalizePermissions(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((item): item is string => typeof item === 'string');
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : [];
    } catch {
      return [];
    }
  }
  return [];
}

export async function GET(request: Request) {
  const { accessToken } = await readServerSessionContext(request);

  if (!accessToken) {
    return NextResponse.json(
      { success: false, error: { code: 'UNAUTHENTICATED', message: 'Missing access token' } },
      { status: 401 },
    );
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    const response = await fetch(`${BACKEND_URL}/auth/me`, {
      headers: await backendAuthHeaders(request, { 'Content-Type': 'application/json' }),
      cache: 'no-store',
      signal: controller.signal,
    });

    const payload = await response.json().catch(() => null);
    const nextResponse = NextResponse.json(
      payload || { success: false, error: { code: 'BACKEND_ERROR', message: 'Invalid session response' } },
      { status: response.status },
    );

    const session = payload?.data;
    const memberships = Array.isArray(session?.memberships) ? session.memberships : [];
    const activeMembership = memberships.find((membership: any) => membership.status === 'active' && membership.tenant);
    if (response.ok && session && activeMembership) {
      const options = {
        httpOnly: true,
        sameSite: 'lax' as const,
        secure: process.env.NODE_ENV === 'production',
        path: '/',
        maxAge: SESSION_COOKIE_MAX_AGE,
      };
      nextResponse.cookies.set('active_tenant_id', activeMembership.tenant.id, options);
      nextResponse.cookies.set('active_tenant_slug', activeMembership.tenant.slug, options);
      nextResponse.cookies.set('is_super_admin', String(Boolean(session.isSuperAdmin)), options);
      nextResponse.cookies.set('enabled_modules', JSON.stringify(activeMembership.tenant.enabledModules || []), options);
      nextResponse.cookies.set('role_permissions', JSON.stringify(normalizePermissions(activeMembership.role?.permissions)), options);
    }

    return nextResponse;
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: { code: 'BACKEND_UNAVAILABLE', message: error.message || 'Failed to load session' } },
      { status: 502 },
    );
  } finally {
    clearTimeout(timeout);
  }
}
