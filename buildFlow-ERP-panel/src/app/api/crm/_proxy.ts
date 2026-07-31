import { NextRequest, NextResponse } from 'next/server';

export const CRM_BACKEND_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export async function proxyCrm(request: NextRequest, path: string) {
  try {
    const query = request.nextUrl.searchParams.toString();
    const targetUrl = `${CRM_BACKEND_URL}/crm/${path}${query ? `?${query}` : ''}`;
    const method = request.method;
    const hasBody = !['GET', 'HEAD'].includes(method);
    const authHeader = request.headers.get('Authorization') || request.headers.get('authorization') || '';
    const cookieToken = request.cookies.get('access_token')?.value;

    const response = await fetch(targetUrl, {
      method,
      headers: {
        'Content-Type': request.headers.get('Content-Type') || 'application/json',
        Authorization: authHeader || (cookieToken ? `Bearer ${cookieToken}` : ''),
        'x-tenant-id': request.headers.get('x-tenant-id') || '',
      },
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
      { success: false, error: { code: 'PROXY_ERROR', message: error.message || 'CRM backend unavailable' } },
      { status: 502 }
    );
  }
}
