import { NextResponse } from 'next/server';
import { API_BASE_URL as BACKEND_URL } from '@/config/api';

const DEFAULT_TENANT_ID = 'cms069w7q000lm0xcl3io4cgg';

function tenantHeaders(request: Request, includeJsonContentType = true) {
  const headers: Record<string, string> = {
    Authorization: request.headers.get('Authorization') || '',
    'x-tenant-id': request.headers.get('x-tenant-id') || DEFAULT_TENANT_ID,
  };

  if (includeJsonContentType) {
    headers['Content-Type'] = 'application/json';
  }

  return headers;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.toString();
    const res = await fetch(`${BACKEND_URL}/documents${query ? `?${query}` : ''}`, {
      headers: tenantHeaders(request),
      cache: 'no-store',
    });

    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: err.message || 'Failed to fetch documents' } },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const contentType = request.headers.get('content-type') || '';
    const isMultipart = contentType.includes('multipart/form-data');
    const body = isMultipart ? await request.formData() : JSON.stringify(await request.json());

    const res = await fetch(`${BACKEND_URL}/documents`, {
      method: 'POST',
      headers: tenantHeaders(request, !isMultipart),
      body,
    });

    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: err.message || 'Failed to create document' } },
      { status: 500 }
    );
  }
}
