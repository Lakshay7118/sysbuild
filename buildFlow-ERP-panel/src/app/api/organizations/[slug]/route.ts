import { NextResponse } from 'next/server';
import { API_BASE_URL as BACKEND_URL } from '@/config/api';
import { backendAuthHeaders } from '@/lib/server-auth';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const res = await fetch(`${BACKEND_URL}/admin/settings`, {
      headers: await backendAuthHeaders(request, {
        'Content-Type': 'application/json',
        'x-tenant-id': slug,
      }),
      cache: 'no-store',
    });

    if (res.ok) {
      const data = await res.json();
      const organization = data?.data;
      if (!organization?.id || !organization?.slug) {
        return NextResponse.json(
          { success: false, error: { code: 'INVALID_ORGANIZATION', message: 'Backend returned an invalid organization record' } },
          { status: 502 },
        );
      }

      return NextResponse.json({
        success: true,
        data: {
          organization: {
            id: organization.id,
            name: organization.name,
            slug: organization.slug,
            status: organization.isActive ? 'ACTIVE' : 'SUSPENDED',
            plan: organization.subscriptionTier,
          },
        },
      });
    }

    const text = await res.text();
    return NextResponse.json(
      { success: false, error: { code: 'BACKEND_ERROR', message: text || 'Failed to fetch organization' } },
      { status: res.status }
    );
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: err.message || 'Failed to fetch organization' } },
      { status: 500 }
    );
  }
}
