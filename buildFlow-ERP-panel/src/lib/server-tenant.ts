import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

const RESERVED_FIRST_PATH_SEGMENTS = new Set(['api', 'admin', 'login', 'free-trial', 'trial-expired']);

function resolveRefererSlug(request: Request) {
  const referer = request.headers.get('referer');
  if (!referer) return '';

  try {
    const slug = new URL(referer).pathname.split('/').filter(Boolean)[0] || '';
    return RESERVED_FIRST_PATH_SEGMENTS.has(slug) ? '' : slug;
  } catch {
    return '';
  }
}

export async function resolveTenantContext(request: Request) {
  const cookieStore = await cookies();
  const headerTenant = request.headers.get('x-tenant-id') || request.headers.get('x-org-id');
  const refererTenant = resolveRefererSlug(request);
  const cookieTenant =
    cookieStore.get('active_tenant_id')?.value ||
    cookieStore.get('active_tenant_slug')?.value;

  return headerTenant || refererTenant || cookieTenant;
}

export function tenantContextError(resource = 'resource') {
  return NextResponse.json(
    { success: false, error: { code: 'TENANT_REQUIRED', message: `Tenant context is required for ${resource}.` } },
    { status: 400 }
  );
}
