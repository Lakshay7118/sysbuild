import { NextRequest, NextResponse } from 'next/server';
import { proxyBackend } from './_proxy';

export async function GET(request: NextRequest) {
  return proxyBackend(request, 'procurement/requests');
}

export async function POST(request: NextRequest) {
  return proxyBackend(request, 'procurement/requests');
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, status } = body;

    if (!id) {
      return NextResponse.json(
        { success: false, error: { code: 'VALIDATION_ERROR', message: 'Purchase request id is required.' } },
        { status: 400 }
      );
    }

    let endpoint = `procurement/requests/${id}/status`;
    if (status === 'APPROVED') {
      endpoint = `procurement/requests/${id}/approve`;
    } else if (status === 'REJECTED') {
      endpoint = `procurement/requests/${id}/reject`;
    }

    const nextRequest = new NextRequest(request.url, {
      method: 'PATCH',
      headers: request.headers,
      body: JSON.stringify(body),
    });

    return proxyBackend(nextRequest, endpoint);
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: err.message || 'Failed to update procurement request' } },
      { status: 500 }
    );
  }
}
