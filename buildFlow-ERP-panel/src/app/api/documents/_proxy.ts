import { NextRequest, NextResponse } from 'next/server';
import { API_BASE_URL } from '@/config/api';
import { readServerSessionContext } from '@/lib/server-auth';

export async function proxyDocuments(request: NextRequest, path: string, bodyOverride?: BodyInit) {
  try {
    const query = request.nextUrl.searchParams.toString();
    const method = request.method;
    const hasBody = !['GET', 'HEAD'].includes(method);
    const contentType = request.headers.get('content-type') || '';
    const isMultipart = contentType.includes('multipart/form-data');
    const { tenantId, accessToken } = await readServerSessionContext(request);

    const headers: Record<string, string> = {
      'x-tenant-id': tenantId || '',
    };

    if (accessToken) {
      headers.Authorization = `Bearer ${accessToken}`;
    }

    if (!isMultipart) {
      headers['Content-Type'] = contentType || 'application/json';
    }

    const body = hasBody
      ? bodyOverride ?? (isMultipart ? await request.formData() : await request.text())
      : undefined;

    const response = await fetch(`${API_BASE_URL}/${path}${query ? `?${query}` : ''}`, {
      method,
      headers,
      body,
      cache: 'no-store',
    });

    const text = await response.text();
    const responseType = response.headers.get('content-type') || '';

    if (responseType.includes('application/json') && text) {
      return NextResponse.json(JSON.parse(text), { status: response.status });
    }

    return new NextResponse(text, {
      status: response.status,
      headers: { 'content-type': responseType || 'text/plain' },
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: { code: 'PROXY_ERROR', message: error.message || 'Documents backend unavailable' } },
      { status: 502 }
    );
  }
}
