import { NextRequest } from 'next/server';
import { proxyFinance } from '../../../_proxy';

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return proxyFinance(request, `finance/invoices/${id}/payments`);
}
