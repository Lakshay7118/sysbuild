import { NextRequest, NextResponse } from 'next/server';
import { backendAuthHeaders } from '@/lib/server-auth';
import { HR_BACKEND_URL } from '../../../_backend';
import { readProxyPayload, toProxyResponse } from '../../_proxy';

const BACKEND_URL = HR_BACKEND_URL;

type RouteParams = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, props: RouteParams) {
  const params = await props.params;
  const response = await fetch(`${BACKEND_URL}/hr/roles/${params.id}/archive`, {
    method: 'PATCH',
    headers: await backendAuthHeaders(request, {
      'Content-Type': 'application/json',
    }),
    cache: 'no-store',
  });

  const payload = await readProxyPayload(response);
  return toProxyResponse(payload);
}
