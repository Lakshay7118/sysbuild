import { NextResponse } from 'next/server';

const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get('projectId') || 'cms06a85w001ym0xckhgn9igg';
    const tenantId = request.headers.get('x-tenant-id') || 'cms069w7q000lm0xcl3io4cgg';
    const targetUrl = `${BACKEND_URL}/projects/${projectId}/milestones`;

    const res = await fetch(targetUrl, {
      headers: {
        'Content-Type': 'application/json',
        Authorization: request.headers.get('Authorization') || '',
        'x-tenant-id': tenantId,
      },
      cache: 'no-store',
    });

    if (res.ok) {
      const data = await res.json();
      return NextResponse.json(data);
    }

    return NextResponse.json({ success: true, data: [] });
  } catch (err: any) {
    return NextResponse.json({ success: true, data: [] });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const projectId = body.projectId || 'cms06a85w001ym0xckhgn9igg';
    const tenantId = request.headers.get('x-tenant-id') || 'cms069w7q000lm0xcl3io4cgg';
    const targetUrl = `${BACKEND_URL}/projects/${projectId}/milestones`;

    const res = await fetch(targetUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: request.headers.get('Authorization') || '',
        'x-tenant-id': tenantId,
      },
      body: JSON.stringify(body),
    });

    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: err.message || 'Failed to create milestone' } },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const { id, isComplete, ...updateData } = body;
    const tenantId = request.headers.get('x-tenant-id') || 'cms069w7q000lm0xcl3io4cgg';

    const targetUrl = isComplete 
      ? `${BACKEND_URL}/projects/milestones/${id}/complete` 
      : `${BACKEND_URL}/projects/milestones/${id}`;

    const method = isComplete ? 'POST' : 'PATCH';

    const res = await fetch(targetUrl, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: request.headers.get('Authorization') || '',
        'x-tenant-id': tenantId,
      },
      body: JSON.stringify(updateData),
    });

    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: err.message || 'Failed to update milestone' } },
      { status: 500 }
    );
  }
}
