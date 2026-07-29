import { NextResponse } from 'next/server';
import { API_BASE_URL as BACKEND_URL } from '@/config/api';

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ memberId: string }> }
) {
  try {
    const { memberId } = await params;
    const body = await request.json();
    const res = await fetch(`${BACKEND_URL}/admin/users/${memberId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: request.headers.get('Authorization') || '',
        'x-tenant-id': request.headers.get('x-tenant-id') || '',
      },
      body: JSON.stringify(body),
    });

    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: err.message || 'Failed to update member' } },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ memberId: string }> }
) {
  try {
    const { memberId } = await params;
    const res = await fetch(`${BACKEND_URL}/admin/users/${memberId}`, {
      method: 'DELETE',
      headers: {
        Authorization: request.headers.get('Authorization') || '',
        'x-tenant-id': request.headers.get('x-tenant-id') || '',
      },
    });

    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: err.message || 'Failed to delete member' } },
      { status: 500 }
    );
  }
}
