import { NextRequest, NextResponse } from 'next/server';
import { API_BASE_URL } from '@/config/api';
import { backendAuthHeaders } from '@/lib/server-auth';

export const PROCUREMENT_BACKEND_URL = API_BASE_URL;

export async function proxyBackend(request: NextRequest, path: string) {
  try {
    const query = request.nextUrl.searchParams.toString();
    const method = request.method;
    const hasBody = !['GET', 'HEAD'].includes(method);
    const headers = await backendAuthHeaders(request, {
      'Content-Type': request.headers.get('Content-Type') || 'application/json',
    });
    const response = await fetch(`${PROCUREMENT_BACKEND_URL}/${path}${query ? `?${query}` : ''}`, {
      method,
      headers,
      body: hasBody ? await request.text() : undefined,
      cache: 'no-store',
    });

    const text = await response.text();
    const contentType = response.headers.get('content-type') || '';

    if (contentType.includes('application/json') && text) {
      return NextResponse.json(JSON.parse(text), { status: response.status });
    }

    return new NextResponse(text, {
      status: response.status,
      headers: { 'content-type': contentType || 'text/plain' },
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: { code: 'PROXY_ERROR', message: error.message || 'Procurement backend unavailable' } },
      { status: 502 }
    );
  }
}
