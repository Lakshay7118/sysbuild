import { NextResponse } from 'next/server';
import { API_BASE_URL as BACKEND_URL } from '@/config/api';
import { resolveTenantContext } from '@/lib/server-tenant';
import { backendAuthHeaders } from '@/lib/server-auth';

export async function tenantHeaders(request: Request) {
  const tenantId = await resolveTenantContext(request);
  return {
    'Content-Type': 'application/json',
    'x-tenant-id': tenantId || '',
  };
}

export async function proxyJson(request: Request, path: string, init?: RequestInit) {
  const headers = await backendAuthHeaders(request, {
    'Content-Type': 'application/json',
    ...(init?.headers || {}),
  });

  const res = await fetch(`${BACKEND_URL}${path}`, {
    ...init,
    headers,
    cache: init?.method ? undefined : 'no-store',
  });

  const contentType = res.headers.get('content-type');
  if (contentType?.includes('application/json')) {
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  }

  const text = await res.text();
  return NextResponse.json(
    { success: res.ok, error: res.ok ? undefined : { code: 'BACKEND_ERROR', message: text } },
    { status: res.status }
  );
}

export function serverError(err: any, fallback: string) {
  return NextResponse.json(
    { success: false, error: { code: 'SERVER_ERROR', message: err.message || fallback } },
    { status: 500 }
  );
}
