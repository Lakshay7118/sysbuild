import { NextRequest, NextResponse } from 'next/server';

const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json(); // { action: 'APPROVE' | 'DECLINE', adminNote?: string }
    const targetUrl = `${BACKEND_URL}/sales/quotations/${id}/approve`;
    const authHeader = request.headers.get('Authorization') || request.headers.get('authorization') || '';
    const cookieToken = request.cookies.get('access_token')?.value;

    const res = await fetch(targetUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: authHeader || (cookieToken ? `Bearer ${cookieToken}` : ''),
        'x-tenant-id': request.headers.get('x-tenant-id') || '',
      },
      body: JSON.stringify(body),
    });

    const text = await res.text();
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json') && text) {
      return NextResponse.json(JSON.parse(text), { status: res.status });
    }

    return new NextResponse(text, {
      status: res.status,
      headers: { 'content-type': contentType || 'text/plain' },
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: err.message || 'Failed to process quotation approval' } },
      { status: 500 }
    );
  }
}
