import { cookies } from 'next/headers';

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

export async function readServerSessionContext(request: Request) {
  const cookieStore = await cookies();
  const bearer = request.headers.get('authorization');
  const accessToken = bearer?.startsWith('Bearer ')
    ? bearer.slice('Bearer '.length).trim()
    : cookieStore.get('access_token')?.value || cookieStore.get('buildflow_access_token')?.value || '';

  const tenantId =
    request.headers.get('x-tenant-id') ||
    request.headers.get('x-org-id') ||
    resolveRefererSlug(request) ||
    cookieStore.get('active_tenant_id')?.value ||
    cookieStore.get('active_tenant_slug')?.value ||
    '';

  return {
    accessToken,
    tenantId,
    isSuperAdmin: cookieStore.get('is_super_admin')?.value === 'true',
  };
}

export async function backendAuthHeaders(request: Request, init?: HeadersInit) {
  const headers = new Headers(init);
  const { accessToken, tenantId } = await readServerSessionContext(request);

  if (accessToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }

  if (tenantId) {
    if (!headers.get('x-tenant-id')) headers.set('x-tenant-id', tenantId);
    if (!headers.get('x-org-id')) headers.set('x-org-id', tenantId);
  }

  return headers;
}
