import { NextResponse } from 'next/server';
import { API_BASE_URL as BACKEND_URL } from '@/config/api';

<<<<<<< HEAD
const ACCESS_COOKIE_MAX_AGE = 60 * 60 * 8;
const REFRESH_COOKIE_MAX_AGE = 60 * 60 * 24 * 7;
const LOGIN_URL = `${BACKEND_URL}/auth/login`;

function isConnectionFailure(error: unknown) {
  return error instanceof TypeError && error.message.toLowerCase().includes('fetch failed');
}

function backendUnavailableResponse(error: unknown) {
  const devSuffix =
    process.env.NODE_ENV === 'production'
      ? ''
      : ` Please make sure the backend is running and reachable at ${LOGIN_URL}.`;

  return NextResponse.json(
    {
      success: false,
      error: {
        code: 'BACKEND_UNAVAILABLE',
        message: `Unable to reach the ERP backend.${devSuffix}`,
        details: process.env.NODE_ENV === 'production' ? undefined : error instanceof Error ? error.message : String(error),
      },
    },
    { status: 503 }
  );
=======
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
>>>>>>> 60e1b86899189939df099b04c11b39e0c4f75012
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
