import { NextRequest } from 'next/server';
import { proxyResources } from '../../_proxy';

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return proxyResources(request, `resources/work-orders/${id}`);
}
