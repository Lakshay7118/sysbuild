const RESERVED_FIRST_PATH_SEGMENTS = new Set(['api', 'admin', 'login', 'free-trial', 'trial-expired']);

function getCurrentPathTenant() {
  if (typeof window === 'undefined') return '';

  const slug = window.location.pathname.split('/').filter(Boolean)[0] || '';
  return RESERVED_FIRST_PATH_SEGMENTS.has(slug) ? '' : slug;
}

export async function authFetch(input: RequestInfo | URL, init: RequestInit = {}) {
  const headers = new Headers(init.headers);

  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json');
  }

  if (typeof window !== 'undefined' && !headers.has('x-tenant-id')) {
    const tenantId =
      getCurrentPathTenant() ||
      localStorage.getItem('active_tenant_slug') ||
      localStorage.getItem('active_tenant_id');

    if (tenantId) {
      headers.set('x-tenant-id', tenantId);
      headers.set('x-org-id', tenantId);
    }
  }

  const response = await fetch(input, {
    ...init,
    headers,
    credentials: init.credentials || 'include',
  });

  if (response.status !== 401 || String(input).includes('/api/auth/refresh')) return response;
  const refreshResponse = await fetch('/api/auth/refresh', { method: 'POST', credentials: 'include' });
  if (!refreshResponse.ok) return response;
  return fetch(input, { ...init, headers, credentials: init.credentials || 'include' });
}
