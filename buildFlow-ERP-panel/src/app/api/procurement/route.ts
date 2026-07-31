import { NextResponse } from 'next/server';
import { API_BASE_URL as BACKEND_URL } from '@/config/api';

function getForwardHeaders(request: Request) {
  return {
    'Content-Type': 'application/json',
    'x-tenant-id': request.headers.get('x-tenant-id') || '',
  };
}

export async function GET(request: Request) {
  try {
    const res = await fetch(`${BACKEND_URL}/procurement/requests`, {
      headers: getForwardHeaders(request),
      cache: 'no-store',
    });

    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: err.message || 'Failed to fetch procurement requests' } },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const res = await fetch(`${BACKEND_URL}/procurement/requests`, {
      method: 'POST',
      headers: getForwardHeaders(request),
      body: JSON.stringify(body),
    });

    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: err.message || 'Failed to create procurement request' } },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const { id, status } = body;

    let endpoint = `${BACKEND_URL}/procurement/requests/${id}/status`;
    if (status === 'APPROVED') {
      endpoint = `${BACKEND_URL}/procurement/requests/${id}/approve`;
    } else if (status === 'REJECTED') {
      endpoint = `${BACKEND_URL}/procurement/requests/${id}/reject`;
    }
    const res = await fetch(endpoint, {
      method: 'PATCH',
      headers: getForwardHeaders(request),
      body: JSON.stringify(body),
    });

    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: err.message || 'Failed to update procurement request' } },
      { status: 500 }
    );
  }
}
