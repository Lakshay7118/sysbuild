import { NextRequest, NextResponse } from 'next/server';
import { backendAuthHeaders } from '@/lib/server-auth';

export async function GET(req: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  const pathStr = path ? path.join('/') : '';
  const { searchParams } = new URL(req.url);
  const BACKEND_URL = process.env.BACKEND_INTERNAL_URL || process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5001';

  const backendRes = await fetch(`${BACKEND_URL}/api/v1/super-admin/website-pages/${pathStr}?${searchParams.toString()}`, {
    method: 'GET',
    headers: await backendAuthHeaders(req, { 'Content-Type': 'application/json' }),
    cache: 'no-store',
  });

  const data = await backendRes.json();
  return NextResponse.json(data, { status: backendRes.status });
}

export async function PUT(req: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  const pathStr = path ? path.join('/') : '';
  const body = await req.json();
  const BACKEND_URL = process.env.BACKEND_INTERNAL_URL || process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5001';

  const backendRes = await fetch(`${BACKEND_URL}/api/v1/super-admin/website-pages/${pathStr}`, {
    method: 'PUT',
    headers: await backendAuthHeaders(req, { 'Content-Type': 'application/json' }),
    body: JSON.stringify(body),
  });

  const data = await backendRes.json();
  return NextResponse.json(data, { status: backendRes.status });
}

export async function POST(req: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  const pathStr = path ? path.join('/') : '';
  const BACKEND_URL = process.env.BACKEND_INTERNAL_URL || process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5001';
  const contentType = req.headers.get('Content-Type') || '';

  if (contentType.includes('multipart/form-data')) {
    const formData = await req.formData();
    const backendRes = await fetch(`${BACKEND_URL}/api/v1/super-admin/website-pages/${pathStr}`, {
      method: 'POST',
      headers: await backendAuthHeaders(req),
      body: formData,
    });

    const data = await backendRes.json();
    return NextResponse.json(data, { status: backendRes.status });
  }

  let body: unknown = undefined;
  try {
    body = await req.json();
  } catch {
    body = undefined;
  }

  const backendRes = await fetch(`${BACKEND_URL}/api/v1/super-admin/website-pages/${pathStr}`, {
    method: 'POST',
    headers: await backendAuthHeaders(req, { 'Content-Type': 'application/json' }),
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });

  const data = await backendRes.json();
  return NextResponse.json(data, { status: backendRes.status });
}
