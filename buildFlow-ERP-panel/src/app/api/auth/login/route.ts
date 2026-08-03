import { NextResponse } from 'next/server';
import { API_BASE_URL as BACKEND_URL } from '@/config/api';

const SESSION_COOKIE_MAX_AGE = 60 * 60 * 24 * 7;

function setContextCookies(response: NextResponse, session: any) {
  const activeTenantId = session.activeTenantId || session.activeTenant?.id || '';
  const activeTenantSlug = session.activeTenant?.slug || session.tenants?.[0]?.slug || '';
  const sameSite = 'lax' as const;
  const secure = process.env.NODE_ENV === 'production';
  const options = { httpOnly: true, sameSite, secure, path: '/', maxAge: SESSION_COOKIE_MAX_AGE };

  if (activeTenantId) {
    response.cookies.set('active_tenant_id', activeTenantId, options);
  }

  if (activeTenantSlug) {
    response.cookies.set('active_tenant_slug', activeTenantSlug, options);
  }

  response.cookies.set('is_super_admin', String(Boolean(session.user?.isSuperAdmin)), options);

  if (session.accessToken) {
    response.cookies.set('access_token', session.accessToken, options);
  }

  if (session.refreshToken) {
    response.cookies.set('refresh_token', session.refreshToken, options);
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const res = await fetch(`${BACKEND_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      cache: 'no-store',
    });

    const data = await res.json();
    const response = NextResponse.json(data, { status: res.status });

    if (res.ok && data?.success !== false && data?.data) {
      setContextCookies(response, data.data);
    }

    return response;
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: err.message || 'Login failed' } },
      { status: 500 }
    );
  }
}
