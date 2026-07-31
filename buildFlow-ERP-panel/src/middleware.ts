import { NextRequest, NextResponse } from 'next/server';

const PUBLIC_PATHS = ['/login', '/free-trial', '/trial-expired'];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const accessToken = request.cookies.get('access_token')?.value;
  const activeTenantId = request.cookies.get('active_tenant_id')?.value;
  const activeTenantSlug = request.cookies.get('active_tenant_slug')?.value;
  const isSuperAdmin = request.cookies.get('is_super_admin')?.value === 'true';

  if (pathname.startsWith('/api/')) {
    const headers = new Headers(request.headers);
    if (accessToken && !headers.has('Authorization')) {
      headers.set('Authorization', `Bearer ${accessToken}`);
    }
    if (activeTenantId && !headers.has('x-tenant-id')) {
      headers.set('x-tenant-id', activeTenantId);
      headers.set('x-org-id', activeTenantId);
    }
    return NextResponse.next({ request: { headers } });
  }

  const isPublic = PUBLIC_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));

  if (!accessToken && !isPublic) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = '/login';
    loginUrl.searchParams.set('next', pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (accessToken && pathname === '/') {
    const url = request.nextUrl.clone();
    url.pathname = isSuperAdmin ? '/admin' : `/${activeTenantSlug || ''}`;
    url.search = '';
    return NextResponse.redirect(url);
  }

  if (accessToken && pathname.startsWith('/admin') && !isSuperAdmin) {
    const url = request.nextUrl.clone();
    url.pathname = `/${activeTenantSlug || ''}`;
    url.search = '';
    return NextResponse.redirect(url);
  }

  if (accessToken && pathname === '/login') {
    const url = request.nextUrl.clone();
    url.pathname = isSuperAdmin ? '/admin' : `/${activeTenantSlug || 'dashboard'}`;
    url.search = '';
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|webp|svg|ico|css|js|woff|woff2)$).*)'],
};
