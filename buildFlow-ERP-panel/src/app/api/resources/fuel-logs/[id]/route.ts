import { NextRequest } from 'next/server';
import { proxyResources } from '../../_proxy';

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return proxyResources(request, `resources/fuel-logs/${id}`);
}
