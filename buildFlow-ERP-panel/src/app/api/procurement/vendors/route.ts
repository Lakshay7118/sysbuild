import { NextRequest } from 'next/server';
import { proxyBackend } from '../_proxy';

export async function GET(request: NextRequest) {
  return proxyBackend(request, 'procurement/vendors');
}

export async function POST(request: NextRequest) {
  return proxyBackend(request, 'procurement/vendors');
}

export async function PATCH(request: NextRequest) {
  const body = await request.json();
  const { id, ...updateData } = body;
  const nextRequest = new NextRequest(request.url, {
    method: 'PATCH',
    headers: request.headers,
    body: JSON.stringify(updateData),
  });
  return proxyBackend(nextRequest, `procurement/vendors/${id}`);
}
