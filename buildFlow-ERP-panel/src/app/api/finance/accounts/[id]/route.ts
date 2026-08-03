import { NextRequest } from 'next/server';
import { proxyFinance } from '../../_proxy';

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return proxyFinance(request, `finance/accounts/${id}`);
}
