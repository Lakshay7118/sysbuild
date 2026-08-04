import { NextResponse } from 'next/server';
import { API_BASE_URL } from '@/config/api';
import { backendAuthHeaders } from '@/lib/server-auth';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json().catch(() => ({}));

    const response = await fetch(`${API_BASE_URL}/enquiries/${id}/decline`, {
      method: 'POST',
      headers: await backendAuthHeaders(request, {
        'Content-Type': 'application/json',
      }),
      body: JSON.stringify(body),
    });

    const data = await response.json();
    return NextResponse.json(data, { status: response.status });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: { message: error.message || 'Failed to decline enquiry' } },
      { status: 500 }
    );
  }
}
