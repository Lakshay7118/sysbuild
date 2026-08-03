import { NextResponse } from 'next/server';
import { resolveTenantContext, tenantContextError } from '@/lib/server-tenant';
import { backendAuthHeaders } from '@/lib/server-auth';

const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const tenantId = await resolveTenantContext(request);
    if (!tenantId) return tenantContextError('projects');
    const queryString = searchParams.toString();
    const targetUrl = `${BACKEND_URL}/projects${queryString ? `?${queryString}` : ''}`;

    const res = await fetch(targetUrl, {
      headers: await backendAuthHeaders(request, { 'Content-Type': 'application/json', 'x-tenant-id': tenantId }),
      cache: 'no-store',
    });

    const contentType = res.headers.get('content-type');
    if (res.ok && contentType && contentType.includes('application/json')) {
      const data = await res.json();
      return NextResponse.json(data);
    }

    const text = await res.text();
    return NextResponse.json(
      { success: false, error: { code: 'BACKEND_ERROR', message: text || 'Failed to fetch projects' } },
      { status: res.status }
    );
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: err.message || 'Failed to fetch projects' } },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const tenantId = await resolveTenantContext(request);
    if (!tenantId) return tenantContextError('projects');
    const targetUrl = `${BACKEND_URL}/projects`;

    const res = await fetch(targetUrl, {
      method: 'POST',
      headers: await backendAuthHeaders(request, { 'Content-Type': 'application/json', 'x-tenant-id': tenantId }),
      body: JSON.stringify(body),
    });

    const contentType = res.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      const data = await res.json();
      return NextResponse.json(data, { status: res.status });
    }

    return NextResponse.json({ success: res.ok }, { status: res.status });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: err.message || 'Failed to create project' } },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const { id, ...updateData } = body;
    const tenantId = await resolveTenantContext(request);
    if (!tenantId) return tenantContextError('projects');
    const targetUrl = `${BACKEND_URL}/projects/${id}`;

    const res = await fetch(targetUrl, {
      method: 'PATCH',
      headers: await backendAuthHeaders(request, { 'Content-Type': 'application/json', 'x-tenant-id': tenantId }),
      body: JSON.stringify(updateData),
    });

    const contentType = res.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      const data = await res.json();
      return NextResponse.json(data, { status: res.status });
    }

    return NextResponse.json({ success: res.ok }, { status: res.status });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: err.message || 'Failed to update project' } },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const body = await request.json().catch(() => ({}));
    const id = body.id || searchParams.get('id');

    if (!id) {
      return NextResponse.json(
        { success: false, error: { code: 'BAD_REQUEST', message: 'Project id is required' } },
        { status: 400 }
      );
    }

    const tenantId = await resolveTenantContext(request);
    if (!tenantId) return tenantContextError('projects');
    const targetUrl = `${BACKEND_URL}/projects/${id}`;

    const res = await fetch(targetUrl, {
      method: 'DELETE',
      headers: await backendAuthHeaders(request, { 'Content-Type': 'application/json', 'x-tenant-id': tenantId }),
    });

    const contentType = res.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      const data = await res.json();
      return NextResponse.json(data, { status: res.status });
    }

    return NextResponse.json({ success: res.ok }, { status: res.status });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: err.message || 'Failed to delete project' } },
      { status: 500 }
    );
  }
}
