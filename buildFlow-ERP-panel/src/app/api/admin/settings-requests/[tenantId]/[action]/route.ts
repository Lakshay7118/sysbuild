import { NextResponse } from 'next/server';
import { API_BASE_URL as BACKEND_URL } from '@/config/api';
import { backendAuthHeaders } from '@/lib/server-auth';

type RouteParams = { params: Promise<{ tenantId: string; action: string }> };

export async function PATCH(request: Request, props: RouteParams) {
  try {
    const { tenantId, action } = await props.params;
    if (!['approve', 'reject'].includes(action)) {
      return NextResponse.json(
        { success: false, error: { code: 'INVALID_ACTION', message: 'Unknown settings request action' } },
        { status: 400 },
      );
    }

    const body = await request.json().catch(() => ({}));
    const response = await fetch(`${BACKEND_URL}/super-admin/tenant-settings/${tenantId}/${action}`, {
      method: 'PATCH',
      headers: await backendAuthHeaders(request, { 'Content-Type': 'application/json' }),
      body: JSON.stringify(body),
    });

    const data = await response.json();
    return NextResponse.json(data, { status: response.status });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: error.message || 'Failed to update settings request' } },
      { status: 500 },
    );
  }
}
