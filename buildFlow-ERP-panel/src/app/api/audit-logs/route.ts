import { NextResponse } from 'next/server';
import { API_BASE_URL as BACKEND_URL } from '@/config/api';
import { backendAuthHeaders } from '@/lib/server-auth';

export async function GET(request: Request) {
  try {
    const query = new URL(request.url).searchParams.toString();
    const response = await fetch(`${BACKEND_URL}/admin/audit-logs${query ? `?${query}` : ''}`, { headers: await backendAuthHeaders(request, { 'Content-Type': 'application/json' }), cache: 'no-store' });
    const payload = await response.json().catch(() => null);
    return NextResponse.json(payload || { success: false, error: { code: 'BACKEND_ERROR', message: 'Invalid audit logs response' } }, { status: response.status });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: { code: 'BACKEND_UNAVAILABLE', message: error.message || 'Backend unavailable' } }, { status: 502 });
  }
}
