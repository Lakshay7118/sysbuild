import { NextRequest, NextResponse } from 'next/server';
import { API_BASE_URL } from '@/config/api';
import { backendAuthHeaders } from '@/lib/server-auth';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    
    const backendRes = await fetch(`${API_BASE_URL}/super-admin/demos?${searchParams.toString()}`, {
      method: 'GET',
      headers: await backendAuthHeaders(req, {
        'Content-Type': 'application/json',
      }),
      cache: 'no-store',
    });

    const data = await backendRes.json();
    return NextResponse.json(data, { status: backendRes.status });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: { message: error.message || 'Failed to proxy request to backend' } },
      { status: 500 }
    );
  }
}
