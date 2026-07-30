import { NextResponse } from 'next/server';

const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

function getCleanHeaders(request: Request) {
  const tenantId = request.headers.get('x-tenant-id') || request.headers.get('x-org-id') || 'cms069w7q000lm0xcl3io4cgg';
  const rawAuth = request.headers.get('Authorization') || '';
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'x-tenant-id': tenantId,
  };
  if (rawAuth && !rawAuth.includes('undefined') && !rawAuth.includes('null')) {
    headers['Authorization'] = rawAuth;
  }
  return headers;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const queryString = searchParams.toString();
    const targetUrl = `${BACKEND_URL}/resources/assets${queryString ? `?${queryString}` : ''}`;

    const res = await fetch(targetUrl, {
      headers: getCleanHeaders(request),
      cache: 'no-store',
    });

    const contentType = res.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      const data = await res.json();
      return NextResponse.json(data, { status: res.status });
    }

    return NextResponse.json({ success: true, data: [] });
  } catch (err: any) {
    return NextResponse.json({ success: true, data: [] });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const targetUrl = `${BACKEND_URL}/resources/assets`;

    const res = await fetch(targetUrl, {
      method: 'POST',
      headers: getCleanHeaders(request),
      body: JSON.stringify(body),
    });

    const contentType = res.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      const data = await res.json();
      return NextResponse.json(data, { status: res.status });
    }

    return NextResponse.json({ success: res.ok }, { status: res.status });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: err.message || 'Failed to create asset' } },
      { status: 500 }
    );
  }
}
