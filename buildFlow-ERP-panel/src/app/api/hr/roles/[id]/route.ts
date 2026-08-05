import { NextRequest, NextResponse } from 'next/server';
import { backendAuthHeaders } from '@/lib/server-auth';
import { HR_BACKEND_URL } from '../../_backend';
import { isRouteNotFound, readProxyPayload, toProxyResponse } from '../_proxy';

const BACKEND_URL = HR_BACKEND_URL;

type RouteParams = { params: Promise<{ id: string }> };

async function proxyRole(request: NextRequest, id: string) {
  const body = request.method === 'PATCH' ? await request.text() : undefined;
  const headers = await backendAuthHeaders(request, {
    'Content-Type': request.headers.get('Content-Type') || 'application/json',
  });
  const response = await fetch(`${BACKEND_URL}/hr/roles/${id}`, {
    method: request.method,
    headers,
    body,
    cache: 'no-store',
  });
  const payload = await readProxyPayload(response);

  if (request.method === 'PATCH' && isRouteNotFound(payload)) {
    const fallback = await fetch(`${BACKEND_URL}/admin/roles/${id}`, {
      method: 'PATCH',
      headers,
      body,
      cache: 'no-store',
    });
    const fallbackPayload = await readProxyPayload(fallback);
    return toProxyResponse(fallbackPayload);
  }

  return toProxyResponse(payload);
}

export async function PATCH(request: NextRequest, props: RouteParams) {
  const params = await props.params;
  return proxyRole(request, params.id);
}

export async function DELETE(request: NextRequest, props: RouteParams) {
  const params = await props.params;
  return proxyRole(request, params.id);
}
