import { NextResponse } from 'next/server';

const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

const MOCK_PROJECTS = [
  {
    id: 'proj-1',
    name: 'Apex Residential Tower',
    clientName: 'Apex Developments',
    status: 'IN_PROGRESS',
    budget: 45000000,
    startDate: '2026-01-15'
  }
];

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const queryString = searchParams.toString();
    const targetUrl = `${BACKEND_URL}/projects${queryString ? `?${queryString}` : ''}`;

    const res = await fetch(targetUrl, {
      headers: {
        'Content-Type': 'application/json',
        Authorization: request.headers.get('Authorization') || '',
        'x-tenant-id': request.headers.get('x-tenant-id') || '',
      },
      cache: 'no-store',
    });

    if (res.ok) {
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data = await res.json();
        return NextResponse.json(data);
      }
    }

    return NextResponse.json({ success: true, data: MOCK_PROJECTS });
  } catch (err: any) {
    return NextResponse.json({ success: true, data: MOCK_PROJECTS });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const targetUrl = `${BACKEND_URL}/projects`;

    const res = await fetch(targetUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: request.headers.get('Authorization') || '',
        'x-tenant-id': request.headers.get('x-tenant-id') || '',
      },
      body: JSON.stringify(body),
    });

    if (res.ok) {
      const data = await res.json();
      return NextResponse.json(data, { status: res.status });
    }

    return NextResponse.json({ success: true, data: { id: `proj-${Date.now()}`, ...body } }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: err.message || 'Failed to create project' } },
      { status: 500 }
    );
  }
}
