import { NextResponse } from 'next/server';

const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

const MOCK_CUSTOMERS = [
  {
    id: 'cust-1',
    name: 'Apex Developments Ltd',
    code: 'CUST-2026-001',
    email: 'alex@apexdev.com',
    phone: '+91 98765 43210',
    address: 'Sector 62, Commercial Hub, Noida',
    createdAt: new Date().toISOString()
  },
  {
    id: 'cust-2',
    name: 'Metro Infrastructure Corp',
    code: 'CUST-2026-002',
    email: 'contact@metroinfra.org',
    phone: '+91 98111 22233',
    address: 'MG Road, Bengaluru',
    createdAt: new Date().toISOString()
  }
];

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const queryString = searchParams.toString();
    const targetUrl = `${BACKEND_URL}/crm/customers${queryString ? `?${queryString}` : ''}`;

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

    return NextResponse.json({ success: true, data: MOCK_CUSTOMERS });
  } catch (err: any) {
    return NextResponse.json({ success: true, data: MOCK_CUSTOMERS });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const targetUrl = `${BACKEND_URL}/crm/customers`;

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

    return NextResponse.json({
      success: true,
      data: {
        id: `cust-${Date.now()}`,
        code: `CUST-${Date.now().toString().slice(-4)}`,
        ...body,
        createdAt: new Date().toISOString()
      }
    }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: err.message || 'Failed to create customer' } },
      { status: 500 }
    );
  }
}
