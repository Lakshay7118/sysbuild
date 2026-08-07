import { NextResponse } from 'next/server';
import { API_BASE_URL as BACKEND_URL } from '@/config/api';
import { backendAuthHeaders, readServerSessionContext } from '@/lib/server-auth';

export async function GET(request: Request) {
  const { accessToken } = await readServerSessionContext(request);

  if (!accessToken) {
    return NextResponse.json(
      { success: false, error: { code: 'UNAUTHENTICATED', message: 'Missing access token' } },
      { status: 401 },
    );
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    const response = await fetch(`${BACKEND_URL}/auth/me`, {
      headers: await backendAuthHeaders(request, { 'Content-Type': 'application/json' }),
      cache: 'no-store',
      signal: controller.signal,
    });

    const payload = await response.json().catch(() => null);
    return NextResponse.json(
      payload || { success: false, error: { code: 'BACKEND_ERROR', message: 'Invalid session response' } },
      { status: response.status },
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: { code: 'BACKEND_UNAVAILABLE', message: error.message || 'Failed to load session' } },
      { status: 502 },
    );
  } finally {
    clearTimeout(timeout);
  }
}
