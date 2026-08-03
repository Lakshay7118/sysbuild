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
      return NextResponse.json({
        success: true,
        data: {
          organization: {
            id: data.data?.id || `comp_${slug}`,
            name: data.data?.name || (slug === 'buildco' ? 'BuildCo Construction' : slug === 'apex' ? 'Apex Developers Ltd' : slug.toUpperCase()),
            slug: slug,
            status: data.data?.status || (slug === 'vertex' ? 'SUSPENDED' : 'ACTIVE'),
            plan: data.data?.subscriptionTier || 'PRO',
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
