import { NextRequest } from 'next/server';
import { proxyBackend } from '../../../_proxy';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return proxyBackend(request, `procurement/bills/${id}/approve`);
}
