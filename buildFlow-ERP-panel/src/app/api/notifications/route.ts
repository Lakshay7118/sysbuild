import { NextResponse } from 'next/server';
import { API_BASE_URL as BACKEND_URL } from '@/config/api';
import { backendAuthHeaders } from '@/lib/server-auth';

export async function GET(request: Request) {
  try {
    const res = await fetch(`${BACKEND_URL}/notifications`, {
      headers: await backendAuthHeaders(request, {
        'Content-Type': 'application/json',
        'x-tenant-id': request.headers.get('x-tenant-id') || '',
      }),
      cache: 'no-store',
    });

    if (res.ok) {
      const data = await res.json();
      return NextResponse.json(data);
    }

    const text = await res.text();
    return NextResponse.json({ success: false, error: { code: 'BACKEND_ERROR', message: text || 'Failed to fetch notifications' } }, { status: res.status });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: { code: 'BACKEND_UNAVAILABLE', message: err.message || 'Backend unavailable' } }, { status: 502 });
  }
}

export async function POST(request: Request) {
  try {
    const res = await fetch(`${BACKEND_URL}/notifications/read-all`, {
      method: 'PATCH',
      headers: await backendAuthHeaders(request, {
        'Content-Type': 'application/json',
        'x-tenant-id': request.headers.get('x-tenant-id') || '',
      }),
    });

    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: err.message || 'Failed to update notifications' } },
      { status: 500 }
    );
  }
}
