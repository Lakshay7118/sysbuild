import { NextResponse } from 'next/server';
import { API_BASE_URL as BACKEND_URL } from '@/config/api';
import { backendAuthHeaders } from '@/lib/server-auth';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const companyId = searchParams.get('companyId') || 'default';
    const res = await fetch(`${BACKEND_URL}/finance/invoices`, {
      headers: await backendAuthHeaders(request, {
        'Content-Type': 'application/json',
        'x-tenant-id': request.headers.get('x-tenant-id') || companyId,
      }),
      cache: 'no-store',
    });

    if (res.ok) {
      const data = await res.json();
      return NextResponse.json(data);
    }

    const text = await res.text();
    return NextResponse.json({ success: false, error: { code: 'BACKEND_ERROR', message: text || 'Failed to fetch invoices' } }, { status: res.status });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: { code: 'BACKEND_UNAVAILABLE', message: err.message || 'Backend unavailable' } }, { status: 502 });
  }
}
