import { NextRequest } from 'next/server';
import { proxyBackend } from '../_proxy';

export async function GET(request: NextRequest) {
  return proxyBackend(request, 'inventory/warehouses');
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const payload = {
    code: body.code || `WH-${String(body.name || 'DEPOT').replace(/[^a-zA-Z]/g, '').substring(0, 5).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`,
    name: body.name,
    location: body.location || body.site || 'Project Site Yard',
  };
  const nextRequest = new NextRequest(request.url, {
    method: 'POST',
    headers: request.headers,
    body: JSON.stringify(payload),
  });
  return proxyBackend(nextRequest, 'inventory/warehouses');
}
