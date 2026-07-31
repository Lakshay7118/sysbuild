import { NextResponse } from 'next/server';

const ACCESS_COOKIE_MAX_AGE = 60 * 60 * 8;
const REFRESH_COOKIE_MAX_AGE = 60 * 60 * 24 * 7;

function setSessionCookies(response: NextResponse, session: any) {
  const activeTenantId = session.activeTenantId || session.activeTenant?.id || '';
  const activeTenantSlug = session.activeTenant?.slug || session.tenants?.[0]?.slug || '';
  const sameSite = 'lax' as const;
  const secure = process.env.NODE_ENV === 'production';

  response.cookies.set('access_token', session.accessToken, {
    httpOnly: true,
    sameSite,
    secure,
    path: '/',
    maxAge: ACCESS_COOKIE_MAX_AGE,
  });

  if (session.refreshToken) {
    response.cookies.set('refresh_token', session.refreshToken, {
      httpOnly: true,
      sameSite,
      secure,
      path: '/',
      maxAge: REFRESH_COOKIE_MAX_AGE,
    });
  }

  if (activeTenantId) {
    response.cookies.set('active_tenant_id', activeTenantId, {
      httpOnly: true,
      sameSite,
      secure,
      path: '/',
      maxAge: REFRESH_COOKIE_MAX_AGE,
    });
  }

  if (activeTenantSlug) {
    response.cookies.set('active_tenant_slug', activeTenantSlug, {
      httpOnly: true,
      sameSite,
      secure,
      path: '/',
      maxAge: REFRESH_COOKIE_MAX_AGE,
    });
  }

  response.cookies.set('is_super_admin', String(Boolean(session.user?.isSuperAdmin)), {
    httpOnly: true,
    sameSite,
    secure,
    path: '/',
    maxAge: REFRESH_COOKIE_MAX_AGE,
  });
}

export async function POST(request: Request) {
  try {
    const session = await request.json();
    if (!session?.accessToken) {
      return NextResponse.json(
        { success: false, error: { code: 'BAD_REQUEST', message: 'Access token is required' } },
        { status: 400 }
      );
    }

    const response = NextResponse.json({ success: true, data: session });
    setSessionCookies(response, session);
    return response;
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: err.message || 'Failed to set session' } },
      { status: 500 }
    );
  }
}
