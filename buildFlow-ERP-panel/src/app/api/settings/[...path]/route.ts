import { NextRequest, NextResponse } from 'next/server';
import { API_BASE_URL } from '@/config/api';
import { backendAuthHeaders } from '@/lib/server-auth';

type RouteParams = { params: Promise<{ path?: string[] }> };

async function proxySettings(request: NextRequest, path: string[]) {
  try {
    const query = request.nextUrl.searchParams.toString();
    const targetPath = path.length ? `/${path.join('/')}` : '';
    const method = request.method;
    const hasBody = !['GET', 'HEAD'].includes(method);
    const response = await fetch(`${API_BASE_URL}/settings${targetPath}${query ? `?${query}` : ''}`, {
      method,
      headers: await backendAuthHeaders(request, {
        'Content-Type': request.headers.get('Content-Type') || 'application/json',
      }),
      body: hasBody ? await request.text() : undefined,
      cache: 'no-store',
    });

    const text = await response.text();
    const contentType = response.headers.get('content-type') || 'application/json';
    if (contentType.includes('application/json') && text) {
      const data = JSON.parse(text);
      const nextResponse = NextResponse.json(data, { status: response.status });
      const tenant = data?.data?.tenant;
      if (tenant?.id) nextResponse.cookies.set('active_tenant_id', tenant.id, { path: '/', sameSite: 'lax' });
      if (tenant?.slug) nextResponse.cookies.set('active_tenant_slug', tenant.slug, { path: '/', sameSite: 'lax' });
      return nextResponse;
    }

    return new NextResponse(text, { status: response.status, headers: { 'content-type': contentType } });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: { code: 'SETTINGS_PROXY_ERROR', message: error.message || 'Settings backend unavailable' } },
      { status: 502 },
    );
  }
}

export async function GET(request: NextRequest, props: RouteParams) {
  const params = await props.params;
  return proxySettings(request, params.path || []);
}

export async function POST(request: NextRequest, props: RouteParams) {
  const params = await props.params;
  return proxySettings(request, params.path || []);
}

export async function PATCH(request: NextRequest, props: RouteParams) {
  const params = await props.params;
  return proxySettings(request, params.path || []);
}
