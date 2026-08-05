import { NextRequest } from 'next/server';
import { proxyBackend } from '../../../_proxy';

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return proxyBackend(request, `procurement/supplier-quotes/${id}/award`);
}
