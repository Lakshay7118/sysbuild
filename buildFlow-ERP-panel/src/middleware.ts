import { NextRequest, NextResponse } from 'next/server';

const PUBLIC_PATHS = new Set(['/', '/login', '/free-trial', '/trial-expired']);
const RESERVED_FIRST_PATH_SEGMENTS = new Set(['api', 'admin', 'login', 'free-trial', 'trial-expired']);

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith('/api/')) {
    return NextResponse.next();
  }

  if (PUBLIC_PATHS.has(pathname)) {
    return NextResponse.next();
  }

  const hasSession = Boolean(request.cookies.get('access_token')?.value);
  const firstSegment = pathname.split('/').filter(Boolean)[0] || '';
  const isTenantWorkspace = Boolean(firstSegment) && !RESERVED_FIRST_PATH_SEGMENTS.has(firstSegment);
  const isAdminWorkspace = pathname.startsWith('/admin');

  if ((isTenantWorkspace || isAdminWorkspace) && !hasSession) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = '/login';
    loginUrl.searchParams.set('next', pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (isAdminWorkspace && request.cookies.get('is_super_admin')?.value !== 'true') {
    const homeUrl = request.nextUrl.clone();
    const tenantSlug = request.cookies.get('active_tenant_slug')?.value || request.cookies.get('active_tenant_id')?.value;
    homeUrl.pathname = tenantSlug ? `/${tenantSlug}` : '/login';
    homeUrl.search = '';
    return NextResponse.redirect(homeUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|webp|svg|ico|css|js|woff|woff2)$).*)'],
};
