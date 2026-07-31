import { NextResponse } from 'next/server';
import { API_BASE_URL as BACKEND_URL } from '@/config/api';

const DEFAULT_TENANT_ID = 'cms069w7q000lm0xcl3io4cgg';

export function tenantHeaders(request: Request) {
  return {
    'Content-Type': 'application/json',
    Authorization: request.headers.get('Authorization') || '',
    'x-tenant-id': request.headers.get('x-tenant-id') || DEFAULT_TENANT_ID,
  };
}

export async function proxyJson(request: Request, path: string, init?: RequestInit) {
  const res = await fetch(`${BACKEND_URL}${path}`, {
    ...init,
    headers: tenantHeaders(request),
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
