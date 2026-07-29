import { NextRequest, NextResponse } from 'next/server';

const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

type RouteParams = { params: Promise<{ path: string[] }> | { path: string[] } };

export async function GET(req: NextRequest, props: RouteParams) {
  const params = await props.params;
  return proxy(req, params.path, 'GET');
}
export async function POST(req: NextRequest, props: RouteParams) {
  const params = await props.params;
  return proxy(req, params.path, 'POST');
}
export async function PATCH(req: NextRequest, props: RouteParams) {
  const params = await props.params;
  return proxy(req, params.path, 'PATCH');
}
export async function DELETE(req: NextRequest, props: RouteParams) {
  const params = await props.params;
  return proxy(req, params.path, 'DELETE');
}

async function proxy(req: NextRequest, pathSegments: string[], method: string) {
  try {
    const subPath = pathSegments.join('/');
    const searchParams = req.nextUrl.searchParams.toString();
    const url = `${BACKEND_URL}/super-admin/billing/${subPath}${searchParams ? `?${searchParams}` : ''}`;

    const authHeader = req.headers.get('authorization');
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (authHeader) headers['Authorization'] = authHeader;

    // Forward cookie-based token if present
    const cookieToken = req.cookies.get('access_token')?.value;
    if (cookieToken && !authHeader) {
      headers['Authorization'] = `Bearer ${cookieToken}`;
    }

    let body: string | undefined;
    if (method !== 'GET' && method !== 'DELETE') {
      try { body = await req.text(); } catch { body = undefined; }
    }

    const backendRes = await fetch(url, {
      method,
      headers,
      body: body || undefined,
    });

    const data = await backendRes.json();
    return NextResponse.json(data, { status: backendRes.status });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: { code: 'PROXY_ERROR', message: err.message ?? 'Backend unavailable' } },
      { status: 502 }
    );
  }
}
