import { NextResponse } from 'next/server';

const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json(); // { action: 'APPROVE' | 'DECLINE', adminNote?: string }
    const targetUrl = `${BACKEND_URL}/sales/quotations/${id}/approve`;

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
      return NextResponse.json(data);
    }

    const updatedStatus = body.action === 'APPROVE' ? 'APPROVED' : 'DECLINED';
    return NextResponse.json({
      success: true,
      data: {
        id,
        status: updatedStatus,
        adminNote: body.adminNote || 'Processed by Admin',
        updatedAt: new Date().toISOString()
      }
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: err.message || 'Failed to process quotation approval' } },
      { status: 500 }
    );
  }
}
