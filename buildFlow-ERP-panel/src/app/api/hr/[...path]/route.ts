import { NextRequest, NextResponse } from 'next/server';

const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

type RouteParams = { params: Promise<{ path?: string[] }> };

async function proxyHr(request: NextRequest, pathSegments: string[] = []) {
  const path = pathSegments.join('/');
  const query = request.nextUrl.searchParams.toString();
  const targetUrl = `${BACKEND_URL}/hr/${path}${query ? `?${query}` : ''}`;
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
}

export async function GET(request: NextRequest, props: RouteParams) {
  const params = await props.params;
  return proxyHr(request, params.path);
}

export async function POST(request: NextRequest, props: RouteParams) {
  const params = await props.params;
  return proxyHr(request, params.path);
}

export async function PATCH(request: NextRequest, props: RouteParams) {
  const params = await props.params;
  return proxyHr(request, params.path);
}

export async function DELETE(request: NextRequest, props: RouteParams) {
  const params = await props.params;
  return proxyHr(request, params.path);
}
