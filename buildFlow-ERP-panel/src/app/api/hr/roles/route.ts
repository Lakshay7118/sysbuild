import { NextResponse } from 'next/server';
import { backendAuthHeaders } from '@/lib/server-auth';
import { HR_BACKEND_URL } from '../_backend';
import { isRouteNotFound, readProxyPayload, toProxyResponse } from './_proxy';

const BACKEND_URL = HR_BACKEND_URL;

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const queryString = searchParams.toString();
    const targetUrl = `${BACKEND_URL}/hr/roles${queryString ? `?${queryString}` : ''}`;
    const headers = await backendAuthHeaders(request, {
        'Content-Type': 'application/json',
      });
    const res = await fetch(targetUrl, {
      headers,
      cache: 'no-store',
    });
    const payload = await readProxyPayload(res);

    if (isRouteNotFound(payload) && searchParams.get('archived') !== 'true') {
      const fallback = await fetch(`${BACKEND_URL}/admin/roles`, {
        headers,
        cache: 'no-store',
      });
      const fallbackPayload = await readProxyPayload(fallback);
      return toProxyResponse(fallbackPayload);
    }

    if (isRouteNotFound(payload) && searchParams.get('archived') === 'true') {
      return NextResponse.json({ success: true, data: [] }, { status: 200 });
    }

    return toProxyResponse(payload);
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: err.message || 'Failed to fetch roles' } },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const targetUrl = `${BACKEND_URL}/hr/roles`;

    const headers = await backendAuthHeaders(request, {
      'Content-Type': 'application/json',
    });
    const res = await fetch(targetUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    });
    const payload = await readProxyPayload(res);

    if (isRouteNotFound(payload)) {
      const fallback = await fetch(`${BACKEND_URL}/admin/roles`, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
      });
      const fallbackPayload = await readProxyPayload(fallback);
      return toProxyResponse(fallbackPayload);
    }

    return toProxyResponse(payload);
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: err.message || 'Failed to create role' } },
      { status: 500 }
    );
  }
}
