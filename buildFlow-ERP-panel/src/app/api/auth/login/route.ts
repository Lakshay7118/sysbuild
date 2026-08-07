import { NextResponse } from 'next/server';
import { API_BASE_URL as BACKEND_URL } from '@/config/api';

const SESSION_COOKIE_MAX_AGE = 60 * 60 * 24 * 7;
const LOGIN_URL = `${BACKEND_URL}/auth/login`;

function isConnectionFailure(error: any) {
  return ['ECONNREFUSED', 'ECONNRESET', 'ETIMEDOUT', 'ENOTFOUND', 'EACCES'].includes(error?.code);
}

function backendUnavailableResponse(error: any) {
  return NextResponse.json(
    {
      success: false,
      error: {
        code: 'BACKEND_UNAVAILABLE',
        message: error?.message || 'ERP backend is unavailable.',
      },
    },
    { status: 502 }
  );
}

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

  const enabledModules = session.activeTenant?.enabledModules || session.tenants?.[0]?.enabledModules || [];
  response.cookies.set('enabled_modules', JSON.stringify(enabledModules), options);
  response.cookies.set('role_permissions', JSON.stringify(session.permissions || []), options);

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
    const res = await fetch(LOGIN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      cache: 'no-store',
    });

    let data: any;
    try {
      data = await res.json();
    } catch {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'INVALID_BACKEND_RESPONSE',
            message: 'ERP backend returned an invalid login response.',
          },
        },
        { status: 502 }
      );
    }

    const response = NextResponse.json(data, { status: res.status });

    if (res.ok && data?.success !== false && data?.data) {
      setContextCookies(response, data.data);
    }

    return response;
  } catch (err: any) {
    if (isConnectionFailure(err)) {
      return backendUnavailableResponse(err);
    }

    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: err.message || 'Login failed' } },
      { status: 500 }
    );
  }
}
