import { NextResponse } from 'next/server';
import { API_BASE_URL as BACKEND_URL } from '@/config/api';
import { backendAuthHeaders } from '@/lib/server-auth';

export async function GET(request: Request) {
  try {
    const response = await fetch(`${BACKEND_URL}/super-admin/tenant-settings/requests`, {
      headers: await backendAuthHeaders(request, { 'Content-Type': 'application/json' }),
      cache: 'no-store',
    });

    const data = await response.json();
    return NextResponse.json(data, { status: response.status });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: error.message || 'Failed to load settings requests' } },
      { status: 500 },
    );
  }
}
