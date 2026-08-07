import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { API_BASE_URL as BACKEND_URL } from '@/config/api';

const SESSION_COOKIE_MAX_AGE = 60 * 60 * 24 * 7;

export async function POST() {
  try {
    const refreshToken = (await cookies()).get('refresh_token')?.value;
    if (!refreshToken) return NextResponse.json({ success: false, error: { code: 'UNAUTHENTICATED', message: 'Refresh token is missing' } }, { status: 401 });
    const backendResponse = await fetch(`${BACKEND_URL}/auth/refresh`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ refreshToken }), cache: 'no-store' });
    const payload = await backendResponse.json();
    const response = NextResponse.json(payload, { status: backendResponse.status });
    if (backendResponse.ok && payload?.data) {
      const session = payload.data;
      const options = { httpOnly: true, sameSite: 'lax' as const, secure: process.env.NODE_ENV === 'production', path: '/', maxAge: SESSION_COOKIE_MAX_AGE };
      if (session.activeTenantId) response.cookies.set('active_tenant_id', session.activeTenantId, options);
      if (session.activeTenant?.slug) response.cookies.set('active_tenant_slug', session.activeTenant.slug, options);
      response.cookies.set('is_super_admin', String(Boolean(session.user?.isSuperAdmin)), options);
      response.cookies.set('enabled_modules', JSON.stringify(session.activeTenant?.enabledModules || session.tenants?.[0]?.enabledModules || []), options);
      response.cookies.set('role_permissions', JSON.stringify(session.permissions || []), options);
      if (session.accessToken) response.cookies.set('access_token', session.accessToken, options);
      if (session.refreshToken) response.cookies.set('refresh_token', session.refreshToken, options);
    }
    return response;
  } catch (error: any) {
    return NextResponse.json({ success: false, error: { code: 'BACKEND_UNAVAILABLE', message: error.message || 'Backend unavailable' } }, { status: 502 });
  }
}
