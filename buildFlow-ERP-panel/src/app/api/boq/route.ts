import { NextResponse } from 'next/server';
import { API_BASE_URL as BACKEND_URL } from '@/config/api';
import { resolveTenantContext, tenantContextError } from '@/lib/server-tenant';
import { backendAuthHeaders } from '@/lib/server-auth';

async function getForwardHeaders(request: Request) {
  const tenantId = await resolveTenantContext(request);
  if (!tenantId) return null;

  return backendAuthHeaders(request, {
    'Content-Type': 'application/json',
    'x-tenant-id': tenantId,
    'x-org-id': tenantId,
  });
}

function extractList(payload: any) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.data?.data)) return payload.data.data;
  return [];
}

export async function GET(request: Request) {
  try {
    const headers = await getForwardHeaders(request);
    if (!headers) return tenantContextError('BOQ items');

    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get('projectId') || searchParams.get('companyId');
    if (!projectId) {
      const projectsRes = await fetch(`${BACKEND_URL}/projects?limit=100`, {
        headers,
        cache: 'no-store',
      });

      const projectsPayload = await projectsRes.json();
      if (!projectsRes.ok || projectsPayload?.success === false) {
        return NextResponse.json(projectsPayload, { status: projectsRes.status });
      }

      const projects = extractList(projectsPayload);
      const boqResults = await Promise.all(
        projects.map(async (project: any) => {
          const res = await fetch(`${BACKEND_URL}/projects/${project.id}/boq`, {
            headers,
            cache: 'no-store',
          });
          const payload = await res.json().catch(() => ({ success: false, data: [] }));
          return extractList(payload).map((item: any) => ({
            ...item,
            projectId: item.projectId || project.id,
            project: item.project || { id: project.id, name: project.name, code: project.code },
          }));
        })
      );

      return NextResponse.json({ success: true, data: boqResults.flat() });
    }

    const res = await fetch(`${BACKEND_URL}/projects/${projectId}/boq`, {
      headers,
      cache: 'no-store',
    });

    const contentType = res.headers.get('content-type');
    if (res.ok && contentType && contentType.includes('application/json')) {
      const data = await res.json();
      return NextResponse.json(data);
    }

    const text = await res.text();
    return NextResponse.json(
      { success: false, error: { code: 'BACKEND_ERROR', message: text || 'Failed to fetch BOQ items' } },
      { status: res.status }
    );
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: err.message || 'Failed to fetch BOQ items' } },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const headers = await getForwardHeaders(request);
    if (!headers) return tenantContextError('BOQ items');

    const body = await request.json();
    const projectId = body.projectId || body.companyId;
    if (!projectId) {
      return NextResponse.json(
        { success: false, error: { code: 'BAD_REQUEST', message: 'projectId is required' } },
        { status: 400 }
      );
    }

    const res = await fetch(`${BACKEND_URL}/projects/${projectId}/boq`, {
      method: 'POST',
      headers,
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
      { success: false, error: { code: 'SERVER_ERROR', message: err.message || 'Failed to add BOQ item' } },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const headers = await getForwardHeaders(request);
    if (!headers) return tenantContextError('BOQ items');

    const body = await request.json();
    const { id, status } = body;
    
    const endpoint = status === 'APPROVED' ? `${BACKEND_URL}/projects/boq/${id}/approve` : `${BACKEND_URL}/projects/boq/${id}/reject`;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers,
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
      { success: false, error: { code: 'SERVER_ERROR', message: err.message || 'Failed to update BOQ item status' } },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const headers = await getForwardHeaders(request);
    if (!headers) return tenantContextError('BOQ items');

    const { searchParams } = new URL(request.url);
    const body = await request.json().catch(() => ({}));
    const id = body.id || searchParams.get('id');

    if (!id) {
      return NextResponse.json(
        { success: false, error: { code: 'BAD_REQUEST', message: 'BOQ item id is required' } },
        { status: 400 }
      );
    }

    const res = await fetch(`${BACKEND_URL}/projects/boq/${id}`, {
      method: 'DELETE',
      headers,
      cache: 'no-store',
    });

    const contentType = res.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      const data = await res.json();
      return NextResponse.json(data, { status: res.status });
    }

    return NextResponse.json({ success: res.ok }, { status: res.status });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: err.message || 'Failed to delete BOQ item' } },
      { status: 500 }
    );
  }
}
