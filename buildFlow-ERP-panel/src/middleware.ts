import { NextRequest, NextResponse } from 'next/server';
import { hasModuleAccess, hasRolePermissionForModule, normalizeModuleSlug } from './lib/module-access';

const PUBLIC_PATHS = new Set(['/', '/login', '/free-trial', '/trial-expired']);
const RESERVED_FIRST_PATH_SEGMENTS = new Set(['api', 'admin', 'login', 'free-trial', 'trial-expired']);

function readJsonCookie<T>(request: NextRequest, name: string, fallback: T): T {
  const value = request.cookies.get(name)?.value;
  if (!value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function redirectToTenantDashboard(request: NextRequest, slug: string) {
  const url = request.nextUrl.clone();
  url.pathname = `/${slug}/dashboard/overview`;
  url.search = '';
  return NextResponse.redirect(url);
}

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

  if (isTenantWorkspace && hasSession) {
    const pathParts = pathname.split('/').filter(Boolean);
    const tenantSlug = pathParts[0];
    const requestedModule = pathParts[1] || 'dashboard';
    const normalizedModule = normalizeModuleSlug(requestedModule);
    const enabledModules = readJsonCookie<string[]>(request, 'enabled_modules', []);
    const rolePermissions = readJsonCookie<string[]>(request, 'role_permissions', []);
    const isSuperAdmin = request.cookies.get('is_super_admin')?.value === 'true';

    if (
      normalizedModule &&
      !isSuperAdmin &&
      (
        (enabledModules.length > 0 && !hasModuleAccess(enabledModules, normalizedModule)) ||
        (rolePermissions.length > 0 && !hasRolePermissionForModule(rolePermissions, normalizedModule))
      )
    ) {
      return redirectToTenantDashboard(request, tenantSlug);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|webp|svg|ico|css|js|woff|woff2)$).*)'],
};
