import { NextResponse } from 'next/server';
import { backendAuthHeaders } from '@/lib/server-auth';
import { HR_BACKEND_URL } from '../_backend';

const BACKEND_URL = HR_BACKEND_URL;

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const queryString = searchParams.toString();
    const targetUrl = `${BACKEND_URL}/hr/employees${queryString ? `?${queryString}` : ''}`;

    const res = await fetch(targetUrl, {
      headers: await backendAuthHeaders(request, {
        'Content-Type': 'application/json',
      }),
      cache: 'no-store',
    });

    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: err.message || 'Failed to fetch employees' } },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const targetUrl = `${BACKEND_URL}/hr/employees`;

    const res = await fetch(targetUrl, {
      method: 'POST',
      headers: await backendAuthHeaders(request, {
        'Content-Type': 'application/json',
      }),
      body: JSON.stringify(body),
    });

    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: err.message || 'Failed to create employee' } },
      { status: 500 }
    );
  }
}
