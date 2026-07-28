import { NextResponse } from 'next/server';

const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

const MOCK_OPPORTUNITIES = [
  {
    id: 'opp-1',
    title: 'Apex Tower Structure Contract',
    companyName: 'Apex Developments',
    value: 45000000,
    stage: 'PROPOSAL',
    probability: 75,
    expectedCloseDate: '2026-09-30',
    createdAt: new Date().toISOString()
  },
  {
    id: 'opp-2',
    title: 'Metro Hub Substation Expansion',
    companyName: 'Metro Transit Hub',
    value: 12000000,
    stage: 'QUALIFIED',
    probability: 50,
    expectedCloseDate: '2026-10-15',
    createdAt: new Date().toISOString()
  }
];

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const queryString = searchParams.toString();
    const targetUrl = `${BACKEND_URL}/crm/opportunities${queryString ? `?${queryString}` : ''}`;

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

    return NextResponse.json({ success: true, data: MOCK_OPPORTUNITIES });
  } catch (err: any) {
    return NextResponse.json({ success: true, data: MOCK_OPPORTUNITIES });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const targetUrl = `${BACKEND_URL}/crm/opportunities`;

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

    return NextResponse.json({ success: true, data: { id: `opp-${Date.now()}`, ...body } }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: err.message || 'Failed to create opportunity' } },
      { status: 500 }
    );
  }
}
